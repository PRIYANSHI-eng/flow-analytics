// Run with: npm test (from apps/api). Uses Node's built-in test runner; no database needed.
import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import express from 'express'
import { allowedOrigins, chatLimiter, checkQuestion, MAX_PAGE_SIZE, parsePaging } from '../src/lib/security'

const SITE = 'https://flow-analytics-web.vercel.app'

function listen(server: http.Server): Promise<string> {
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${(server.address() as AddressInfo).port}`))
  })
}

describe('input checks', () => {
  it('clamps paging so one request cannot fetch every row', () => {
    assert.equal(parsePaging('1', '100000').pageSizeNum, MAX_PAGE_SIZE)
    assert.deepEqual(parsePaging('-5', '0'), { pageNum: 1, pageSizeNum: 1, skip: 0 })
    assert.deepEqual(parsePaging('abc', undefined), { pageNum: 1, pageSizeNum: 10, skip: 0 })
    assert.equal(parsePaging('3', '20').skip, 40)
  })

  it('accepts normal questions and rejects empty, non-text and long ones', () => {
    assert.deepEqual(checkQuestion('  Total spend?  '), { question: 'Total spend?' })
    assert.ok('error' in checkQuestion('   '))
    assert.ok('error' in checkQuestion(42))
    assert.ok('error' in checkQuestion('x'.repeat(501)))
  })

  it('reads allowed sites from the environment, with safe defaults', () => {
    assert.deepEqual(allowedOrigins('https://a.example, https://b.example'), ['https://a.example', 'https://b.example'])
    assert.ok(allowedOrigins('').includes(SITE))
  })
})

describe('the API app', () => {
  let api: string
  let apiServer: http.Server
  let vannaServer: http.Server
  let vannaStatus = 200
  let receivedKey: string | undefined

  before(async () => {
    // A stand-in for the Vanna service that records the key it was sent
    vannaServer = http.createServer((req, res) => {
      receivedKey = req.headers['x-internal-key'] as string | undefined
      res.writeHead(vannaStatus, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(vannaStatus === 200 ? { sql: 'SELECT 1', results: [{ n: 1 }] } : { detail: 'boom' }))
    })
    process.env.VANNA_API_BASE_URL = await listen(vannaServer)
    process.env.VANNA_INTERNAL_KEY = 'test-key'
    process.env.ALLOWED_ORIGINS = SITE
    const { default: app } = await import('../src/app')
    apiServer = http.createServer(app)
    api = await listen(apiServer)
  })

  after(() => {
    apiServer.close()
    vannaServer.close()
  })

  const askChat = (question: unknown) =>
    fetch(`${api}/api/chat-with-data`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
    })

  it('lets only the dashboard site call it from a browser', async () => {
    const ours = await fetch(`${api}/health`, { headers: { Origin: SITE } })
    assert.equal(ours.headers.get('access-control-allow-origin'), SITE)
    const other = await fetch(`${api}/health`, { headers: { Origin: 'https://evil.example' } })
    assert.equal(other.headers.get('access-control-allow-origin'), null)
  })

  it('forwards chat questions to Vanna with the shared key', async () => {
    vannaStatus = 200
    const response = await askChat('How many invoices?')
    assert.equal(response.status, 200)
    assert.deepEqual((await response.json()).results, [{ n: 1 }])
    assert.equal(receivedKey, 'test-key')
  })

  it('rejects a question that is too long before calling Vanna', async () => {
    const response = await askChat('x'.repeat(501))
    assert.equal(response.status, 400)
  })

  it('does not show internal error details', async () => {
    vannaStatus = 500
    const body = await (await askChat('How many invoices?')).json()
    assert.deepEqual(body, { error: 'Failed to process chat query' })
  })
})

describe('chat rate limit', () => {
  it('answers 429 with a readable message once the limit is used up', async () => {
    const app = express()
    app.use(chatLimiter(2))
    app.get('/', (_req, res) => res.json({ ok: true }))
    const server = http.createServer(app)
    const url = await listen(server)
    try {
      assert.equal((await fetch(url)).status, 200)
      assert.equal((await fetch(url)).status, 200)
      const blocked = await fetch(url)
      assert.equal(blocked.status, 429)
      assert.match((await blocked.json()).error, /Too many questions/)
    } finally {
      server.close()
    }
  })
})
