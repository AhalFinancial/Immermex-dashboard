// Excel file parsing orchestrator using SheetJS (xlsx)
// Reads workbook, validates sheet structure, and coordinates validation

import * as XLSX from 'xlsx'
import type { ParsedWorkbook, SheetValidationError } from '../types/excel'
import {
  validateBalanzaSheet,
  validateVentasSheet,
  validateInvPlantaSheet,
  validateInvFiscalSheet,
} from './validators'

// Required sheet names in the workbook
const REQUIRED_SHEETS = ['Balanza', 'Ventas', 'Inv Planta', 'Inv Fiscal'] as const

/**
 * Validate file type and size before parsing
 */
export function validateFileType(file: File): { valid: boolean; error?: string } {
  // Check file extension
  if (!file.name.endsWith('.xlsx')) {
    return {
      valid: false,
      error: 'Invalid file format. Please upload an .xlsx file.',
    }
  }

  // Check file size (10MB limit per next.config.ts)
  const MAX_SIZE = 10 * 1024 * 1024 // 10MB in bytes
  if (file.size > MAX_SIZE) {
    return {
      valid: false,
      error: `File size exceeds 10MB limit. Current size: ${(file.size / 1024 / 1024).toFixed(2)}MB`,
    }
  }

  return { valid: true }
}

/**
 * Parse Excel file and validate all 4 sheets
 *
 * @param buffer - ArrayBuffer from File.arrayBuffer()
 * @returns ParsedWorkbook with validation results for each sheet
 */
export function parseExcelFile(buffer: ArrayBuffer): ParsedWorkbook {
  // Step 1: Read workbook
  const workbook = XLSX.read(buffer, { type: 'array' })

  // Step 2: Validate required sheets exist
  const missingSheets = REQUIRED_SHEETS.filter(
    (sheetName) => !workbook.SheetNames.includes(sheetName)
  )

  if (missingSheets.length > 0) {
    // Return early with sheet-name errors
    const error: SheetValidationError = {
      sheet: 'Workbook',
      row: 0,
      column: 'sheets',
      message: `Missing required sheets: ${missingSheets.join(', ')}`,
    }

    return {
      balanza: { success: false, data: [], errors: [error], rowCount: 0 },
      ventas: { success: false, data: [], errors: [], rowCount: 0 },
      invPlanta: { success: false, data: [], errors: [], rowCount: 0 },
      invFiscal: { success: false, data: [], errors: [], rowCount: 0 },
    }
  }

  // Step 3: Parse each sheet to raw 2D array
  // Use header: 1 to get raw array (not object), defval: null for empty cells
  const balanzaRaw = XLSX.utils.sheet_to_json<any[]>(
    workbook.Sheets['Balanza'],
    { header: 1, defval: null }
  )
  const ventasRaw = XLSX.utils.sheet_to_json<any[]>(
    workbook.Sheets['Ventas'],
    { header: 1, defval: null }
  )
  const invPlantaRaw = XLSX.utils.sheet_to_json<any[]>(
    workbook.Sheets['Inv Planta'],
    { header: 1, defval: null }
  )
  const invFiscalRaw = XLSX.utils.sheet_to_json<any[]>(
    workbook.Sheets['Inv Fiscal'],
    { header: 1, defval: null }
  )

  // Step 4: Validate each sheet
  const balanzaResult = validateBalanzaSheet(balanzaRaw)
  const ventasResult = validateVentasSheet(ventasRaw)
  const invPlantaResult = validateInvPlantaSheet(invPlantaRaw)
  const invFiscalResult = validateInvFiscalSheet(invFiscalRaw)

  // Step 5: Return parsed workbook (all-or-nothing validation checked by caller)
  return {
    balanza: balanzaResult,
    ventas: ventasResult,
    invPlanta: invPlantaResult,
    invFiscal: invFiscalResult,
  }
}

/**
 * Check if parsed workbook has any validation errors (all-or-nothing)
 */
export function hasValidationErrors(workbook: ParsedWorkbook): boolean {
  return (
    !workbook.balanza.success ||
    !workbook.ventas.success ||
    !workbook.invPlanta.success ||
    !workbook.invFiscal.success
  )
}

/**
 * Collect all validation errors from parsed workbook
 */
export function collectAllErrors(workbook: ParsedWorkbook): SheetValidationError[] {
  return [
    ...workbook.balanza.errors,
    ...workbook.ventas.errors,
    ...workbook.invPlanta.errors,
    ...workbook.invFiscal.errors,
  ]
}
