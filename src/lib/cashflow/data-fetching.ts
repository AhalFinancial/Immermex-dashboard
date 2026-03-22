// Cash Flow Page Data Fetching
// Server-side data fetching with pagination for cash flow analysis

import { createClient } from '@/lib/supabase/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { TrialBalanceRow } from '@/lib/kpi/calculations'
import type { CashFlowData, CashFlowPageData, CashFlowMonthlyMetric, LiquiditySeriesPoint } from './types'
import { computeMonthlyCashFlow, computeLiquidityMetrics, computeBreakEven, computeCashCycle } from './calculations'
import { computeMonthlyPLSeries } from '@/lib/sales/calculations'
import { getSpanishMonthName, getSpanishMonthAbbr } from '@/lib/charts/formatters'
import { sumAccountRange } from '@/lib/kpi/calculations'
import { ACCOUNT_RANGES } from './account-ranges'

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

  // Filter to months 1..month (YTD) for current year
  const currentYTDPeriods = currentPeriods.filter((p) => p.month <= month)
  // Prior year: all 12 months (for full-year YoY comparison and rolling liquidity)
  const priorAllPeriods = priorPeriods
  // For rolling liquidity: prior year months AFTER current month (month+1..12)
  const priorRollingPeriods = priorPeriods.filter((p) => p.month > month)

  // Fetch trial balances for all YTD months in parallel
  const currentTBs = await Promise.all(
    currentYTDPeriods.map(async (p) => ({
      month: p.month,
      tb: await fetchTrialBalancePaginated(supabase, p.period_id),
    }))
  )

  const priorTBs = await Promise.all(
    priorAllPeriods.map(async (p) => ({
      month: p.month,
      tb: await fetchTrialBalancePaginated(supabase, p.period_id),
    }))
  )

  // Subset for rolling liquidity (months after current month in prior year)
  const priorRollingTBs = priorTBs.filter((tb) =>
    priorRollingPeriods.some((p) => p.month === tb.month)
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

  // Compute 12-month rolling liquidity series
  // Prior year (months after current month) → current year (months 1..month)
  const rollingTBs: Array<{ month: number; year: number; tb: TrialBalanceRow[] }> = [
    ...priorRollingTBs.map((tb) => ({ ...tb, year: year - 1 })),
    ...currentTBs.map((tb) => ({ ...tb, year })),
  ]

  const liquiditySeries: LiquiditySeriesPoint[] = rollingTBs.map((tb) => {
    const metrics = computeLiquidityMetrics(tb.tb)
    const shortYear = String(tb.year).slice(-2)
    return {
      month: tb.month,
      year: tb.year,
      label: `${getSpanishMonthAbbr(tb.month)} ${shortYear}`,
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

  // Compute cash conversion cycle (uses YTD data and YTD days)
  let cashCycle = null
  if (currentMonthTB && currentTBs.length >= 1) {
    // Get current period balances
    const accountsReceivable = sumAccountRange(currentMonthTB.tb, ACCOUNT_RANGES.clientes.start, ACCOUNT_RANGES.clientes.end)
    const inventory = sumAccountRange(currentMonthTB.tb, ACCOUNT_RANGES.inventory.start, ACCOUNT_RANGES.inventory.end)
    const accountsPayable = sumAccountRange(currentMonthTB.tb, ACCOUNT_RANGES.accounts_payable.start, ACCOUNT_RANGES.accounts_payable.end)

    // Compute YTD revenue and COGS (sum all months 1..month)
    const ytdRevenue = plSeries.reduce((sum, pl) => sum + pl.revenue, 0)
    const ytdCOGS = plSeries.reduce((sum, pl) => sum + pl.cogs, 0)

    // Compute days in YTD period (approximate: 30.4 days per month on average)
    const daysInPeriod = Math.round(month * 30.4)

    cashCycle = computeCashCycle({
      accountsReceivable,
      inventory,
      accountsPayable,
      ytdRevenue,
      ytdCOGS,
      daysInPeriod,
    })
  }

  return {
    currentMonthCashFlow,
    monthlyCashFlow,
    priorYearMonthlyCashFlow,
    cashFlowSeries: currentCashFlows,
    priorYearCashFlowSeries: priorCashFlows,
    currentLiquidity,
    liquiditySeries,
    breakEven,
    cashCycle,
  }
}

/**
 * Lightweight fetch: returns CashFlowData[] for all available months in a year.
 * Used by the dashboard to render the financial statement table.
 */
export async function fetchCashFlowSeries(params: {
  year: number
  month: number
}): Promise<CashFlowData[]> {
  const { year, month } = params
  const supabase = await createClient()

  const periods = await fetchPeriodIdsForYear(supabase, year)
  const ytdPeriods = periods.filter((p) => p.month <= month)

  if (ytdPeriods.length === 0) return []

  const tbs = await Promise.all(
    ytdPeriods.map(async (p) => ({
      month: p.month,
      tb: await fetchTrialBalancePaginated(supabase, p.period_id),
    }))
  )

  return computeMonthlyCashFlow(tbs)
}
