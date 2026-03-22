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
 * @param year - Current year
 * @param month - Current month
 * @returns InventoryPageData with plant rows, fiscal rows, KPIs, and 6-month history
 */
export async function fetchInventoryPageData(
  periodId: number,
  priorYearPeriodId: number | null,
  year?: number,
  month?: number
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

  // Fetch last 6 months of inventory data for historical chart
  let historicalData: Array<{ year: number; month: number; monthLabel: string; plantTon: number; fiscalTon: number }> = []

  if (year && month) {
    // Get last 6 periods
    const periods: Array<{ year: number; month: number }> = []
    for (let i = 5; i >= 0; i--) {
      const targetDate = new Date(year, month - 1 - i, 1)
      periods.push({
        year: targetDate.getFullYear(),
        month: targetDate.getMonth() + 1,
      })
    }

    // Fetch period_ids for these periods
    const { data: periodData, error: periodError } = await supabase
      .from('dim_period')
      .select('period_id, year, month')
      .in('year', Array.from(new Set(periods.map(p => p.year))))

    if (periodError) throw periodError

    const periodMap = new Map(
      (periodData || []).map((p: any) => [`${p.year}-${p.month}`, p.period_id])
    )

    // Fetch inventory for each period
    for (const { year: y, month: m } of periods) {
      const pid = periodMap.get(`${y}-${m}`)
      if (!pid) continue

      const [plant, fiscal] = await Promise.all([
        fetchPlantInventoryPaginated(supabase, pid),
        fetchFiscalInventoryPaginated(supabase, pid),
      ])

      const plantTon = plant.reduce((sum, row) => sum + kgsToTon(row.existencia), 0)
      const fiscalTon = fiscal.reduce((sum, row) => sum + kgsToTon(row.existencia), 0)

      historicalData.push({
        year: y,
        month: m,
        monthLabel: new Intl.DateTimeFormat('es-MX', { month: 'short' }).format(new Date(y, m - 1)),
        plantTon,
        fiscalTon,
      })
    }
  }

  return {
    plantRows,
    fiscalRows,
    kpis,
    historicalData,
  }
}

// Re-export fetchAvailablePeriods for period selector
export { fetchAvailablePeriods } from '@/lib/kpi/data-fetching'
