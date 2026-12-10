import { Router } from 'express'
import prisma from '../lib/prisma'
import { getReportingDate, monthKey, monthStart } from '../lib/period'

const router = Router()

// GET /api/trends/invoice-volume - Invoice count and spend over time
router.get('/invoice-volume', async (req, res) => {
  try {
    const { months = '12' } = req.query
    const monthsNum = Math.min(Math.max(parseInt(months as string) || 12, 1), 120)

    const asOf = await getReportingDate()
    const startDate = monthStart(asOf, 1 - monthsNum)
    const endDate = monthStart(asOf, 1)

    // Get invoices grouped by month
    const invoices = await prisma.invoice.findMany({
      where: {
        invoiceDate: {
          gte: startDate,
          lt: endDate,
        },
      },
      select: {
        invoiceDate: true,
        totalAmount: true,
      },
    })

    // Group by month
    const monthlyData: Record<string, { count: number; spend: number }> = {}

    // Start every month at zero so months without invoices still show
    for (let i = 0; i < monthsNum; i++) {
      monthlyData[monthKey(monthStart(startDate, i))] = { count: 0, spend: 0 }
    }

    invoices.forEach((inv: { invoiceDate: Date | null; totalAmount: any }) => {
      if (inv.invoiceDate) {
        const month = monthlyData[monthKey(inv.invoiceDate)]
        month.count++
        month.spend += Number(inv.totalAmount)
      }
    })

    // Convert to array and sort
    const result = Object.entries(monthlyData)
      .map(([month, data]) => ({
        month,
        invoiceCount: data.count,
        totalSpend: Math.round(data.spend * 100) / 100,
      }))
      .sort((a, b) => a.month.localeCompare(b.month))

    res.json(result)
  } catch (error) {
    console.error('Error fetching invoice trends:', error)
    res.status(500).json({ error: 'Failed to fetch invoice trends' })
  }
})

// GET /api/trends/category-spend - Spend by category
router.get('/category-spend', async (req, res) => {
  try {
    // For demo purposes, we'll categorize by GL Account
    const lineItems = await prisma.invoiceLineItem.findMany({
      select: {
        glAccount: true,
        totalPrice: true,
      },
    })

    const categories: Record<string, number> = {
      Operations: 0,
      Marketing: 0,
      Facilities: 0,
    }

    lineItems.forEach((item: { glAccount: string | null; totalPrice: any }) => {
      const price = Math.abs(Number(item.totalPrice || 0))
      const account = item.glAccount || '0000'

      // Simple categorization logic (customize based on your needs)
      if (account.startsWith('4')) {
        categories.Operations += price
      } else if (account.startsWith('5')) {
        categories.Marketing += price
      } else {
        categories.Facilities += price
      }
    })

    const total = Object.values(categories).reduce((sum, amount) => sum + amount, 0)

    const result = Object.entries(categories).map(([category, amount]) => ({
      category,
      amount,
      percentage: total > 0 ? (amount / total) * 100 : 0,
    }))

    res.json(result)
  } catch (error) {
    console.error('Error fetching category spend:', error)
    res.status(500).json({ error: 'Failed to fetch category spend' })
  }
})

// GET /api/trends/cash-outflow - Cash outflow by amount range
router.get('/cash-outflow', async (req, res) => {
  try {
    // Get all invoices and group by amount ranges
    const invoices = await prisma.invoice.findMany({
      select: {
        totalAmount: true,
      },
    })

    // Define amount ranges
    const ranges = [
      { label: '€0-€1k', min: 0, max: 1000 },
      { label: '€1k-€5k', min: 1000, max: 5000 },
      { label: '€5k-€10k', min: 5000, max: 10000 },
      { label: '€10k+', min: 10000, max: Infinity },
    ]

    const result = ranges.map(range => {
      const filtered = invoices.filter(inv => {
        const amount = Number(inv.totalAmount)
        return amount >= range.min && amount < range.max
      })

      const total = filtered.reduce((sum, inv) => sum + Number(inv.totalAmount), 0)

      return {
        range: range.label,
        amount: Math.round(total),
        count: filtered.length,
      }
    })

    res.json(result)
  } catch (error) {
    console.error('Error fetching cash outflow:', error)
    res.status(500).json({ error: 'Failed to fetch cash outflow' })
  }
})

export default router
