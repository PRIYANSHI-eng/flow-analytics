import type { CorsOptions } from 'cors'
import rateLimit from 'express-rate-limit'

// The demo stays open to visitors. These limits stop one person from
// draining the Groq quota or hammering the database.

const DEFAULT_ORIGINS = ['https://flow-analytics-web.vercel.app', 'http://localhost:3000']

export function allowedOrigins(value = process.env.ALLOWED_ORIGINS): string[] {
  const origins = (value || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
  return origins.length > 0 ? origins : DEFAULT_ORIGINS
}

// Browsers may call the API only from the dashboard's own site. Requests
// without an Origin header (curl, server-to-server) are not browser
// requests, so CORS does not apply to them; the rate limits still do.
export function corsOptions(origins = allowedOrigins()): CorsOptions {
  return {
    origin: (origin, callback) => callback(null, !origin || origins.includes(origin)),
    methods: ['GET', 'POST'],
  }
}

const tooMany = (message: string) => ({
  standardHeaders: 'draft-7' as const,
  legacyHeaders: false,
  message: { error: message },
})

// A dashboard page load makes about six requests, so this leaves plenty of room.
export const apiLimiter = (limit = 120) =>
  rateLimit({ windowMs: 60_000, limit, ...tooMany('Too many requests. Please wait a minute and try again.') })

// Each chat question costs an LLM call, so it gets a much tighter limit.
export const chatLimiter = (limit = 10) =>
  rateLimit({ windowMs: 60_000, limit, ...tooMany('Too many questions. Please wait a minute and try again.') })

export const MAX_PAGE_SIZE = 100

export function parsePaging(page: unknown, pageSize: unknown) {
  const toInt = (value: unknown, fallback: number) => {
    const n = Number.parseInt(String(value ?? ''), 10)
    return Number.isFinite(n) ? n : fallback
  }
  const pageNum = Math.max(1, toInt(page, 1))
  const pageSizeNum = Math.min(MAX_PAGE_SIZE, Math.max(1, toInt(pageSize, 10)))
  return { pageNum, pageSizeNum, skip: (pageNum - 1) * pageSizeNum }
}

export const MAX_QUESTION_LENGTH = 500

// Returns the cleaned question, or an error message for the user.
export function checkQuestion(question: unknown): { question: string } | { error: string } {
  if (typeof question !== 'string' || !question.trim()) {
    return { error: 'Question is required' }
  }
  if (question.length > MAX_QUESTION_LENGTH) {
    return { error: `Please keep questions under ${MAX_QUESTION_LENGTH} characters` }
  }
  return { question: question.trim() }
}
