import Link from 'next/link'
import { fetchAvailablePeriods } from '@/lib/kpi/data-fetching'
import { fetchSalesTimeSeries, fetchTopClients, fetchTopProducts } from '@/lib/sales/data-fetching'
import { PeriodSelector } from '@/app/dashboard/components/PeriodSelector'
import { ScenarioSelector } from '@/app/dashboard/components/ScenarioSelector'
import { ViewToggle } from '@/app/dashboard/components/ViewToggle'
import { SalesKPISummary } from './components/SalesKPISummary'
import { GroupedBarSection } from './components/GroupedBarSection'
import { ComparisonTable } from './components/ComparisonTable'
import { TrendSection } from './components/TrendSection'
import { TopClientsTable } from './components/TopClientsTable'
import { TopProductsTable } from './components/TopProductsTable'
import { CHART_COLORS } from '@/lib/charts/colors'
import type { MonthlyMetric } from '@/lib/sales/types'

interface SalesPageProps {
  searchParams: Promise<{
    period?: string
    scenario?: string
    view?: string
  }>
}

export default async function SalesPage({ searchParams }: SalesPageProps) {
  // Await searchParams (Next.js 15 async requirement)
  const params = await searchParams
  const periodParam = params.period
  const scenario = params.scenario || 'Optimista' // Default to Optimista per user decision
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
              Sube una plantilla para ver el reporte de ventas.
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

    // Parallel data fetch
    const [timeSeriesData, topClients, topProducts] = await Promise.all([
      fetchSalesTimeSeries({ year, month, scenario }),
      fetchTopClients({ year, month }),
      fetchTopProducts({ year, month }),
    ])

    // For YTD view, compute cumulative totals for absolute metrics
    const processedData =
      view === 'ytd'
        ? {
            ventas_ton: computeYTD(timeSeriesData.ventas_ton),
            ventas_mxn: computeYTD(timeSeriesData.ventas_mxn),
            gross_profit: computeYTD(timeSeriesData.gross_profit),
            financial_result: computeYTD(timeSeriesData.financial_result),
            // Margins and price are period-end values (not cumulative)
            gross_margin_pct: timeSeriesData.gross_margin_pct,
            precio_kg: timeSeriesData.precio_kg,
            operating_margin: timeSeriesData.operating_margin,
            ebitda_margin: timeSeriesData.ebitda_margin,
            net_margin: timeSeriesData.net_margin,
          }
        : timeSeriesData

    // Extract latest month with actual data for summary cards
    const lastActual = (arr: typeof processedData.ventas_ton) =>
      [...arr].reverse().find((item) => item.actual !== null)?.actual ?? 0
    const latestVentasTon = lastActual(processedData.ventas_ton)
    const latestVentasMxn = lastActual(processedData.ventas_mxn)
    const latestGrossMarginPct = lastActual(processedData.gross_margin_pct)
    const latestPrecioKg = lastActual(processedData.precio_kg)
    const latestOperatingMargin = lastActual(processedData.operating_margin)
    const latestNetMargin = lastActual(processedData.net_margin)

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
          <h1 className="text-2xl font-bold">Ventas y Rentabilidad</h1>
          <div className="flex items-center gap-4">
            <ViewToggle current={view} />
            <PeriodSelector
              periods={availablePeriods}
              current={`${year}-${month}`}
            />
            <ScenarioSelector current={scenario} />
          </div>
        </div>

        {/* KPI Summary Cards */}
        <SalesKPISummary
          ventasTon={latestVentasTon}
          ventasMxn={latestVentasMxn}
          grossMarginPct={latestGrossMarginPct}
          precioKg={latestPrecioKg}
          operatingMarginPct={latestOperatingMargin}
          netMarginPct={latestNetMargin}
        />

        {/* Section 1: Ventas TON (SALE-01) */}
        <GroupedBarSection
          title="Ventas en Toneladas"
          data={processedData.ventas_ton}
          yAxisLabel="TON"
          valueUnit="weight"
        />
        <ComparisonTable data={processedData.ventas_ton} valueUnit="weight" />

        {/* Section 2: Ventas MXN (SALE-02) */}
        <GroupedBarSection
          title="Ventas en MXN"
          data={processedData.ventas_mxn}
          yAxisLabel="MXN"
          valueUnit="currency"
        />
        <ComparisonTable data={processedData.ventas_mxn} valueUnit="currency" />

        {/* Section 3: Precio Promedio/kg (SALE-05) */}
        <TrendSection
          title="Precio Promedio por Kilogramo"
          data={processedData.precio_kg}
          yAxisLabel="MXN/kg"
          valueUnit="currency"
        />
        <ComparisonTable data={processedData.precio_kg} valueUnit="currency" />

        {/* Section 4: Utilidad Bruta (SALE-03) */}
        <GroupedBarSection
          title="Utilidad Bruta"
          data={processedData.gross_profit}
          yAxisLabel="MXN"
          valueUnit="currency"
        />
        <ComparisonTable data={processedData.gross_profit} valueUnit="currency" />

        {/* Section 5: Margenes de Rentabilidad (SALE-06) */}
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

        {/* Section 6: Resultado Financiero (SALE-04) */}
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

        {/* Top Clients Table */}
        <div className="mb-12">
          <h2 className="text-xl font-bold mb-4">Top 10 Clientes</h2>
          <TopClientsTable clients={topClients} />
        </div>

        {/* Top Products Table */}
        <div className="mb-12">
          <h2 className="text-xl font-bold mb-4">Top 10 Productos</h2>
          <TopProductsTable products={topProducts} />
        </div>
      </main>
    )
  } catch (error) {
    console.error('Sales page error:', error)
    return (
      <main className="container mx-auto px-4 py-6">
        <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
          <h1 className="text-2xl font-bold mb-4 text-red-600">
            Error al cargar datos de ventas
          </h1>
          <p className="text-muted-foreground">
            {error instanceof Error ? error.message : 'Error desconocido'}
          </p>
        </div>
      </main>
    )
  }
}

/**
 * Computes cumulative YTD totals for absolute metrics.
 * Margins and ratios should NOT be cumulated - they are period values.
 */
function computeYTD(data: MonthlyMetric[]): MonthlyMetric[] {
  let actualSum = 0
  let budgetSum = 0
  let priorYearSum = 0

  return data.map((item) => {
    if (item.actual === null) {
      // Future month — keep null, but still accumulate budget/prior_year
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
