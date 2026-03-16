'use server'

// Server Actions for Excel file upload processing
// Implements 2-step upload flow: validate & preview → confirm & load

import { createClient } from '@/lib/supabase/server'
import { parseExcelFile, validateFileType, hasValidationErrors, collectAllErrors } from '@/lib/excel/parser'
import { detectPeriod, detectPeriodFromData } from '@/lib/excel/period-detector'
import { extractDimensions } from '@/lib/excel/dimension-extractor'
import { findDuplicateCustomers } from '@/lib/mapping/fuzzy-matcher'
import type {
  Period,
  SheetValidationError,
  BalanzaRow,
  VentasRow,
  InvPlantaRow,
  InvFiscalRow
} from '@/lib/types/excel'
import type { FuzzyMatchResult } from '@/lib/types/mapping'
import { deriveFamilyFromProductCode } from '@/lib/mapping/family-deriver'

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
  dimensionSummary?: {
    totalAccounts: number
    flaggedCount: number
    blockedCount: number
    newCustomers: number
    newProducts: number
    newFamilies: number
  }
  fuzzyMatches?: Array<{
    newName: string
    existingId: number
    existingName: string
    similarity: number
  }>
}

export interface LoadResult {
  success: boolean
  error?: string
  batchId?: number
  version?: number
  period?: Period
  rowCounts?: Record<string, number>
  mappingSummary?: {
    accountsClassified: number
    flaggedCount: number
    customersUpserted: number
    productsUpserted: number
    familiesUpserted: number
  }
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

    // Extract dimensions from parsed data
    const dimensionResult = extractDimensions({
      balanzaRows: parsedWorkbook.balanza.data,
      ventasRows: parsedWorkbook.ventas.data,
      invPlantaRows: parsedWorkbook.invPlanta.data,
      invFiscalRows: parsedWorkbook.invFiscal.data
    })

    // BLOCKING CHECK: If any accounts have zero pattern match (non-digit first character), block upload
    if (dimensionResult.blockedAccounts.length > 0) {
      const blockedCodes = dimensionResult.blockedAccounts
        .map(acc => acc.cuentaCodigo)
        .join(', ')

      return {
        success: false,
        errors: [{
          sheet: 'Balanza',
          row: 0,
          column: 'cuenta_codigo',
          message: `Upload blocked: ${dimensionResult.blockedAccounts.length} accounts have completely unrecognizable format (non-numeric codes): ${blockedCodes}. Please check account numbers.`
        }]
      }
    }

    // Count flagged accounts (LOW/MEDIUM confidence or 'Otro' type that are NOT blocked)
    const flaggedAccounts = dimensionResult.accounts.filter(
      acc => acc.needsReview === true && acc.isBlocked === false
    )

    // Build dimension summary
    const dimensionSummary = {
      totalAccounts: dimensionResult.accounts.length,
      flaggedCount: flaggedAccounts.length,
      blockedCount: dimensionResult.blockedAccounts.length,
      newCustomers: dimensionResult.customers.length,
      newProducts: dimensionResult.products.length,
      newFamilies: dimensionResult.families.length
    }

    // Fetch existing customers for fuzzy matching
    const { data: existingCustomers, error: customerError } = (await supabase
      .from('dim_customer')
      .select('customer_id, nombre_cliente')) as {
        data: Array<{ customer_id: number; nombre_cliente: string }> | null
        error: any
      }

    if (customerError) {
      console.error('Error fetching existing customers:', customerError)
      // Continue without fuzzy matching - not critical
    }

    // Perform fuzzy matching for new customers
    const fuzzyMatches: Array<{
      newName: string
      existingId: number
      existingName: string
      similarity: number
    }> = []

    if (existingCustomers && existingCustomers.length > 0) {
      for (const newCustomer of dimensionResult.customers) {
        const matchResult = findDuplicateCustomers(
          newCustomer,
          existingCustomers.map(c => ({ id: c.customer_id, name: c.nombre_cliente }))
        )

        // If needs confirmation (85-95% similarity), add to fuzzy matches
        if (matchResult.needsConfirmation && matchResult.candidates.length > 0) {
          const bestMatch = matchResult.candidates[0]
          fuzzyMatches.push({
            newName: newCustomer,
            existingId: bestMatch.id,
            existingName: bestMatch.name,
            similarity: bestMatch.similarity
          })
        }
      }
    }

    // Return preview result with parsed data and dimension summary (for stateless flow)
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
        },
        dimensionSummary,
        fuzzyMatches: fuzzyMatches.length > 0 ? fuzzyMatches : undefined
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
        },
        dimensionSummary,
        fuzzyMatches: fuzzyMatches.length > 0 ? fuzzyMatches : undefined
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
  confirmedCustomerMerges?: Array<{ newName: string; existingId: number }>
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

    // Extract dimensions for classification and upserts
    const dimensionResult = extractDimensions({
      balanzaRows: data.balanzaRows,
      ventasRows: data.ventasRows,
      invPlantaRows: data.invPlantaRows,
      invFiscalRows: data.invFiscalRows
    })

    // Call classify_and_upsert_accounts RPC
    const { data: accountsResult, error: accountsError } = (await (supabase.rpc as any)(
      'classify_and_upsert_accounts',
      {
        p_balanza_rows: data.balanzaRows
      }
    )) as { data: any; error: any }

    if (accountsError) {
      console.error('RPC error in classify_and_upsert_accounts:', accountsError)
      // Continue - not critical for upload success, but log the error
    }

    const accountsSummary = accountsResult as any

    // Handle customer merges if confirmed by user
    let customersToUpsert = dimensionResult.customers

    if (data.confirmedCustomerMerges && data.confirmedCustomerMerges.length > 0) {
      // Build merge map: newName -> existingId
      const mergeMap = new Map(
        data.confirmedCustomerMerges.map(m => [m.newName, m.existingId])
      )

      // Filter out customers that user chose to merge (they already exist)
      customersToUpsert = dimensionResult.customers.filter(
        name => !mergeMap.has(name)
      )
    }

    // Call upsert_dimension_entities RPC
    // Wrap string arrays into JSONB objects matching RPC expectations
    const { data: entitiesResult, error: entitiesError } = (await (supabase.rpc as any)(
      'upsert_dimension_entities',
      {
        p_customers: customersToUpsert.map(name => ({ nombre_cliente: name })),
        p_products: dimensionResult.products.map(p => {
          const family = deriveFamilyFromProductCode(p.codigo)
          return {
            codigo: p.codigo,
            nombre_producto: p.nombre || null,
            micrage: p.micrage || null,
            medida: p.medida || null,
            familia_codigo: family.familyCode || null
          }
        }),
        p_families: dimensionResult.families.map(code => ({ familia_codigo: code }))
      }
    )) as { data: any; error: any }

    if (entitiesError) {
      console.error('RPC error in upsert_dimension_entities:', entitiesError)
      // Continue - not critical for upload success, but log the error
    }

    const entitiesSummary = entitiesResult as any

    // Build mapping summary
    const mappingSummary = {
      accountsClassified: accountsSummary?.total_accounts || 0,
      flaggedCount: accountsSummary?.flagged_count || 0,
      customersUpserted: entitiesSummary?.customers_upserted || 0,
      productsUpserted: entitiesSummary?.products_upserted || 0,
      familiesUpserted: entitiesSummary?.families_upserted || 0
    }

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
      rowCounts: rpcResult.row_counts,
      mappingSummary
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
