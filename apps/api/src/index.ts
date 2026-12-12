// Load .env before anything reads process.env
import 'dotenv/config'
import prisma from './lib/prisma'
import app from './app'

const PORT = Number(process.env.PORT) || 3001

// Start server only if not in Vercel serverless environment
if (process.env.VERCEL !== '1') {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 API Server running on http://localhost:${PORT}`)
    console.log(`   Also available at http://0.0.0.0:${PORT}`)
  })

  // Graceful shutdown
  process.on('SIGINT', async () => {
    await prisma.$disconnect()
    process.exit(0)
  })
}

// Export for Vercel serverless
export default app
