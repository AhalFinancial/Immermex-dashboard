// Inventory Data Fetching
// Server-side data fetching with pagination for inventory page

import { createClient } from '@/lib/supabase/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { PlantInventoryRow, FiscalInventoryRow, InventoryPageData, InventoryKPIData } from './types'
import { kgsToTon, calculateStagnantTotal } from './calculations'

const PAGE_SIZE = 1000

/**
 * Fetches all plant inventory rows for a period using pagination.
 * CRITICAL: Supabase has a 1000-row default limit. Must paginate manually.
 * inventory_plant has 4,481 rows and exceeds the limit.
 */
async function fetchPlantInventoryPaginated(
  supabase: SupabaseClient,
  periodId: number
): Promise<PlantInventoryRow[]> {
  let allRows: PlantInventoryRow[] = []
  let offset = 0
  let hasMore = true

  while (hasMore) {
    const { data, error } = await supabase
      .from('inventory_plant')
      .select('codigo, producto, existencia, familia, ancho')
      .eq('period_id', periodId)
      .range(offset, offset + PAGE_SIZE - 1)
    if (error) throw error
    const rows = (data || []) as PlantInventoryRow[]
    allRows = allRows.concat(rows)
    hasMore = rows.length === PAGE_SIZE
    offset += PAGE_SIZE
  }

  return allRows
}

/**
 * Fetches all fiscal inventory rows for a period using pagination.
 * Smaller dataset (27 rows) but paginated for consistency.
 */
async function fetchFiscalInventoryPaginated(
  supabase: SupabaseClient,
  periodId: number
): Promise<FiscalInventoryRow[]> {
  let allRows: FiscalInventoryRow[] = []
  let offset = 0
  let hasMore = true

  while (hasMore) {
    const { data, error } = await supabase
      .from('inventory_fiscal')
      .select('imi, material, existencia, familia, ancho, proveedor')
      .eq('period_id', periodId)
      .range(offset, offset + PAGE_SIZE - 1)
    if (error) throw error
    const rows = (data || []) as FiscalInventoryRow[]
    allRows = allRows.concat(rows)
    hasMore = rows.length === PAGE_SIZE
    offset += PAGE_SIZE
  }

  return allRows
}

/**
 * Fetches all data needed for /inventory page
 *
 * @param periodId - Current period ID
 * @param priorYearPeriodId - Prior year same period ID (for YoY comparison)
 * @returns InventoryPageData with plant rows, fiscal rows, and KPIs
 */
export async function fetchInventoryPageData(
  periodId: number,
  priorYearPeriodId: number | null
): Promise<InventoryPageData> {
  const supabase = await createClient()

  // Fetch all inventory data in parallel
  const [plantRows, fiscalRows, priorYearPlantRows, priorYearFiscalRows] = await Promise.all([
    fetchPlantInventoryPaginated(supabase, periodId),
    fetchFiscalInventoryPaginated(supabase, periodId),
    priorYearPeriodId !== null
      ? fetchPlantInventoryPaginated(supabase, priorYearPeriodId)
      : Promise.resolve([]),
    priorYearPeriodId !== null
      ? fetchFiscalInventoryPaginated(supabase, priorYearPeriodId)
      : Promise.resolve([]),
  ])

  // Compute current period KPIs
  const plantTON = plantRows.reduce((sum, row) => sum + kgsToTon(row.existencia), 0)
  const fiscalTON = fiscalRows.reduce((sum, row) => sum + kgsToTon(row.existencia), 0)
  const totalTON = plantTON + fiscalTON
  const stagnantTON = calculateStagnantTotal([...plantRows, ...fiscalRows])

  // Compute prior year KPIs (if available)
  const priorYear = priorYearPeriodId !== null && (priorYearPlantRows.length > 0 || priorYearFiscalRows.length > 0)
    ? {
        plantTON: priorYearPlantRows.reduce((sum, row) => sum + kgsToTon(row.existencia), 0),
        fiscalTON: priorYearFiscalRows.reduce((sum, row) => sum + kgsToTon(row.existencia), 0),
        totalTON: priorYearPlantRows.reduce((sum, row) => sum + kgsToTon(row.existencia), 0)
          + priorYearFiscalRows.reduce((sum, row) => sum + kgsToTon(row.existencia), 0),
        stagnantTON: calculateStagnantTotal([...priorYearPlantRows, ...priorYearFiscalRows]),
      }
    : null

  const kpis: InventoryKPIData = {
    plantTON,
    fiscalTON,
    totalTON,
    stagnantTON,
    priorYear,
  }

  return {
    plantRows,
    fiscalRows,
    kpis,
  }
}

// Re-export fetchAvailablePeriods for period selector
export { fetchAvailablePeriods } from '@/lib/kpi/data-fetching'
