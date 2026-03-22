import Link from 'next/link'
import { fetchAvailablePeriods } from '@/lib/kpi/data-fetching'
import { fetchCashFlowPageData } from '@/lib/cashflow/data-fetching'
import { PeriodSelector } from '@/app/dashboard/components/PeriodSelector'
import { ViewToggle } from '@/app/dashboard/components/ViewToggle'
import { CashFlowSummary } from './components/CashFlowSummary'
import { WaterfallSection } from './components/WaterfallSection'
import { MonthlyCashFlowSection } from './components/MonthlyCashFlowSection'
import { LiquiditySection } from './components/LiquiditySection'
import { BreakEvenSection } from './components/BreakEvenSection'
import { CashFlowStatement } from './components/CashFlowStatement'
import { CashCycleWaterfall } from './components/CashCycleWaterfall'
import { CashFlowComparisonBars } from './components/CashFlowComparisonBars'

interface CashFlowPageProps {
  searchParams: Promise<{
    period?: string
    view?: string
  }>
}

export default async function CashFlowPage({ searchParams }: CashFlowPageProps) {
  // Await searchParams (Next.js 15 async requirement)
  const params = await searchParams
  const periodParam = params.period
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
              Sube una plantilla para ver el reporte de flujo de efectivo.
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

    // Fetch cash flow page data
    const cashFlowData = await fetchCashFlowPageData({ year, month })

    return (
      <main className="container mx-auto px-4 py-6 space-y-8">
        {/* Header with title and selectors */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Flujo de Efectivo y Liquidez</h1>
          <div className="flex items-center gap-4">
            <ViewToggle current={view} />
            <PeriodSelector
              periods={availablePeriods}
              current={`${year}-${month}`}
            />
          </div>
        </div>

        {/* KPI Summary Cards */}
        <CashFlowSummary
          cashFlow={cashFlowData.currentMonthCashFlow}
          liquidity={cashFlowData.currentLiquidity}
        />

        {/* Waterfall Chart Section */}
        <WaterfallSection cashFlow={cashFlowData.currentMonthCashFlow} />

        {/* Cash Flow Comparison Bars (Real vs PY) */}
        <CashFlowComparisonBars
          cashFlowSeries={cashFlowData.cashFlowSeries}
          priorYearCashFlowSeries={cashFlowData.priorYearCashFlowSeries}
          view={view}
        />

        {/* Monthly Cash Flow Stacked Bars */}
        <MonthlyCashFlowSection
          cashFlowSeries={cashFlowData.cashFlowSeries}
          priorYearCashFlowSeries={cashFlowData.priorYearCashFlowSeries}
          currentMonth={month}
        />

        {/* Cash Flow Financial Statement (month-by-month table) */}
        {cashFlowData.cashFlowSeries.length > 0 && (
          <CashFlowStatement cashFlows={cashFlowData.cashFlowSeries} year={year} />
        )}

        {/* Liquidity Metrics Cards + Trend Chart */}
        <LiquiditySection
          currentLiquidity={cashFlowData.currentLiquidity}
          liquiditySeries={cashFlowData.liquiditySeries}
        />

        {/* Cash Conversion Cycle Waterfall */}
        {cashFlowData.cashCycle && (
          <CashCycleWaterfall data={cashFlowData.cashCycle} />
        )}

        {/* Break-Even Gauge */}
        <BreakEvenSection breakEven={cashFlowData.breakEven} />
      </main>
    )
  } catch (error) {
    console.error('Cash flow page error:', error)
    return (
      <main className="container mx-auto px-4 py-6">
        <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
          <h1 className="text-2xl font-bold mb-4 text-red-600">
            Error al cargar datos de flujo de efectivo
          </h1>
          <p className="text-muted-foreground">
            {error instanceof Error ? error.message : 'Error desconocido'}
          </p>
        </div>
      </main>
    )
  }
}
