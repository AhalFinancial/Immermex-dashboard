// Cash Flow Page Data Fetching
// Server-side data fetching with pagination for cash flow analysis

import { createClient } from '@/lib/supabase/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { TrialBalanceRow } from '@/lib/kpi/calculations'
import type { CashFlowPageData, CashFlowMonthlyMetric, LiquiditySeriesPoint } from './types'
import { computeMonthlyCashFlow, computeLiquidityMetrics, computeBreakEven } from './calculations'
import { computeMonthlyPLSeries } from '@/lib/sales/calculations'
import { getSpanishMonthName } from '@/lib/charts/formatters'

const PAGE_SIZE = 1000

/**
 * Fetches all trial balance rows for a period using pagination.
 * CRITICAL: Supabase has a 1000-row default limit. Must paginate manually.
 */
async function fetchTrialBalancePaginated(
  supabase: SupabaseClient,
  periodId: number
): Promise<TrialBalanceRow[]> {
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

/**
 * Fetches period_ids for Jan through given month in a given year.
 */
async function fetchPeriodIdsForYear(
  supabase: SupabaseClient,
  year: number
): Promise<Array<{ month: number; period_id: number }>> {
  const { data, error } = await supabase
    .from('dim_period')
    .select('period_id, month')
    .eq('year', year)
    .gte('month', 1)
    .lte('month', 12)
    .order('month', { ascending: true })

  if (error) throw error
  return (data || []) as Array<{ month: number; period_id: number }>
}

/**
 * Fetches all data needed for /cashflow page
 */
export async function fetchCashFlowPageData(params: {
  year: number
  month: number
}): Promise<CashFlowPageData> {
  const { year, month } = params
  const supabase = await createClient()

  // Fetch period_ids for current year and prior year (all 12 months)
  const [currentPeriods, priorPeriods] = await Promise.all([
    fetchPeriodIdsForYear(supabase, year),
    fetchPeriodIdsForYear(supabase, year - 1),
  ])

  // Filter to months 1..month (YTD)
  const currentYTDPeriods = currentPeriods.filter((p) => p.month <= month)
  const priorYTDPeriods = priorPeriods.filter((p) => p.month <= month)

  // Fetch trial balances for all YTD months in parallel
  const currentTBs = await Promise.all(
    currentYTDPeriods.map(async (p) => ({
      month: p.month,
      tb: await fetchTrialBalancePaginated(supabase, p.period_id),
    }))
  )

  const priorTBs = await Promise.all(
    priorYTDPeriods.map(async (p) => ({
      month: p.month,
      tb: await fetchTrialBalancePaginated(supabase, p.period_id),
    }))
  )

  // Fetch sales aggregates for selected month (for break-even TON calculation)
  const { data: salesData, error: salesError } = await supabase
    .from('sales_transactions')
    .select('kgs, mxn')
    .eq('ano', year)
    .eq('mes', month)

  if (salesError) throw salesError
  const salesRows = (salesData || []) as Array<{ kgs: number; mxn: number }>
  const salesKGS = salesRows.reduce((sum, row) => sum + (row.kgs || 0), 0)
  const salesMXN = salesRows.reduce((sum, row) => sum + (row.mxn || 0), 0)
  const salesTON = salesKGS / 1000

  // Compute cash flow series
  const currentCashFlows = currentTBs.length > 0 ? computeMonthlyCashFlow(currentTBs) : []
  const priorCashFlows = priorTBs.length > 0 ? computeMonthlyCashFlow(priorTBs) : []

  // Compute liquidity series (for each month's TB)
  const liquiditySeries: LiquiditySeriesPoint[] = currentTBs.map((tb) => {
    const metrics = computeLiquidityMetrics(tb.tb)
    return {
      month: tb.month,
      razonCirculante: metrics.razonCirculante,
      pruebaAcida: metrics.pruebaAcida,
      capitalDeTrabajo: metrics.capitalDeTrabajo,
    }
  })

  // Get current month data
  const currentMonthCashFlow = currentCashFlows.find((cf) => cf.month === month) || null
  const currentMonthTB = currentTBs.find((tb) => tb.month === month)
  const currentLiquidity = currentMonthTB
    ? computeLiquidityMetrics(currentMonthTB.tb)
    : {
        razonCirculante: 0,
        pruebaAcida: 0,
        capitalDeTrabajo: 0,
        capitalDeTrabajoRatio: 0,
      }

  // Compute break-even for selected month
  const plSeries = currentTBs.length > 0 ? computeMonthlyPLSeries(currentTBs) : []
  const currentMonthPL = plSeries.find((pl) => pl.month === month)
  const breakEven = currentMonthPL
    ? computeBreakEven(
        {
          revenue: currentMonthPL.revenue,
          cogs: currentMonthPL.cogs,
          opex: currentMonthPL.opex,
        },
        salesTON
      )
    : {
        breakEvenMXN: 0,
        breakEvenTON: 0,
        actualRevenue: 0,
        actualVolumeTON: 0,
        contributionMarginRatio: 0,
        fixedCosts: 0,
        variableCosts: 0,
        isAboveBreakEven: false,
      }

  // Build monthly cash flow metrics (for time series chart)
  const monthlyCashFlow: CashFlowMonthlyMetric[] = Array.from({ length: 12 }, (_, i) => {
    const m = i + 1
    const cf = currentCashFlows.find((c) => c.month === m)
    return {
      month: m,
      month_name: getSpanishMonthName(m),
      actual: m <= month && cf ? cf.netCashFlow : null,
      prior_year: null, // Will be filled next
    }
  })

  const priorYearMonthlyCashFlow: CashFlowMonthlyMetric[] = Array.from({ length: 12 }, (_, i) => {
    const m = i + 1
    const cf = priorCashFlows.find((c) => c.month === m)
    return {
      month: m,
      month_name: getSpanishMonthName(m),
      actual: null,
      prior_year: m <= month && cf ? cf.netCashFlow : null,
    }
  })

  // Merge prior year data into monthlyCashFlow
  monthlyCashFlow.forEach((metric, i) => {
    metric.prior_year = priorYearMonthlyCashFlow[i].prior_year
  })

  return {
    currentMonthCashFlow,
    monthlyCashFlow,
    priorYearMonthlyCashFlow,
    currentLiquidity,
    liquiditySeries,
    breakEven,
  }
}
