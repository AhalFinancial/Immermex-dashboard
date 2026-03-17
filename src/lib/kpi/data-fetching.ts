// KPI Data Fetching Utilities
// Supabase data fetching for trial balance, sales, inventory, budget, and prior year data

import { createClient } from '../supabase/server'
import type { TrialBalanceRow, SalesAggregates } from './calculations'

export interface DashboardData {
  trialBalance: TrialBalanceRow[]
  salesAggregates: SalesAggregates
  inventoryTotal: number
  budgetMap: Record<string, number> | null
  priorYearData: {
    trialBalance: TrialBalanceRow[]
    salesAggregates: SalesAggregates
    inventoryTotal: number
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
  scenario: string
  priorYearPeriodId: number | null
}): Promise<DashboardData> {
  const { periodId, scenario, priorYearPeriodId } = params
  const supabase = await createClient()

  // Fetch all current period data in parallel
  const [
    trialBalanceResult,
    salesResult,
    inventoryPlantResult,
    inventoryFiscalResult,
    budgetResult,
    priorTrialBalanceResult,
    priorSalesResult,
    priorInventoryPlantResult,
    priorInventoryFiscalResult,
  ] = await Promise.all([
    // Current period trial balance
    supabase
      .from('gl_trial_balance')
      .select('cuenta_codigo, saldo_final')
      .eq('period_id', periodId),

    // Current period sales - sum kgs and mxn
    supabase
      .from('sales_transactions')
      .select('kgs, mxn')
      .eq('period_id', periodId),

    // Current period inventory plant
    supabase
      .from('inventory_plant')
      .select('existencia')
      .eq('period_id', periodId),

    // Current period inventory fiscal
    supabase
      .from('inventory_fiscal')
      .select('existencia')
      .eq('period_id', periodId),

    // Budget metrics for selected scenario
    supabase
      .from('budget_metrics')
      .select('metric_name, metric_value')
      .eq('period_id', periodId)
      .eq('scenario', scenario),

    // Prior year trial balance (if available)
    priorYearPeriodId !== null
      ? supabase
          .from('gl_trial_balance')
          .select('cuenta_codigo, saldo_final')
          .eq('period_id', priorYearPeriodId)
      : Promise.resolve({ data: null, error: null }),

    // Prior year sales (if available)
    priorYearPeriodId !== null
      ? supabase
          .from('sales_transactions')
          .select('kgs, mxn')
          .eq('period_id', priorYearPeriodId)
      : Promise.resolve({ data: null, error: null }),

    // Prior year inventory plant (if available)
    priorYearPeriodId !== null
      ? supabase
          .from('inventory_plant')
          .select('existencia')
          .eq('period_id', priorYearPeriodId)
      : Promise.resolve({ data: null, error: null }),

    // Prior year inventory fiscal (if available)
    priorYearPeriodId !== null
      ? supabase
          .from('inventory_fiscal')
          .select('existencia')
          .eq('period_id', priorYearPeriodId)
      : Promise.resolve({ data: null, error: null }),
  ])

  // Check for errors in critical queries
  if (trialBalanceResult.error) throw trialBalanceResult.error
  if (salesResult.error) throw salesResult.error
  if (inventoryPlantResult.error) throw inventoryPlantResult.error
  if (inventoryFiscalResult.error) throw inventoryFiscalResult.error

  // Process current period data
  const trialBalance: TrialBalanceRow[] = (trialBalanceResult.data || []) as TrialBalanceRow[]

  const salesData = (salesResult.data || []) as Array<{ kgs: number; mxn: number }>
  const salesAggregates: SalesAggregates = {
    total_kgs: salesData.reduce((sum, row) => sum + (row.kgs || 0), 0),
    total_mxn: salesData.reduce((sum, row) => sum + (row.mxn || 0), 0),
  }

  const inventoryPlantData = (inventoryPlantResult.data || []) as Array<{ existencia: number }>
  const inventoryFiscalData = (inventoryFiscalResult.data || []) as Array<{ existencia: number }>
  const inventoryTotal =
    inventoryPlantData.reduce((sum, row) => sum + (row.existencia || 0), 0) +
    inventoryFiscalData.reduce((sum, row) => sum + (row.existencia || 0), 0)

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
    priorYearPeriodId !== null &&
    priorTrialBalanceResult.data &&
    priorSalesResult.data
      ? {
          trialBalance: (priorTrialBalanceResult.data || []) as TrialBalanceRow[],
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
          inventoryTotal:
            ((priorInventoryPlantResult.data || []) as Array<{ existencia: number }>).reduce(
              (sum, row) => sum + (row.existencia || 0),
              0
            ) +
            ((priorInventoryFiscalResult.data || []) as Array<{ existencia: number }>).reduce(
              (sum, row) => sum + (row.existencia || 0),
              0
            ),
        }
      : null

  return {
    trialBalance,
    salesAggregates,
    inventoryTotal,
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

  // Extract unique period_ids from batch_keys (format: YYYY-MM)
  const batches = (batchData || []) as Array<{ batch_key: string }>
  const periodKeys = new Set(
    batches.map((batch) => {
      // batch_key format: YYYY-MM
      return batch.batch_key.split('_')[0] // Get the period part before any version suffix
    })
  )

  // Fetch period details for these periods
  const { data: periodData, error: periodError } = await supabase
    .from('dim_period')
    .select('period_id, period_name, year, month')
    .in(
      'period_id',
      Array.from(periodKeys).map((key) => {
        const [year, month] = key.split('-')
        return parseInt(year) * 100 + parseInt(month) // Convert to period_id format
      })
    )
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
