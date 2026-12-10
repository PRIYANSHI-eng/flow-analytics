import { Router } from 'express'
import prisma from '../lib/prisma'
import { getReportingDate, monthKey, monthStart, percentChange } from '../lib/period'

const router = Router()

// GET /api/stats - Overview statistics
router.get('/', async (req, res) => {
  try {
    const asOf = await getReportingDate()
    const yearStart = new Date(Date.UTC(asOf.getUTCFullYear(), 0, 1))
    const lastMonth = monthStart(asOf, -1)
    const thisMonth = monthStart(asOf)
    const nextMonth = monthStart(asOf, 1)

    // Total spend in the reporting year
    const totalSpendResult = await prisma.invoice.aggregate({
      where: {
        invoiceDate: {
          gte: yearStart,
          lt: nextMonth,
        },
      },
      _sum: {
        totalAmount: true,
      },
    })

    // Last month spend for comparison
    const lastMonthSpendResult = await prisma.invoice.aggregate({
      where: {
        invoiceDate: {
          gte: lastMonth,
          lt: thisMonth,
        },
      },
      _sum: {
        totalAmount: true,
      },
    })

    // This month spend
    const thisMonthSpendResult = await prisma.invoice.aggregate({
      where: {
        invoiceDate: {
          gte: thisMonth,
          lt: nextMonth,
        },
      },
      _sum: {
        totalAmount: true,
      },
    })

    const totalSpend = Number(totalSpendResult._sum.totalAmount || 0)
    const lastMonthSpend = Number(lastMonthSpendResult._sum.totalAmount || 0)
    const thisMonthSpend = Number(thisMonthSpendResult._sum.totalAmount || 0)
    const spendChange = percentChange(thisMonthSpend, lastMonthSpend)

    // Total Invoices Processed (all time)
    const totalInvoices = await prisma.invoice.count()
    const lastMonthInvoices = await prisma.invoice.count({
      where: {
        invoiceDate: {
          gte: lastMonth,
          lt: thisMonth,
        },
      },
    })
    const thisMonthInvoices = await prisma.invoice.count({
      where: {
        invoiceDate: {
          gte: thisMonth,
          lt: nextMonth,
        },
      },
    })
    const invoiceChange = percentChange(thisMonthInvoices, lastMonthInvoices)

    // Documents Uploaded (all time)
    const totalDocuments = await prisma.document.count()
    const documentsThisMonth = await prisma.document.count({
      where: {
        uploadedAt: {
          gte: thisMonth,
          lt: nextMonth,
        },
      },
    })
    const documentsLastMonth = await prisma.document.count({
      where: {
        uploadedAt: {
          gte: lastMonth,
          lt: thisMonth,
        },
      },
    })
    const documentChange = percentChange(documentsThisMonth, documentsLastMonth)

    // Average Invoice Value
    const avgInvoiceResult = await prisma.invoice.aggregate({
      _avg: {
        totalAmount: true,
      },
    })
    const avgInvoiceValue = Number(avgInvoiceResult._avg.totalAmount || 0)

    res.json({
      totalSpend: {
        current: totalSpend,
        previous: lastMonthSpend,
        change: spendChange,
      },
      invoiceCount: {
        current: totalInvoices,
        previous: lastMonthInvoices,
        change: invoiceChange,
      },
      documentUploads: {
        current: totalDocuments,
        previous: documentsLastMonth,
        change: documentChange,
      },
      avgInvoiceValue: {
        current: avgInvoiceValue,
        previous: avgInvoiceValue,
        change: null,
      },
      period: {
        year: asOf.getUTCFullYear(),
        month: monthKey(thisMonth),
        previousMonth: monthKey(lastMonth),
      },
    })
  } catch (error) {
    console.error('Error fetching stats:', error)
    res.status(500).json({ error: 'Failed to fetch statistics' })
  }
})

export default router
