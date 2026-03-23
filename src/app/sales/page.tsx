import Link from 'next/link'
import { fetchAvailablePeriods } from '@/lib/kpi/data-fetching'
import { fetchSalesTimeSeries, fetchTopClients, fetchTopFamilias } from '@/lib/sales/data-fetching'
import { fetchSalesAnalysisData } from '@/lib/sales/analysis-data'
import { fetchFilterOptions } from '@/lib/filters/data-fetching'
import { PeriodSelector } from '@/app/dashboard/components/PeriodSelector'
import { ScenarioSelector } from '@/app/dashboard/components/ScenarioSelector'
import { ViewToggle } from '@/app/dashboard/components/ViewToggle'
import { ComboChart } from '@/components/charts/ComboChart'
import { ComparisonTable } from './components/ComparisonTable'
import { TrendSection } from './components/TrendSection'
import { TopClientsTable } from './components/TopClientsTable'
import { TopFamiliasTable } from './components/TopFamiliasTable'
import { EntityFilterBar } from '@/components/filters/EntityFilterBar'
import { SalesAnalysisSection } from './components/SalesAnalysisSection'
import type { MonthlyMetric } from '@/lib/sales/types'

interface SalesPageProps {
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
    const [timeSeriesData, topClients, topFamilias, filterOptions, analysisData] = await Promise.all([
      fetchSalesTimeSeries({ year, month, scenario }),
      fetchTopClients({ year, month }),
      fetchTopFamilias({ year, month }),
      fetchFilterOptions({ year, month }),
      fetchSalesAnalysisData({ year, month }),
    ])

    // For YTD view, compute cumulative totals for absolute metrics (only ventas_ton, ventas_mxn remain)
    const processedData =
      view === 'ytd'
        ? {
            ventas_ton: computeYTD(timeSeriesData.ventas_ton),
            ventas_mxn: computeYTD(timeSeriesData.ventas_mxn),
            precio_kg: timeSeriesData.precio_kg,
          }
        : {
            ventas_ton: timeSeriesData.ventas_ton,
            ventas_mxn: timeSeriesData.ventas_mxn,
            precio_kg: timeSeriesData.precio_kg,
          }

    // Build cascade options for entity filter bar
    const cascadeOptions = {
      allClients: filterOptions.clients,
      allFamilias: filterOptions.familias,
      allProducts: filterOptions.products,
      allAnchos: filterOptions.anchos,
      salesData: [], // Client-side cascading uses product data, not sales data
    }

    return (
      <main className="container mx-auto px-4 py-6">
        {/* Header with title and selectors */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Analisis de Ventas</h1>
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

        {/* Section 1: Ventas TON */}
        <ComboChart
          title="Ventas en Toneladas"
          data={processedData.ventas_ton}
          yAxisLabel="TON"
          valueUnit="weight"
          view={view as 'mensual' | 'ytd'}
        />

        {/* Section 2: Ventas MXN */}
        <ComboChart
          title="Ventas en MXN"
          data={processedData.ventas_mxn}
          yAxisLabel="MXN"
          valueUnit="currency"
          view={view as 'mensual' | 'ytd'}
        />

        {/* Compact comparison tables side by side */}
        <div className="grid grid-cols-2 gap-6 mb-8">
          <ComparisonTable data={processedData.ventas_ton} valueUnit="weight" compact title="Ventas TON" />
          <ComparisonTable data={processedData.ventas_mxn} valueUnit="currency" compact title="Ventas MXN" />
        </div>

        {/* Section 3: Precio Promedio/kg — Rolling 12 months */}
        <TrendSection
          title="Precio Promedio por Kilogramo (Ultimos 12 Meses)"
          data={timeSeriesData.precio_kg_rolling12}
          yAxisLabel="MXN/kg"
          valueUnit="currency"
          series={[
            { key: 'actual', name: 'Precio/kg', color: '#3b82f6' },
            { key: 'presupuesto', name: 'Ppto Precio', color: '#93c5fd' },
            { key: 'costo_kg', name: 'Costo/kg', color: '#f97316' },
            { key: 'ppto_costo', name: 'Ppto Costo', color: '#fdba74' },
          ]}
        />

        {/* Top Clients & Familias side by side */}
        <div className="grid grid-cols-2 gap-6 mb-8">
          <div>
            <h3 className="text-sm font-semibold mb-2 text-slate-700">Top 10 Clientes</h3>
            <TopClientsTable clients={topClients} compact />
          </div>
          <div>
            <h3 className="text-sm font-semibold mb-2 text-slate-700">Top 10 Familias</h3>
            <TopFamiliasTable familias={topFamilias} compact />
          </div>
        </div>

        {/* Sales Analysis Section */}
        <SalesAnalysisSection analysisData={analysisData} />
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
