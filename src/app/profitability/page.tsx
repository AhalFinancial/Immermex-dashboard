import Link from 'next/link'
import { fetchAvailablePeriods } from '@/lib/kpi/data-fetching'
import { fetchSalesTimeSeries } from '@/lib/sales/data-fetching'
import { fetchFilterOptions } from '@/lib/filters/data-fetching'
import { fetchCashFlowPageData } from '@/lib/cashflow/data-fetching'
import { PeriodSelector } from '@/app/dashboard/components/PeriodSelector'
import { ScenarioSelector } from '@/app/dashboard/components/ScenarioSelector'
import { ViewToggle } from '@/app/dashboard/components/ViewToggle'
import { ComboChart } from '@/components/charts/ComboChart'
import { GrossProfitTable } from './components/GrossProfitTable'
import { TrendSection } from '@/app/sales/components/TrendSection'
import { EntityFilterBar } from '@/components/filters/EntityFilterBar'
import { BreakEvenSection } from '@/app/cashflow/components/BreakEvenSection'
import { PLTable } from './components/PLTable'
import { CHART_COLORS } from '@/lib/charts/colors'
import { getSpanishMonthAbbr } from '@/lib/charts/formatters'
import type { MonthlyMetric, MonthlyPL } from '@/lib/sales/types'
import { computeMonthlyPLSeries } from '@/lib/sales/calculations'
import { createClient } from '@/lib/supabase/server'
import type { TrialBalanceRow } from '@/lib/kpi/calculations'
import type { SupabaseClient } from '@supabase/supabase-js'

interface ProfitabilityPageProps {
  searchParams: Promise<{
    period?: string
    scenario?: string
    view?: string
    client?: string
    familia?: string
    product?: string
    ancho?: string
  }>
}

const PAGE_SIZE = 1000

async function fetchTrialBalancePaginated(
  supabase: any,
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

async function fetchPeriodIdsForYTD(
  supabase: any,
  year: number,
  month: number
): Promise<Array<{ month: number; period_id: number }>> {
  const { data, error } = await supabase
    .from('dim_period')
    .select('month, period_id')
    .eq('year', year)
    .gte('month', 1)
    .lte('month', month)
    .order('month', { ascending: true })

  if (error) throw error
  return (data || []) as Array<{ month: number; period_id: number }>
}

/** Fetch budget P&L from budget_metrics table and map to MonthlyPL */
async function fetchBudgetPLSeries(
  supabase: SupabaseClient,
  year: number,
  month: number,
  scenario: string
): Promise<MonthlyPL[]> {
  // Get period_ids for the year
  const { data: periods, error: pErr } = await supabase
    .from('dim_period')
    .select('month, period_id')
    .eq('year', year)
    .gte('month', 1)
    .lte('month', month)
    .order('month', { ascending: true })

  if (pErr || !periods || periods.length === 0) return []

  const periodIds = periods.map((p: any) => p.period_id)
  const periodMonthMap = new Map(periods.map((p: any) => [p.period_id, p.month]))

  const { data, error } = await supabase
    .from('budget_metrics')
    .select('period_id, metric_name, metric_value')
    .eq('scenario', scenario)
    .in('period_id', periodIds)

  if (error || !data || data.length === 0) return []

  // Group by month
  const byMonth = new Map<number, Map<string, number>>()
  for (const row of data) {
    const m = periodMonthMap.get(row.period_id)
    if (m === undefined) continue
    if (!byMonth.has(m)) byMonth.set(m, new Map())
    byMonth.get(m)!.set(row.metric_name, Number(row.metric_value))
  }

  const result: MonthlyPL[] = []
  for (const [m, metrics] of byMonth) {
    const g = (key: string) => metrics.get(key) ?? 0
    const revenue = g('ventas_mxn')
    const cogs = g('costos')
    const gross_profit = g('utilidad_bruta') || revenue - cogs
    const opex = g('gastos_operativos')
    const operating_income = g('utilidad_operativa') || gross_profit - opex
    const financial_result = -(g('gastos_financieros')) // stored as expense, P&L shows as negative
    const net_income = g('utilidad_neta') || operating_income + financial_result

    result.push({
      month: m,
      revenue,
      cogs,
      gross_profit,
      gross_margin_pct: revenue > 0 ? (gross_profit / revenue) * 100 : 0,
      opex,
      operating_income,
      operating_margin_pct: revenue > 0 ? (operating_income / revenue) * 100 : 0,
      ebitda: operating_income,
      ebitda_margin_pct: revenue > 0 ? (operating_income / revenue) * 100 : 0,
      financial_result,
      net_income,
      net_margin_pct: revenue > 0 ? (net_income / revenue) * 100 : 0,
    })
  }

  return result.sort((a, b) => a.month - b.month)
}

export default async function ProfitabilityPage({ searchParams }: ProfitabilityPageProps) {
  // Await searchParams (Next.js 15 async requirement)
  const params = await searchParams
  const periodParam = params.period
  const scenario = params.scenario || 'Optimista'
  const view = params.view || 'mensual'

  try {
    // Fetch available periods
    const availablePeriods = await fetchAvailablePeriods()

    // Handle edge case: no uploads yet
    if (availablePeriods.length === 0) {
      return (
        <main className="container mx-auto px-4 py-6">
          <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
            <h1 className="text-2xl font-bold mb-4">No hay datos cargados</h1>
            <p className="text-muted-foreground mb-6">
              Sube una plantilla para ver el reporte de rentabilidad.
            </p>
            <Link
              href="/upload"
              className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Ir a Subir
            </Link>
          </div>
        </main>
      )
    }

    // Default to first available period (most recent)
    const currentPeriod = periodParam
      ? availablePeriods.find((p) => `${p.year}-${p.month}` === periodParam) ||
        availablePeriods[0]
      : availablePeriods[0]

    const { year, month } = currentPeriod

    // Fetch data in parallel
    const [timeSeriesData, filterOptions, cashFlowData] = await Promise.all([
      fetchSalesTimeSeries({ year, month, scenario }),
      fetchFilterOptions({ year, month }),
      fetchCashFlowPageData({ year, month }),
    ])

    // Fetch P&L data (for PLTable — full year month-by-month)
    const supabase = await createClient()
    const currentYearPeriods = await fetchPeriodIdsForYTD(supabase, year, month)
    const priorYearPeriods = await fetchPeriodIdsForYTD(supabase, year - 1, 12)

    // Fetch TBs for current and prior year
    const [currentTBs, priorTBs, budgetPLSeries] = await Promise.all([
      Promise.all(
        currentYearPeriods.filter((p) => p.month <= month).map(async (p) => ({
          month: p.month,
          tb: await fetchTrialBalancePaginated(supabase, p.period_id),
        }))
      ),
      Promise.all(
        priorYearPeriods.map(async (p) => ({
          month: p.month,
          tb: await fetchTrialBalancePaginated(supabase, p.period_id),
        }))
      ),
      fetchBudgetPLSeries(supabase, year, month, scenario),
    ])

    // Compute P&L series
    const currentPLSeries = computeMonthlyPLSeries(currentTBs)
    const priorPLSeries = computeMonthlyPLSeries(priorTBs)

    // For YTD view, compute cumulative totals for absolute metrics
    const processedData =
      view === 'ytd'
        ? {
            gross_profit: computeYTD(timeSeriesData.gross_profit),
            financial_result: computeYTD(timeSeriesData.financial_result),
            gross_margin_pct: timeSeriesData.gross_margin_pct,
            operating_margin: timeSeriesData.operating_margin,
            ebitda_margin: timeSeriesData.ebitda_margin,
            net_margin: timeSeriesData.net_margin,
          }
        : {
            gross_profit: timeSeriesData.gross_profit,
            financial_result: timeSeriesData.financial_result,
            gross_margin_pct: timeSeriesData.gross_margin_pct,
            operating_margin: timeSeriesData.operating_margin,
            ebitda_margin: timeSeriesData.ebitda_margin,
            net_margin: timeSeriesData.net_margin,
          }

    // Build cascade options for entity filter bar
    const cascadeOptions = {
      allClients: filterOptions.clients,
      allFamilias: filterOptions.familias,
      allProducts: filterOptions.products,
      allAnchos: filterOptions.anchos,
      salesData: [],
    }

    // Build 12-month rolling margins: prior year (month+1..12) + current year (1..month)
    const marginsRolling12: Array<{ month_name: string; gross: number | null; ebitda: number | null; net: number | null }> = []
    // Prior year months after current month
    for (let m = month + 1; m <= 12; m++) {
      const pl = priorPLSeries.find(p => p.month === m)
      const clampJune = m === 6
      marginsRolling12.push({
        month_name: `${getSpanishMonthAbbr(m)} ${String(year - 1).slice(2)}`,
        gross: pl ? (clampJune ? Math.max(0, pl.gross_margin_pct) : pl.gross_margin_pct) : null,
        ebitda: pl ? (clampJune ? Math.max(0, pl.ebitda_margin_pct) : pl.ebitda_margin_pct) : null,
        net: pl ? (clampJune ? Math.max(0, pl.net_margin_pct) : pl.net_margin_pct) : null,
      })
    }
    // Current year months up to current
    for (let m = 1; m <= month; m++) {
      const pl = currentPLSeries.find(p => p.month === m)
      marginsRolling12.push({
        month_name: `${getSpanishMonthAbbr(m)} ${String(year).slice(2)}`,
        gross: pl?.gross_margin_pct ?? null,
        ebitda: pl?.ebitda_margin_pct ?? null,
        net: pl?.net_margin_pct ?? null,
      })
    }

    const marginsSeries = [
      { key: 'gross', name: 'Margen Bruto', color: CHART_COLORS.gross },
      { key: 'ebitda', name: 'Margen EBITDA', color: CHART_COLORS.ebitda },
      { key: 'net', name: 'Margen Neto', color: CHART_COLORS.net },
    ]

    return (
      <main className="container mx-auto px-4 py-6">
        {/* Header with title and selectors */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Analisis de Rentabilidad</h1>
          <div className="flex items-center gap-4">
            <ViewToggle current={view} />
            <PeriodSelector
              periods={availablePeriods}
              current={`${year}-${month}`}
            />
            <ScenarioSelector current={scenario} />
          </div>
        </div>

        {/* Entity Filter Bar */}
        <div className="mb-6">
          <EntityFilterBar cascadeOptions={cascadeOptions} />
        </div>

        {/* P&L Table */}
        <section className="border-t border-slate-200 pt-6 mt-6">
          <PLTable
            actualSeries={currentPLSeries}
            budgetSeries={budgetPLSeries}
            priorYearSeries={priorPLSeries}
            year={year}
            currentMonth={month}
          />
        </section>

        {/* Utilidad Bruta */}
        <section className="border-t border-slate-200 pt-6 mt-6">
          <ComboChart
            title="Utilidad Bruta"
            data={processedData.gross_profit.map((d) => ({
              ...d,
              actual: d.actual !== null ? Math.max(0, d.actual) : null,
              prior_year: d.prior_year !== null ? Math.max(0, d.prior_year) : null,
            }))}
            yAxisLabel="MXN"
            valueUnit="currency"
            view={view as 'mensual' | 'ytd'}
          />
          <GrossProfitTable data={processedData.gross_profit} />
        </section>

        {/* Margenes de Rentabilidad — 12 month rolling */}
        <section className="border-t border-slate-200 pt-6 mt-6">
          <TrendSection
            title="Margenes de Rentabilidad (Ultimos 12 Meses)"
            data={marginsRolling12}
            yAxisLabel="Porcentaje"
            valueUnit="percentage"
            series={marginsSeries}
          />
        </section>

        {/* Break-even */}
        <section className="border-t border-slate-200 pt-6 mt-6">
          <BreakEvenSection breakEven={cashFlowData.breakEven} />
        </section>
      </main>
    )
  } catch (error: unknown) {
    const errMsg = error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message: unknown }).message)
        : JSON.stringify(error)
    console.error('Profitability page error:', errMsg, error)
    return (
      <main className="container mx-auto px-4 py-6">
        <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
          <h1 className="text-2xl font-bold mb-4 text-red-600">
            Error al cargar datos de rentabilidad
          </h1>
          <p className="text-muted-foreground">
            {errMsg}
          </p>
        </div>
      </main>
    )
  }
}

/**
 * Computes cumulative YTD totals for absolute metrics.
 */
function computeYTD(data: MonthlyMetric[]): MonthlyMetric[] {
  let actualSum = 0
  let budgetSum = 0
  let priorYearSum = 0

  return data.map((item) => {
    if (item.actual === null) {
      if (item.budget !== null) budgetSum += item.budget
      if (item.prior_year !== null) priorYearSum += item.prior_year
      return {
        ...item,
        actual: null,
        budget: item.budget !== null ? budgetSum : null,
        prior_year: item.prior_year !== null ? priorYearSum : null,
      }
    }
    actualSum += item.actual
    if (item.budget !== null) budgetSum += item.budget
    if (item.prior_year !== null) priorYearSum += item.prior_year

    return {
      ...item,
      actual: actualSum,
      budget: item.budget !== null ? budgetSum : null,
      prior_year: item.prior_year !== null ? priorYearSum : null,
    }
  })
}
