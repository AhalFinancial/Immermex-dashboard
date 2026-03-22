import Link from 'next/link'
import { fetchAvailablePeriods } from '@/lib/kpi/data-fetching'
import { fetchSalesTimeSeries } from '@/lib/sales/data-fetching'
import { fetchCashFlowPageData } from '@/lib/cashflow/data-fetching'
import { fetchCapitalPageData } from '@/lib/capital/data-fetching'
import { fetchInventoryPageData } from '@/lib/inventory/data-fetching'
import { PeriodSelector } from '@/app/dashboard/components/PeriodSelector'
import { ScenarioSelector } from '@/app/dashboard/components/ScenarioSelector'
import { ReportResultados } from './components/ReportResultados'
import { ReportFlujo } from './components/ReportFlujo'
import { ReportCapital } from './components/ReportCapital'
import { ReportInventario } from './components/ReportInventario'
import { PrintButton } from './components/PrintButton'
import { createClient } from '@/lib/supabase/server'
import { computeMonthlyPLSeries } from '@/lib/sales/calculations'
import type { TrialBalanceRow } from '@/lib/kpi/calculations'
import { getSpanishMonthName } from '@/lib/charts/formatters'

interface ReportPageProps {
  searchParams: Promise<{
    period?: string
    scenario?: string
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

export default async function ReportPage({ searchParams }: ReportPageProps) {
  // Await searchParams (Next.js 15 async requirement)
  const params = await searchParams
  const periodParam = params.period
  const scenario = params.scenario || 'Optimista' // Default to Optimista per user preference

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
              Sube una plantilla para ver el reporte financiero.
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

    // Compute prior year period ID for inventory YoY comparison
    const priorYearPeriod = availablePeriods.find(
      (p) => p.year === year - 1 && p.month === month
    )
    const priorYearPeriodId = priorYearPeriod ? priorYearPeriod.period_id : null

    // Fetch P&L data for current month
    const supabase = await createClient()
    const currentYearPeriods = await fetchPeriodIdsForYTD(supabase, year, month)
    const priorYearPeriods = await fetchPeriodIdsForYTD(supabase, year - 1, month)

    // Fetch ALL data in parallel
    const [
      salesData,
      cashFlowData,
      capitalData,
      inventoryData,
      currentTBs,
      priorTBs,
    ] = await Promise.all([
      fetchSalesTimeSeries({ year, month, scenario }),
      fetchCashFlowPageData({ year, month }),
      fetchCapitalPageData({ year, month }),
      fetchInventoryPageData(currentPeriod.period_id, priorYearPeriodId, year, month),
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
    ])

    // Compute P&L series
    const currentPLSeries = computeMonthlyPLSeries(currentTBs)
    const priorPLSeries = computeMonthlyPLSeries(priorTBs)

    // Extract P&L for selected month
    const actualPL = currentPLSeries.find((pl) => pl.month === month) || null
    const priorYearPL = priorPLSeries.find((pl) => pl.month === month) || null
    const budgetPL = null // No budget for P&L details

    // Build P&L data object
    const plData = {
      actual: actualPL,
      budget: budgetPL,
      priorYear: priorYearPL,
    }

    // Format period for display
    const periodDisplay = `${getSpanishMonthName(month)} ${year}`

    return (
      <main className="container mx-auto px-4 py-6 max-w-5xl space-y-12">
        {/* Header with title and selectors */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold">Reporte Financiero</h1>
            <PrintButton />
          </div>
          <div className="flex items-center gap-4">
            <div className="text-lg text-muted-foreground">{periodDisplay}</div>
            <div className="flex items-center gap-2 no-print">
              <PeriodSelector
                periods={availablePeriods}
                current={`${year}-${month}`}
              />
              <ScenarioSelector current={scenario} />
            </div>
          </div>
        </div>

        {/* Section 1: Resultados */}
        <ReportResultados salesData={salesData} plData={plData} />

        {/* Section 2: Flujo de Efectivo */}
        <ReportFlujo cashFlowData={cashFlowData} year={year} />

        {/* Section 3: Estructura de Capital */}
        <ReportCapital capitalData={capitalData} />

        {/* Section 4: Inventario */}
        <ReportInventario kpis={inventoryData.kpis} />
      </main>
    )
  } catch (error) {
    console.error('Report page error:', error)
    return (
      <main className="container mx-auto px-4 py-6">
        <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
          <h1 className="text-2xl font-bold mb-4 text-red-600">
            Error al cargar reporte
          </h1>
          <p className="text-muted-foreground">
            {error instanceof Error ? error.message : 'Error desconocido'}
          </p>
        </div>
      </main>
    )
  }
}
