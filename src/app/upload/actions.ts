'use server'

// Server Actions for Excel file upload processing
// Implements 2-step upload flow: validate & preview → confirm & load

import { createClient } from '@/lib/supabase/server'
import { parseExcelFile, validateFileType, hasValidationErrors, collectAllErrors } from '@/lib/excel/parser'
import { detectPeriod, detectPeriodFromData } from '@/lib/excel/period-detector'
import type {
  Period,
  SheetValidationError,
  BalanzaRow,
  VentasRow,
  InvPlantaRow,
  InvFiscalRow
} from '@/lib/types/excel'

// =============================================================================
// Return Types
// =============================================================================

export interface PreviewResult {
  success: boolean
  errors?: SheetValidationError[]
  period?: Period
  needsConfirmation?: boolean
  existingData?: {
    version: number
    rowCounts: Record<string, number>
  }
  newRowCounts?: Record<string, number>
  parsedData?: {
    balanzaRows: BalanzaRow[]
    ventasRows: VentasRow[]
    invPlantaRows: InvPlantaRow[]
    invFiscalRows: InvFiscalRow[]
  }
}

export interface LoadResult {
  success: boolean
  error?: string
  batchId?: number
  version?: number
  period?: Period
  rowCounts?: Record<string, number>
}

// =============================================================================
// Action 1: Validate and Preview
// =============================================================================

/**
 * Step 1: Validate Excel file and return preview data
 *
 * Flow:
 * - Validate file type and size
 * - Parse and validate all sheets (all-or-nothing)
 * - Detect period from filename
 * - Check if period already exists in database
 * - Return preview data with parsed rows (for stateless Server Actions)
 */
export async function validateAndPreview(formData: FormData): Promise<PreviewResult> {
  try {
    // Extract file from FormData
    const file = formData.get('file') as File | null

    if (!file) {
      return {
        success: false,
        errors: [{
          sheet: 'Upload',
          row: 0,
          column: 'file',
          message: 'No file provided'
        }]
      }
    }

    // Validate file type and size
    const typeValidation = validateFileType(file)
    if (!typeValidation.valid) {
      return {
        success: false,
        errors: [{
          sheet: 'Upload',
          row: 0,
          column: 'file',
          message: typeValidation.error || 'Invalid file'
        }]
      }
    }

    // Read file to ArrayBuffer
    const arrayBuffer = await file.arrayBuffer()

    // Parse and validate Excel file
    const parsedWorkbook = parseExcelFile(arrayBuffer)

    // Check for validation errors (all-or-nothing)
    if (hasValidationErrors(parsedWorkbook)) {
      const errors = collectAllErrors(parsedWorkbook)
      return {
        success: false,
        errors
      }
    }

    // Detect period: try filename first, fall back to Ventas data
    let period = detectPeriod(file.name)
    if (period.fromFilename === false && parsedWorkbook.ventas.data.length > 0) {
      const dataPeriod = detectPeriodFromData(parsedWorkbook.ventas.data)
      if (dataPeriod) {
        period = dataPeriod
      }
    }

    // Check if this period already exists in the database
    const supabase = await createClient()

    const { data: existingBatch, error: queryError } = (await supabase
      .from('upload_batches')
      .select('id, version, row_counts, status')
      .eq('batch_key', period.batchKey)
      .eq('status', 'completed')
      .order('version', { ascending: false })
      .limit(1)
      .maybeSingle()) as { data: any; error: any }

    if (queryError) {
      console.error('Error checking existing batch:', queryError)
      // Continue anyway - this is not a critical error
    }

    // Build row counts for new data
    const newRowCounts: Record<string, number> = {
      balanza: parsedWorkbook.balanza.rowCount,
      ventas: parsedWorkbook.ventas.rowCount,
      inv_planta: parsedWorkbook.invPlanta.rowCount,
      inv_fiscal: parsedWorkbook.invFiscal.rowCount
    }

    // Return preview result with parsed data (for stateless flow)
    if (existingBatch) {
      return {
        success: true,
        period,
        needsConfirmation: true,
        existingData: {
          version: existingBatch.version,
          rowCounts: (existingBatch.row_counts as any) || {}
        },
        newRowCounts,
        parsedData: {
          balanzaRows: parsedWorkbook.balanza.data,
          ventasRows: parsedWorkbook.ventas.data,
          invPlantaRows: parsedWorkbook.invPlanta.data,
          invFiscalRows: parsedWorkbook.invFiscal.data
        }
      }
    } else {
      return {
        success: true,
        period,
        needsConfirmation: false,
        newRowCounts,
        parsedData: {
          balanzaRows: parsedWorkbook.balanza.data,
          ventasRows: parsedWorkbook.ventas.data,
          invPlantaRows: parsedWorkbook.invPlanta.data,
          invFiscalRows: parsedWorkbook.invFiscal.data
        }
      }
    }
  } catch (error) {
    console.error('Error in validateAndPreview:', error)
    return {
      success: false,
      errors: [{
        sheet: 'Upload',
        row: 0,
        column: 'system',
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      }]
    }
  }
}

// =============================================================================
// Action 2: Confirm and Load
// =============================================================================

/**
 * Step 2: Load validated data into database
 *
 * Called after user confirms the period.
 * Data is already validated in Step 1, so we just need to call the RPC.
 */
export async function confirmAndLoad(data: {
  batchKey: string
  periodYear: number
  periodMonth: number
  fileName: string
  balanzaRows: BalanzaRow[]
  ventasRows: VentasRow[]
  invPlantaRows: InvPlantaRow[]
  invFiscalRows: InvFiscalRow[]
}): Promise<LoadResult> {
  try {
    const supabase = await createClient()

    // Call the load_batch_data RPC function
    const { data: result, error } = await supabase.rpc('load_batch_data', {
      p_batch_key: data.batchKey,
      p_period_year: data.periodYear,
      p_period_month: data.periodMonth,
      p_file_name: data.fileName,
      p_balanza_rows: data.balanzaRows,
      p_ventas_rows: data.ventasRows,
      p_inv_planta_rows: data.invPlantaRows,
      p_inv_fiscal_rows: data.invFiscalRows
    } as any)

    if (error) {
      console.error('RPC error in load_batch_data:', error)
      return {
        success: false,
        error: error.message || 'Failed to load data into database'
      }
    }

    // RPC returns JSONB with batch_id, version, period_id, row_counts
    const rpcResult = result as any

    return {
      success: true,
      batchId: rpcResult.batch_id,
      version: rpcResult.version,
      period: {
        year: data.periodYear,
        month: data.periodMonth,
        batchKey: data.batchKey,
        display: `${getMonthName(data.periodMonth)} ${data.periodYear}`
      },
      rowCounts: rpcResult.row_counts
    }
  } catch (error) {
    console.error('Error in confirmAndLoad:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }
  }
}

// =============================================================================
// Action 3: Check Existing Batch (for standalone period check)
// =============================================================================

/**
 * Check if a batch already exists for a given batch key
 *
 * Used for independent period checks if needed by UI
 */
export async function checkExistingBatch(batchKey: string): Promise<{
  exists: boolean
  version?: number
  rowCounts?: Record<string, number>
}> {
  try {
    const supabase = await createClient()

    const { data: batch, error } = (await supabase
      .from('upload_batches')
      .select('version, row_counts')
      .eq('batch_key', batchKey)
      .eq('status', 'completed')
      .order('version', { ascending: false })
      .limit(1)
      .maybeSingle()) as { data: any; error: any }

    if (error) {
      console.error('Error checking existing batch:', error)
      return { exists: false }
    }

    if (batch) {
      return {
        exists: true,
        version: batch.version,
        rowCounts: (batch.row_counts as any) || {}
      }
    }

    return { exists: false }
  } catch (error) {
    console.error('Error in checkExistingBatch:', error)
    return { exists: false }
  }
}

// =============================================================================
// Helpers
// =============================================================================

function getMonthName(month: number): string {
  const monthNames = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ]
  return monthNames[month - 1] || 'Unknown'
}
