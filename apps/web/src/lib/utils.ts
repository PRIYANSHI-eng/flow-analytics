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
