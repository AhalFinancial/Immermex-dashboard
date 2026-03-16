// TypeScript types for Excel processing pipeline
// Defines interfaces for parsed Excel data, validation results, and upload outcomes

// =============================================================================
// Period Detection
// =============================================================================

export interface Period {
  year: number
  month: number
  batchKey: string      // 'YYYY-MM' format (e.g., '2026-01')
  display: string       // Spanish display format (e.g., 'Enero 2026')
  fromFilename?: boolean // Whether period was detected from filename (false = fallback)
}

// =============================================================================
// Validation Error Tracking
// =============================================================================

export interface SheetValidationError {
  sheet: string         // Sheet name ('Balanza', 'Ventas', etc.)
  row: number          // 1-based row number in Excel (includes header offset)
  column: string       // Column name from schema
  message: string      // Error description
}

export interface SheetValidationResult<T> {
  success: boolean
  data: T[]
  errors: SheetValidationError[]
  rowCount: number
}

// =============================================================================
// Row Types (match database fact table columns)
// =============================================================================

export interface BalanzaRow {
  cuenta_codigo: string
  nombre: string
  saldo_inicial: number
  cargos: number
  abonos: number
  saldo_final: number
}

export interface VentasRow {
  cliente: string
  ano: number          // 4-digit year (converted from 2-digit if needed)
  mes: number          // Month (1-12)
  ano_mes?: number | null
  codigo: string
  nombre_producto?: string | null
  micrage?: string | null
  medida?: string | null
  kgs: number
  unidad: string
  mxn: number
  neto_descuento?: number | null
  impuesto?: number | null
  total: number
  familia?: string | null
}

export interface InvPlantaRow {
  codigo: string
  producto?: string | null
  existencia: number
  unidad: string
  familia?: string | null
  ancho?: string | null
}

export interface InvFiscalRow {
  imi: string
  material: string
  existencia: number
  unidad: string
  familia?: string | null
  ancho?: string | null
  proveedor?: string | null
}

// =============================================================================
// Parsed Workbook Result
// =============================================================================

export interface ParsedWorkbook {
  balanza: SheetValidationResult<BalanzaRow>
  ventas: SheetValidationResult<VentasRow>
  invPlanta: SheetValidationResult<InvPlantaRow>
  invFiscal: SheetValidationResult<InvFiscalRow>
}

// =============================================================================
// Upload Result
// =============================================================================

export interface UploadResult {
  success: boolean
  batchId?: number
  period?: Period
  summary?: {
    rowCounts: Record<string, number>
  }
  errors?: SheetValidationError[]
}
