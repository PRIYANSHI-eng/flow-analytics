import prisma from './prisma'

/**
 * The date the dashboard reports "as of": the newest invoice date that is not
 * in the future. With live data this is the current month; with older data the
 * dashboard shows the latest period that has invoices instead of empty charts.
 */
export async function getReportingDate(): Promise<Date> {
  const now = new Date()
  const latest = await prisma.invoice.aggregate({
    where: { invoiceDate: { lte: now } },
    _max: { invoiceDate: true },
  })
  return latest._max.invoiceDate ?? now
}

/** First day (UTC) of the month `offset` months away from `date`. */
export function monthStart(date: Date, offset = 0): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1))
}

/** YYYY-MM */
export function monthKey(date: Date): string {
  return date.toISOString().substring(0, 7)
}

/** Percentage change, or null when there is no meaningful base to compare with. */
export function percentChange(current: number, previous: number): number | null {
  if (previous <= 0 || current < 0) return null
  return ((current - previous) / previous) * 100
}
