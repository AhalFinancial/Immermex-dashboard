import Link from 'next/link'
import { fetchAvailablePeriods } from '@/lib/kpi/data-fetching'
import { fetchSalesTimeSeries } from '@/lib/sales/data-fetching'
import { fetchFilterOptions } from '@/lib/filters/data-fetching'
import { fetchCashFlowPageData } from '@/lib/cashflow/data-fetching'
import { PeriodSelector } from '@/app/dashboard/components/PeriodSelector'
import { ScenarioSelector } from '@/app/dashboard/components/ScenarioSelector'
import { ViewToggle } from '@/app/dashboard/components/ViewToggle'
import { ComboChart } from '@/components/charts/ComboChart'
import { ComparisonTable } from '@/app/sales/components/ComparisonTable'
import { TrendSection } from '@/app/sales/components/TrendSection'
import { EntityFilterBar } from '@/components/filters/EntityFilterBar'
import { BreakEvenSection } from '@/app/cashflow/components/BreakEvenSection'
import { PLTable } from './components/PLTable'
import { CHART_COLORS } from '@/lib/charts/colors'
import type { MonthlyMetric, MonthlyPL } from '@/lib/sales/types'
import { computeMonthlyPLSeries } from '@/lib/sales/calculations'
import { createClient } from '@/lib/supabase/server'
import type { TrialBalanceRow } from '@/lib/kpi/calculations'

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

    // Fetch P&L data for current month (for PLTable)
    const supabase = await createClient()
    const currentYearPeriods = await fetchPeriodIdsForYTD(supabase, year, month)
    const priorYearPeriods = await fetchPeriodIdsForYTD(supabase, year - 1, month)

    // Fetch TBs for current and prior year
    const currentTBs = await Promise.all(
      currentYearPeriods.filter((p) => p.month <= month).map(async (p) => ({
        month: p.month,
        tb: await fetchTrialBalancePaginated(supabase, p.period_id),
      }))
    )
    const priorTBs = await Promise.all(
      priorYearPeriods.map(async (p) => ({
        month: p.month,
        tb: await fetchTrialBalancePaginated(supabase, p.period_id),
      }))
    )

    // Compute P&L series
    const currentPLSeries = computeMonthlyPLSeries(currentTBs)
    const priorPLSeries = computeMonthlyPLSeries(priorTBs)

    // Extract P&L for selected month
    const actualPL = currentPLSeries.find((pl) => pl.month === month) || null
    const priorYearPL = priorPLSeries.find((pl) => pl.month === month) || null
    // Budget P&L not available (no budget for P&L details)
    const budgetPL = null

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

    // Prepare multi-series margins data for TrendSection
    const marginsData = processedData.operating_margin.map((item, idx) => ({
      month_name: item.month_name,
      operating: item.actual,
      ebitda: processedData.ebitda_margin[idx]?.actual || 0,
      net: processedData.net_margin[idx]?.actual || 0,
    }))

    const marginsSeries = [
      { key: 'operating', name: 'Margen Operativo', color: CHART_COLORS.operating },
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
        <PLTable
          data={{ actual: actualPL, budget: budgetPL, priorYear: priorYearPL }}
          view={view}
        />

        {/* Utilidad Bruta */}
        <ComboChart
          title="Utilidad Bruta"
          data={processedData.gross_profit}
          yAxisLabel="MXN"
          valueUnit="currency"
          view={view as 'mensual' | 'ytd'}
        />
        <ComparisonTable data={processedData.gross_profit} valueUnit="currency" />

        {/* Margenes de Rentabilidad */}
        <TrendSection
          title="Márgenes de Rentabilidad"
          data={marginsData}
          yAxisLabel="Porcentaje"
          valueUnit="percentage"
          series={marginsSeries}
        />
        <div className="space-y-8 mb-12">
          <div>
            <h3 className="text-md font-semibold mb-2">Margen Operativo</h3>
            <ComparisonTable
              data={processedData.operating_margin}
              valueUnit="percentage"
            />
          </div>
          <div>
            <h3 className="text-md font-semibold mb-2">Margen EBITDA</h3>
            <ComparisonTable
              data={processedData.ebitda_margin}
              valueUnit="percentage"
            />
          </div>
          <div>
            <h3 className="text-md font-semibold mb-2">Margen Neto</h3>
            <ComparisonTable
              data={processedData.net_margin}
              valueUnit="percentage"
            />
          </div>
        </div>

        {/* Resultado Financiero */}
        <TrendSection
          title="Resultado Financiero"
          data={processedData.financial_result}
          yAxisLabel="MXN"
          valueUnit="currency"
        />
        <ComparisonTable
          data={processedData.financial_result}
          valueUnit="currency"
        />

        {/* Break-even */}
        <BreakEvenSection breakEven={cashFlowData.breakEven} />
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
