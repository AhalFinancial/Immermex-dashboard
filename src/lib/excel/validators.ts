// Zod validation schemas for Excel sheet data
// Position-based column mapping with type coercion and error collection

import { z } from 'zod'
import type {
  BalanzaRow,
  VentasRow,
  InvPlantaRow,
  InvFiscalRow,
  SheetValidationError,
  SheetValidationResult
} from '../types/excel'

// =============================================================================
// Helper: Numeric Field with Coercion
// =============================================================================

// Handles both number and string inputs (Excel cells may be either)
// Removes commas from string numbers (e.g., "1,234.56" -> 1234.56)
const numericField = z.number().finite()
  .or(z.string().transform((val, ctx) => {
    const cleaned = val.replace(/,/g, '')
    const num = parseFloat(cleaned)
    if (isNaN(num)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Expected number',
      })
      return z.NEVER
    }
    return num
  }))

// Optional numeric field (defaults to null)
const optionalNumericField = numericField.optional().nullable()

// =============================================================================
// Sheet Schemas
// =============================================================================

// Balanza de Comprobacion (Trial Balance)
// Columns: cuenta_codigo, nombre, saldo_inicial, cargos, abonos, saldo_final
const BalanzaRowSchema = z.object({
  cuenta_codigo: z.string().min(1, 'Account code is required'),
  nombre: z.string().min(1, 'Account name is required'),
  saldo_inicial: numericField.default(0),
  cargos: numericField.default(0),
  abonos: numericField.default(0),
  saldo_final: numericField.default(0),
})

// Ventas (Sales Transactions)
// Handles 2-digit year conversion to 4-digit (e.g., 26 -> 2026)
const VentasRowSchema = z.object({
  cliente: z.string().min(1, 'Customer name is required'),
  ano: z.number().int().transform((val) => {
    // Convert 2-digit year to 4-digit (18-99 -> 2018-2099)
    if (val < 100) {
      return 2000 + val
    }
    return val
  }),
  mes: z.number().int().min(1, 'Month must be 1-12').max(12, 'Month must be 1-12'),
  ano_mes: z.number().int().optional().nullable(),
  codigo: z.string().min(1, 'Product code is required'),
  nombre_producto: z.string().optional().nullable(),
  micrage: z.string().optional().nullable(),
  medida: z.string().optional().nullable(),
  kgs: numericField,
  unidad: z.string().default('KGS'),
  mxn: numericField,
  neto_descuento: optionalNumericField,
  impuesto: optionalNumericField,
  total: numericField,
  familia: z.string().optional().nullable(),
})

// Inventario en Planta (Plant Inventory)
const InvPlantaRowSchema = z.object({
  codigo: z.string().min(1, 'Product code is required'),
  producto: z.string().optional().nullable(),
  existencia: numericField,
  unidad: z.string().default('KGS'),
  familia: z.string().optional().nullable(),
  ancho: z.string().optional().nullable(),
})

// Inventario Fiscal (IMMEX/Bonded Warehouse Inventory)
const InvFiscalRowSchema = z.object({
  imi: z.string().min(1, 'IMI number is required'),
  material: z.string().min(1, 'Material description is required'),
  existencia: numericField,
  unidad: z.string().default('KGS'),
  familia: z.string().optional().nullable(),
  ancho: z.string().optional().nullable(),
  proveedor: z.string().optional().nullable(),
})

// =============================================================================
// Validator Functions
// =============================================================================

/**
 * Helper to check if a row should be skipped
 * - Rows containing 'BORRAR' (case-insensitive) in any text field
 * - Completely empty rows (all cells null/undefined/empty string)
 */
function shouldSkipRow(row: any[]): boolean {
  // Check for BORRAR marker
  const hasBorrar = row.some(cell =>
    cell && typeof cell === 'string' && cell.toUpperCase().includes('BORRAR')
  )

  if (hasBorrar) return true

  // Check if completely empty
  const hasAnyData = row.some(cell =>
    cell !== null && cell !== undefined && cell !== ''
  )

  return !hasAnyData
}

/**
 * Validate Balanza sheet
 * Position-based mapping: 0=cuenta_codigo, 1=nombre, 2=saldo_inicial, 3=cargos, 4=abonos, 5=saldo_final
 */
export function validateBalanzaSheet(rawData: any[][]): SheetValidationResult<BalanzaRow> {
  const errors: SheetValidationError[] = []
  const validatedRows: BalanzaRow[] = []

  // Skip header row (index 0)
  const dataRows = rawData.slice(1)

  dataRows.forEach((row, idx) => {
    // Skip BORRAR rows and empty rows
    if (shouldSkipRow(row)) return

    const rowData = {
      cuenta_codigo: row[0],
      nombre: row[1],
      saldo_inicial: row[2],
      cargos: row[3],
      abonos: row[4],
      saldo_final: row[5],
    }

    const result = BalanzaRowSchema.safeParse(rowData)

    if (!result.success) {
      result.error.issues.forEach((err: any) => {
        errors.push({
          sheet: 'Balanza',
          row: idx + 2,  // +2 accounts for 0-index and header row
          column: err.path.join('.'),
          message: err.message,
        })
      })
    } else {
      validatedRows.push(result.data)
    }
  })

  return {
    success: errors.length === 0,
    data: validatedRows,
    errors,
    rowCount: validatedRows.length,
  }
}

/**
 * Validate Ventas sheet
 * Position-based mapping with SKIP columns L (index 11), P (index 15), Q (index 16)
 * Columns: A=cliente, B=ano, C=mes, D=ano_mes, E=codigo, F=nombre_producto, G=micrage,
 *          H=medida, I=kgs, J=unidad, K=mxn, [SKIP L], M=neto_descuento, N=impuesto,
 *          O=total, [SKIP P, Q], R=familia
 */
export function validateVentasSheet(rawData: any[][]): SheetValidationResult<VentasRow> {
  const errors: SheetValidationError[] = []
  const validatedRows: VentasRow[] = []

  const dataRows = rawData.slice(1)

  dataRows.forEach((row, idx) => {
    if (shouldSkipRow(row)) return

    const rowData = {
      cliente: row[0],
      ano: row[1],
      mes: row[2],
      ano_mes: row[3],
      codigo: row[4],
      nombre_producto: row[5],
      micrage: row[6],
      medida: row[7],
      kgs: row[8],
      unidad: row[9] || 'KGS',
      mxn: row[10],
      // Skip row[11] (column L - duplicate P.U.)
      neto_descuento: row[12],
      impuesto: row[13],
      total: row[14],
      // Skip row[15] (column P - 'pu')
      // Skip row[16] (column Q - 'Columna1')
      familia: row[17],
    }

    const result = VentasRowSchema.safeParse(rowData)

    if (!result.success) {
      result.error.issues.forEach((err: any) => {
        errors.push({
          sheet: 'Ventas',
          row: idx + 2,
          column: err.path.join('.'),
          message: err.message,
        })
      })
    } else {
      validatedRows.push(result.data)
    }
  })

  return {
    success: errors.length === 0,
    data: validatedRows,
    errors,
    rowCount: validatedRows.length,
  }
}

/**
 * Validate Inv Planta sheet
 * Position-based mapping: 0=codigo, 1=producto, 2=existencia, 3=unidad, 4=familia, 5=ancho
 */
export function validateInvPlantaSheet(rawData: any[][]): SheetValidationResult<InvPlantaRow> {
  const errors: SheetValidationError[] = []
  const validatedRows: InvPlantaRow[] = []

  const dataRows = rawData.slice(1)

  dataRows.forEach((row, idx) => {
    if (shouldSkipRow(row)) return

    const rowData = {
      codigo: row[0],
      producto: row[1],
      existencia: row[2],
      unidad: row[3] || 'KGS',
      familia: row[4],
      ancho: row[5],
    }

    const result = InvPlantaRowSchema.safeParse(rowData)

    if (!result.success) {
      result.error.issues.forEach((err: any) => {
        errors.push({
          sheet: 'Inv Planta',
          row: idx + 2,
          column: err.path.join('.'),
          message: err.message,
        })
      })
    } else {
      validatedRows.push(result.data)
    }
  })

  return {
    success: errors.length === 0,
    data: validatedRows,
    errors,
    rowCount: validatedRows.length,
  }
}

/**
 * Validate Inv Fiscal sheet
 * Position-based mapping: 0=imi, 1=material, 2=existencia, 3=unidad, 4=familia, 5=ancho, 6=proveedor
 */
export function validateInvFiscalSheet(rawData: any[][]): SheetValidationResult<InvFiscalRow> {
  const errors: SheetValidationError[] = []
  const validatedRows: InvFiscalRow[] = []

  const dataRows = rawData.slice(1)

  dataRows.forEach((row, idx) => {
    if (shouldSkipRow(row)) return

    const rowData = {
      imi: row[0],
      material: row[1],
      existencia: row[2],
      unidad: row[3] || 'KGS',
      familia: row[4],
      ancho: row[5],
      proveedor: row[6],
    }

    const result = InvFiscalRowSchema.safeParse(rowData)

    if (!result.success) {
      result.error.issues.forEach((err: any) => {
        errors.push({
          sheet: 'Inv Fiscal',
          row: idx + 2,
          column: err.path.join('.'),
          message: err.message,
        })
      })
    } else {
      validatedRows.push(result.data)
    }
  })

  return {
    success: errors.length === 0,
    data: validatedRows,
    errors,
    rowCount: validatedRows.length,
  }
}
