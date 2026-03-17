// KPI Data Fetching Utilities
// Supabase data fetching for trial balance, sales, inventory, budget, and prior year data

import { createClient } from '../supabase/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { TrialBalanceRow, SalesAggregates } from './calculations'

/**
 * Fetches all rows from a query using pagination to bypass PostgREST row limits.
 * Accumulates a single numeric column via SUM to avoid storing thousands of rows in memory.
 */
async function fetchSumPaginated(
  supabase: SupabaseClient,
  table: string,
  column: string,
  filter: Record<string, number>
): Promise<number> {
  const PAGE_SIZE = 1000
  let total = 0
  let offset = 0
  let hasMore = true

  while (hasMore) {
    let query = supabase.from(table).select(column).range(offset, offset + PAGE_SIZE - 1)
    for (const [key, value] of Object.entries(filter)) {
      query = query.eq(key, value)
    }
    const { data, error } = await query
    if (error) throw error
    const rows = (data || []) as unknown as Array<Record<string, number>>
    total += rows.reduce((sum, row) => sum + (row[column] || 0), 0)
    hasMore = rows.length === PAGE_SIZE
    offset += PAGE_SIZE
  }

  return total
}

/**
 * Fetches all trial balance rows for a period using pagination.
 * Returns the full array of {cuenta_codigo, saldo_final} rows.
 */
async function fetchTrialBalancePaginated(
  supabase: SupabaseClient,
  periodId: number
): Promise<TrialBalanceRow[]> {
  const PAGE_SIZE = 1000
  let allRows: TrialBalanceRow[] = []
  let offset = 0
  let hasMore = true

  while (hasMore) {
    const { data, error } = await supabase
      .from('gl_trial_balance')
      .select('cuenta_codigo, saldo_final')
      .eq('period_id', periodId)
      .range(offset, offset + PAGE_SIZE - 1)
    if (error) throw error
    const rows = (data || []) as TrialBalanceRow[]
    allRows = allRows.concat(rows)
    hasMore = rows.length === PAGE_SIZE
    offset += PAGE_SIZE
  }

  return allRows
}

export interface DashboardData {
  trialBalance: TrialBalanceRow[]
  priorMonthTrialBalance: TrialBalanceRow[] | null // For computing single-month P&L from cumulative TB
  salesAggregates: SalesAggregates
  inventoryPlant: number
  inventoryFiscal: number
  budgetMap: Record<string, number> | null
  priorYearData: {
    trialBalance: TrialBalanceRow[]
    priorMonthTrialBalance: TrialBalanceRow[] | null
    salesAggregates: SalesAggregates
    inventoryPlant: number
    inventoryFiscal: number
  } | null
}

export interface PeriodInfo {
  period_id: number
  period_name: string
  year: number
  month: number
}

/**
 * Fetches all data needed for dashboard KPI calculation
 */
export async function fetchDashboardData(params: {
  periodId: number
  year: number
  month: number
  scenario: string
  priorYearPeriodId: number | null
}): Promise<DashboardData> {
  const { periodId, year, month, scenario, priorYearPeriodId } = params
  const supabase = await createClient()

  // For monthly view: fetch prior month's TB to compute single-month P&L deltas
  // (TB is always cumulative YTD, so Feb TB - Jan TB = Feb-only P&L)
  const [priorMonthPeriodId, priorYearPriorMonthPeriodId] = await Promise.all([
    month > 1 ? fetchPriorMonthPeriodId(supabase, year, month) : Promise.resolve(null),
    month > 1 && priorYearPeriodId !== null
      ? fetchPriorMonthPeriodId(supabase, year - 1, month)
      : Promise.resolve(null),
  ])

  // Fetch all current period data in parallel
  // Trial balance and inventory use paginated fetch (exceed 1000-row PostgREST limit)
  // Sales use ano/mes columns (Ventas sheet has multi-year history, all sharing one period_id)
  const [
    trialBalance,
    priorMonthTrialBalance,
    salesResult,
    inventoryPlant,
    inventoryFiscal,
    budgetResult,
    priorTrialBalance,
    priorYearPriorMonthTB,
    priorSalesResult,
    priorInventoryPlant,
    priorInventoryFiscal,
  ] = await Promise.all([
    // Current period trial balance (paginated)
    fetchTrialBalancePaginated(supabase, periodId),

    // Prior month trial balance (for monthly P&L delta)
    priorMonthPeriodId !== null
      ? fetchTrialBalancePaginated(supabase, priorMonthPeriodId)
      : Promise.resolve(null),

    // Current period sales - filter by actual ano/mes columns
    supabase
      .from('sales_transactions')
      .select('kgs, mxn')
      .eq('ano', year)
      .eq('mes', month),

    // Current period inventory (paginated)
    fetchSumPaginated(supabase, 'inventory_plant', 'existencia', { period_id: periodId }),
    fetchSumPaginated(supabase, 'inventory_fiscal', 'existencia', { period_id: periodId }),

    // Budget metrics for selected scenario
    supabase
      .from('budget_metrics')
      .select('metric_name, metric_value')
      .eq('period_id', periodId)
      .eq('scenario', scenario),

    // Prior year trial balance (paginated)
    priorYearPeriodId !== null
      ? fetchTrialBalancePaginated(supabase, priorYearPeriodId)
      : Promise.resolve(null),

    // Prior year's prior month TB (for monthly P&L delta in YoY comparison)
    priorYearPriorMonthPeriodId !== null
      ? fetchTrialBalancePaginated(supabase, priorYearPriorMonthPeriodId)
      : Promise.resolve(null),

    // Prior year sales - filter by ano/mes
    priorYearPeriodId !== null
      ? supabase
          .from('sales_transactions')
          .select('kgs, mxn')
          .eq('ano', year - 1)
          .eq('mes', month)
      : Promise.resolve({ data: null, error: null }),

    // Prior year inventory (paginated)
    priorYearPeriodId !== null
      ? fetchSumPaginated(supabase, 'inventory_plant', 'existencia', { period_id: priorYearPeriodId })
      : Promise.resolve(0),
    priorYearPeriodId !== null
      ? fetchSumPaginated(supabase, 'inventory_fiscal', 'existencia', { period_id: priorYearPeriodId })
      : Promise.resolve(0),
  ])

  // Check for errors in critical queries
  if (salesResult.error) throw salesResult.error

  const salesData = (salesResult.data || []) as Array<{ kgs: number; mxn: number }>
  const salesAggregates: SalesAggregates = {
    total_kgs: salesData.reduce((sum, row) => sum + (row.kgs || 0), 0),
    total_mxn: salesData.reduce((sum, row) => sum + (row.mxn || 0), 0),
  }

  // Process budget data into map
  const budgetData = budgetResult.data as Array<{ metric_name: string; metric_value: number }> | null
  const budgetMap: Record<string, number> | null = budgetData
    ? budgetData.reduce(
        (map, row) => {
          map[row.metric_name] = row.metric_value
          return map
        },
        {} as Record<string, number>
      )
    : null

  // Process prior year data (if available)
  const priorYearData =
    priorTrialBalance && priorSalesResult.data
      ? {
          trialBalance: priorTrialBalance,
          priorMonthTrialBalance: priorYearPriorMonthTB,
          salesAggregates: {
            total_kgs: ((priorSalesResult.data || []) as Array<{ kgs: number; mxn: number }>).reduce(
              (sum, row) => sum + (row.kgs || 0),
              0
            ),
            total_mxn: ((priorSalesResult.data || []) as Array<{ kgs: number; mxn: number }>).reduce(
              (sum, row) => sum + (row.mxn || 0),
              0
            ),
          },
          inventoryPlant: priorInventoryPlant,
          inventoryFiscal: priorInventoryFiscal,
        }
      : null

  return {
    trialBalance,
    priorMonthTrialBalance,
    salesAggregates,
    inventoryPlant,
    inventoryFiscal,
    budgetMap,
    priorYearData,
  }
}

/**
 * Fetches available periods that have completed uploads
 * Returns periods ordered by year DESC, month DESC
 */
export async function fetchAvailablePeriods(): Promise<PeriodInfo[]> {
  const supabase = await createClient()

  // Get periods with completed uploads
  const { data: batchData, error: batchError } = await supabase
    .from('upload_batches')
    .select('batch_key')
    .eq('status', 'completed')

  if (batchError) throw batchError

  // Extract unique year-month pairs from batch_keys (format: YYYY-MM)
  const batches = (batchData || []) as Array<{ batch_key: string }>
  const periodKeys = new Set(
    batches
      .map((batch) => batch.batch_key.split('_')[0]) // strip _v2 suffix
      .filter((key) => /^\d{4}-\d{1,2}$/.test(key))  // only YYYY-MM format
  )

  // Build OR filter for year/month pairs to match dim_period (BIGSERIAL period_id)
  const yearMonthFilters = Array.from(periodKeys).map((key) => {
    const [year, month] = key.split('-')
    return `and(year.eq.${parseInt(year)},month.eq.${parseInt(month)})`
  })

  if (yearMonthFilters.length === 0) return []

  // Fetch period details by year/month (not by period_id)
  const { data: periodData, error: periodError } = await supabase
    .from('dim_period')
    .select('period_id, period_name, year, month')
    .or(yearMonthFilters.join(','))
    .order('year', { ascending: false })
    .order('month', { ascending: false })

  if (periodError) throw periodError

  return periodData || []
}

/**
 * Looks up the period_id for the prior year (same month, year - 1)
 * Returns null if not found
 */
export async function fetchPriorYearPeriodId(
  year: number,
  month: number
): Promise<number | null> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('dim_period')
    .select('period_id')
    .eq('year', year - 1)
    .eq('month', month)
    .single()

  if (error || !data) return null

  return (data as { period_id: number }).period_id
}

/**
 * Looks up the period_id for the prior month (month - 1, or Dec of prior year)
 * Returns null if month=1 and no Dec of prior year exists, or if not found
 */
async function fetchPriorMonthPeriodId(
  supabase: SupabaseClient,
  year: number,
  month: number
): Promise<number | null> {
  const priorYear = month === 1 ? year - 1 : year
  const priorMonth = month === 1 ? 12 : month - 1

  const { data, error } = await supabase
    .from('dim_period')
    .select('period_id')
    .eq('year', priorYear)
    .eq('month', priorMonth)
    .single()

  if (error || !data) return null
  return (data as { period_id: number }).period_id
}

/**
 * Fetches period_ids for Jan through given month in a given year
 */
export async function fetchPeriodIdsForYTD(
  year: number,
  month: number
): Promise<number[]> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('dim_period')
    .select('period_id')
    .eq('year', year)
    .gte('month', 1)
    .lte('month', month)

  if (error || !data) return []

  return (data as Array<{ period_id: number }>).map((r) => r.period_id)
}

/**
 * Fetches YTD dashboard data — sums flow data (sales, budget) from Jan through selected month
 * Trial balance uses latest month's snapshot (balance sheet is cumulative)
 * Inventory uses latest month's snapshot
 */
export async function fetchDashboardDataYTD(params: {
  periodId: number
  year: number
  month: number
  scenario: string
  priorYearPeriodId: number | null
}): Promise<DashboardData> {
  const { periodId, year, month, scenario, priorYearPeriodId } = params
  const supabase = await createClient()

  // Get all period_ids for Jan..month in current and prior year
  const [ytdPeriodIds, priorYtdPeriodIds] = await Promise.all([
    fetchPeriodIdsForYTD(year, month),
    priorYearPeriodId !== null ? fetchPeriodIdsForYTD(year - 1, month) : Promise.resolve([]),
  ])

  const [
    trialBalance,
    salesResult,
    inventoryPlant,
    inventoryFiscal,
    budgetResult,
    priorTrialBalance,
    priorSalesResult,
    priorInventoryPlant,
    priorInventoryFiscal,
  ] = await Promise.all([
    // Trial balance: latest month snapshot (paginated)
    fetchTrialBalancePaginated(supabase, periodId),

    // Sales YTD: sum all months Jan..month using ano/mes columns
    supabase
      .from('sales_transactions')
      .select('kgs, mxn')
      .eq('ano', year)
      .gte('mes', 1)
      .lte('mes', month),

    // Inventory: latest month snapshot (paginated)
    fetchSumPaginated(supabase, 'inventory_plant', 'existencia', { period_id: periodId }),
    fetchSumPaginated(supabase, 'inventory_fiscal', 'existencia', { period_id: periodId }),

    // Budget YTD: sum all months for scenario
    supabase
      .from('budget_metrics')
      .select('metric_name, metric_value')
      .in('period_id', ytdPeriodIds)
      .eq('scenario', scenario),

    // Prior year trial balance (paginated)
    priorYearPeriodId !== null
      ? fetchTrialBalancePaginated(supabase, priorYearPeriodId)
      : Promise.resolve(null),

    // Prior year sales YTD using ano/mes columns
    priorYearPeriodId !== null
      ? supabase
          .from('sales_transactions')
          .select('kgs, mxn')
          .eq('ano', year - 1)
          .gte('mes', 1)
          .lte('mes', month)
      : Promise.resolve({ data: null, error: null }),

    // Prior year inventory (paginated)
    priorYearPeriodId !== null
      ? fetchSumPaginated(supabase, 'inventory_plant', 'existencia', { period_id: priorYearPeriodId })
      : Promise.resolve(0),
    priorYearPeriodId !== null
      ? fetchSumPaginated(supabase, 'inventory_fiscal', 'existencia', { period_id: priorYearPeriodId })
      : Promise.resolve(0),
  ])

  if (salesResult.error) throw salesResult.error

  const salesData = (salesResult.data || []) as Array<{ kgs: number; mxn: number }>
  const salesAggregates: SalesAggregates = {
    total_kgs: salesData.reduce((sum, row) => sum + (row.kgs || 0), 0),
    total_mxn: salesData.reduce((sum, row) => sum + (row.mxn || 0), 0),
  }

  // Budget YTD: sum metric_values per metric_name across all months
  const budgetData = budgetResult.data as Array<{ metric_name: string; metric_value: number }> | null
  const budgetMap: Record<string, number> | null = budgetData
    ? budgetData.reduce(
        (map, row) => {
          map[row.metric_name] = (map[row.metric_name] || 0) + row.metric_value
          return map
        },
        {} as Record<string, number>
      )
    : null

  const priorYearData =
    priorTrialBalance && priorSalesResult.data
      ? {
          trialBalance: priorTrialBalance,
          priorMonthTrialBalance: null as TrialBalanceRow[] | null, // YTD: no monthly delta for prior year
          salesAggregates: {
            total_kgs: ((priorSalesResult.data || []) as Array<{ kgs: number; mxn: number }>).reduce(
              (sum, row) => sum + (row.kgs || 0),
              0
            ),
            total_mxn: ((priorSalesResult.data || []) as Array<{ kgs: number; mxn: number }>).reduce(
              (sum, row) => sum + (row.mxn || 0),
              0
            ),
          },
          inventoryPlant: priorInventoryPlant,
          inventoryFiscal: priorInventoryFiscal,
        }
      : null

  return {
    trialBalance,
    priorMonthTrialBalance: null, // YTD mode: TB is already cumulative, no delta needed
    salesAggregates,
    inventoryPlant,
    inventoryFiscal,
    budgetMap,
    priorYearData,
  }
}
