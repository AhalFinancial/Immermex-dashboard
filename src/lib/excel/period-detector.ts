// Period detection from Excel filename
// Implements 3-tier detection strategy: YYYY-MM pattern, Spanish month name, fallback to current month

import type { Period } from '../types/excel'

// Spanish month names for detection and display
export const MONTH_NAMES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre'
] as const

/**
 * Detects the upload period from Excel filename using 3-tier strategy:
 * 1. YYYY-MM pattern (e.g., "Reporte 2026-03.xlsx")
 * 2. Spanish month name + year (e.g., "Enero 2026 Reporte.xlsx")
 * 3. Fallback to current month/year
 *
 * @param filename - Excel filename (e.g., "Plantilla Reporte.xlsx")
 * @returns Period object with year, month, batchKey, and Spanish display string
 */
export function detectPeriod(filename: string): Period {
  // Strategy 1: YYYY-MM pattern
  const yyyymmMatch = filename.match(/(\d{4})-(\d{2})/)
  if (yyyymmMatch) {
    const year = parseInt(yyyymmMatch[1], 10)
    const month = parseInt(yyyymmMatch[2], 10)

    if (month >= 1 && month <= 12) {
      return {
        year,
        month,
        batchKey: `${year}-${String(month).padStart(2, '0')}`,
        display: `${MONTH_NAMES_ES[month - 1]} ${year}`
      }
    }
  }

  // Strategy 2: Spanish month name + year
  const filenameLower = filename.toLowerCase()

  for (let i = 0; i < MONTH_NAMES_ES.length; i++) {
    const monthName = MONTH_NAMES_ES[i].toLowerCase()

    if (filenameLower.includes(monthName)) {
      // Look for a 4-digit year near the month name
      const yearMatch = filename.match(/20\d{2}/)

      if (yearMatch) {
        const year = parseInt(yearMatch[0], 10)
        const month = i + 1

        return {
          year,
          month,
          batchKey: `${year}-${String(month).padStart(2, '0')}`,
          display: `${MONTH_NAMES_ES[i]} ${year}`
        }
      }
    }
  }

  // Strategy 3: Fallback to current month/year
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1

  return {
    year,
    month,
    batchKey: `${year}-${String(month).padStart(2, '0')}`,
    display: `${MONTH_NAMES_ES[month - 1]} ${year}`
  }
}
