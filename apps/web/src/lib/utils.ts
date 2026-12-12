import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Invoice amounts are stored in euros. */
export function formatCurrency(value: number) {
  return value.toLocaleString("en-US", { style: "currency", currency: "EUR" })
}

/** "2025-11" -> "Nov 2025" */
export function formatMonth(month: string) {
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
}

/** 5680 -> "€5,680" (whole euros, for lists and labels) */
export function formatCurrencyWhole(value: number) {
  return value.toLocaleString("en-US", { style: "currency", currency: "EUR", maximumFractionDigits: 0 })
}

/** 15168 -> "€15k", for chart axes */
export function formatCurrencyCompact(value: number) {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "EUR",
    notation: "compact",
    maximumFractionDigits: 1,
  })
}

/** "2025-11" -> "Nov" */
export function formatMonthShort(month: string) {
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" })
}

export function plural(count: number, word: string) {
  return `${count.toLocaleString()} ${word}${count === 1 ? "" : "s"}`
}
