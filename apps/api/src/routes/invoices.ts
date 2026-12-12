import { Router } from 'express'
import prisma from '../lib/prisma'
import { parsePaging } from '../lib/security'

const router = Router()

// GET /api/invoices - List invoices with filtering
router.get('/', async (req, res) => {
  try {
    const { page, pageSize, sortBy = 'invoiceDate' } = req.query
    // Only plain values reach the query: anything else falls back to a default
    const sortOrder = req.query.sortOrder === 'asc' ? 'asc' : 'desc'
    const search = typeof req.query.search === 'string' ? req.query.search.slice(0, 100) : ''

    // Clamped so one request cannot ask for every row at once
    const { pageNum, pageSizeNum, skip } = parsePaging(page, pageSize)

    // Invoices without a date go last in either direction
    const orderBy: any = sortBy === 'amount' || sortBy === 'totalAmount'
      ? { totalAmount: sortOrder }
      : { invoiceDate: { sort: sortOrder, nulls: 'last' } }

    const where: any = {}

    if (search) {
      where.OR = [
        { invoiceCode: { contains: search, mode: 'insensitive' } },
        { vendor: { name: { contains: search, mode: 'insensitive' } } },
      ]
    }

    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        include: {
          vendor: {
            select: {
              name: true,
            },
          },
          customer: {
            select: {
              name: true,
            },
          },
          payment: {
            select: {
              dueDate: true,
            },
          },
        },
        // The id breaks ties, so an invoice cannot repeat across pages
        orderBy: [orderBy, { id: 'asc' }],
        skip,
        take: pageSizeNum,
      }),
      prisma.invoice.count({ where }),
    ])

    const now = new Date()
    res.json({
      invoices: invoices.map((inv: any) => ({
        id: inv.id,
        invoiceCode: inv.invoiceCode,
        vendorName: inv.vendor.name,
        customerName: inv.customer?.name || null,
        invoiceDate: inv.invoiceDate?.toISOString() || null,
        totalAmount: Number(inv.totalAmount),
        currency: inv.currency,
        status: (inv.payment?.dueDate && new Date(inv.payment.dueDate) < now)
            ? 'overdue'
            : 'pending',
        dueDate: inv.payment?.dueDate?.toISOString() || null,
        paymentDate: null,
      })),
      total,
      page: pageNum,
      pageSize: pageSizeNum,
    })
  } catch (error) {
    console.error('Error fetching invoices:', error)
    res.status(500).json({ error: 'Failed to fetch invoices' })
  }
})

export default router
