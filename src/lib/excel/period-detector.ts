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
        display: `${MONTH_NAMES_ES[month - 1]} ${year}`,
        fromFilename: true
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
          display: `${MONTH_NAMES_ES[i]} ${year}`,
          fromFilename: true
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
    display: `${MONTH_NAMES_ES[month - 1]} ${year}`,
    fromFilename: false
  }
}

/**
 * Detects period from parsed Ventas rows by looking at the last rows in the sheet.
 * Takes the latest year/month found in the tail of the data (last 50 rows).
 * If the latest month matches the current month, assumes incomplete data
 * and picks the previous complete month instead.
 *
 * @param ventasRows - Parsed and validated Ventas rows with ano/mes fields
 * @returns Period object or null if no rows available
 */
export function detectPeriodFromData(ventasRows: { ano: number; mes: number }[]): Period | null {
  if (ventasRows.length === 0) return null

  // Look at the last 50 rows to find the latest period
  const tail = ventasRows.slice(-50)

  let maxYear = 0
  let maxMonth = 0
  for (const row of tail) {
    if (row.ano > maxYear || (row.ano === maxYear && row.mes > maxMonth)) {
      maxYear = row.ano
      maxMonth = row.mes
    }
  }

  if (maxYear === 0) return null

  // Cross-check: if latest month matches current month, step back one month
  // (current month data is likely incomplete — user wants last complete month)
  const now = new Date()
  if (maxYear === now.getFullYear() && maxMonth === now.getMonth() + 1) {
    maxMonth -= 1
    if (maxMonth === 0) {
      maxMonth = 12
      maxYear -= 1
    }
  }

  return {
    year: maxYear,
    month: maxMonth,
    batchKey: `${maxYear}-${String(maxMonth).padStart(2, '0')}`,
    display: `${MONTH_NAMES_ES[maxMonth - 1]} ${maxYear}`
  }
}
