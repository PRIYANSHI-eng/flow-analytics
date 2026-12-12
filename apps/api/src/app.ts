import express, { Request, Response } from 'express'
import cors from 'cors'
import statsRouter from './routes/stats'
import invoicesRouter from './routes/invoices'
import vendorsRouter from './routes/vendors'
import trendsRouter from './routes/trends'
import chatRouter from './routes/chat'
import { apiLimiter, chatLimiter, corsOptions } from './lib/security'

const app = express()
// Vercel sits in front of the app, so the client's IP is in X-Forwarded-For
app.set('trust proxy', 1)

// Middleware
app.use(cors(corsOptions()))
app.use(express.json({ limit: '10kb' }))
app.use('/api', apiLimiter())
app.use('/api/chat-with-data', chatLimiter())

// Root endpoint
app.get('/', (req: Request, res: Response) => {
  res.json({
    name: 'Flow Analytics API',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      health: '/health',
      stats: '/api/stats',
      invoices: '/api/invoices',
      vendors: '/api/vendors/top10',
      trends: {
        invoiceVolume: '/api/trends/invoice-volume',
        categorySpend: '/api/trends/category-spend',
        cashOutflow: '/api/trends/cash-outflow',
      },
      chat: '/api/chat-with-data (POST)',
    },
    documentation: 'See README.md for full API documentation',
  })
})

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Routes
app.use('/api/stats', statsRouter)
app.use('/api/invoices', invoicesRouter)
app.use('/api/vendors', vendorsRouter)
app.use('/api/trends', trendsRouter)
app.use('/api/chat-with-data', chatRouter)

// Backward compatibility alias for spec requirement
app.use('/api/invoice-trends', trendsRouter)
app.use('/api/category-spend', trendsRouter)
app.use('/api/cash-outflow', trendsRouter)

// Error handling
app.use((err: any, req: Request, res: Response, next: any) => {
  console.error(err.stack)
  if (err.type === 'entity.too.large' || err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid request body' })
  }
  res.status(500).json({ error: 'Something went wrong!' })
})

export default app
