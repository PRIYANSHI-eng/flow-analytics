import { Router } from 'express'
import fetch from 'node-fetch'
import { checkQuestion } from '../lib/security'

const router = Router()

// POST /api/chat-with-data - Forward to Vanna AI
router.post('/', async (req, res) => {
  const checked = checkQuestion(req.body?.question)
  if ('error' in checked) {
    return res.status(400).json({ error: checked.error })
  }
  const { question } = checked

  try {
    const vannaUrl = process.env.VANNA_API_BASE_URL || 'http://localhost:8000'

    console.log('🤖 Forwarding question to Vanna AI:', question)

    // The Vanna service accepts only requests carrying this shared key,
    // so it cannot be called directly to spend the Groq quota
    const response = await fetch(`${vannaUrl}/ask`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Internal-Key': process.env.VANNA_INTERNAL_KEY || '',
      },
      body: JSON.stringify({ question }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('❌ Vanna API error:', response.status, errorText)
      throw new Error(`Vanna API error: ${response.statusText}`)
    }

    const data: any = await response.json()

    res.json({
      question,
      sql: data.sql,
      results: data.results,
      success: !data.error,
      error: data.error,
    })
  } catch (error) {
    // Details go to the server log only, never to the visitor
    console.error('❌ Error in chat endpoint:', error)
    res.status(500).json({ error: 'Failed to process chat query' })
  }
})

export default router
