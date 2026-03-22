// Chart Formatting Utilities
// Spanish month names, currency, weight, and percentage formatting

import { format } from 'date-fns'
import { es } from 'date-fns/locale'

/**
 * Returns full Spanish month name with first letter capitalized
 * @param month - Month number (1-12)
 */
export function getSpanishMonthName(month: number): string {
  const date = new Date(2000, month - 1, 1)
  const monthName = format(date, 'MMMM', { locale: es })
  return monthName.charAt(0).toUpperCase() + monthName.slice(1)
}

/**
 * Returns 3-letter Spanish month abbreviation
 * @param month - Month number (1-12)
 */
export function getSpanishMonthAbbr(month: number): string {
  const date = new Date(2000, month - 1, 1)
  const abbr = format(date, 'MMM', { locale: es })
  return abbr.charAt(0).toUpperCase() + abbr.slice(1)
}

/**
 * Formats currency value in Mexican pesos (no decimals)
 * @param value - Numeric value
 * @returns Formatted string like "$1,234,567"
 */
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

/**
 * Formats weight value in metric tons (no decimals)
 * @param value - Numeric value in tons
 * @returns Formatted string like "1,234 TON"
 */
export function formatWeight(value: number): string {
  return `${formatNumber(value)} TON`
}

/**
 * Formats percentage value (1 decimal)
 * @param value - Numeric value (25.12 -> "25.1%")
 * @returns Formatted string like "25.1%"
 */
export function formatPercentage(value: number): string {
  return `${value.toFixed(1)}%`
}

/**
 * Formats number with thousand separators (no decimals)
 * @param value - Numeric value
 * @returns Formatted string like "1,234"
 */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat('es-MX', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

/**
 * Formats currency with millions/thousands suffix for compact display
 * @param value - Numeric value
 * @returns Formatted string like "$6.3M" or "$125K"
 */
export function formatCurrencyMillion(value: number): string {
  if (Math.abs(value) >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(1)}M`
  }
  if (Math.abs(value) >= 1_000) {
    return `$${(value / 1_000).toFixed(0)}K`
  }
  return formatCurrency(value)
}
