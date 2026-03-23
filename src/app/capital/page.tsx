import Link from 'next/link'
import { fetchAvailablePeriods } from '@/lib/kpi/data-fetching'
import { fetchCapitalPageData } from '@/lib/capital/data-fetching'
import { PeriodSelector } from '@/app/dashboard/components/PeriodSelector'
import { SolvencySummary } from './components/SolvencySummary'
import { BalanceSheetTable } from './components/BalanceSheetTable'
import { CompositionBars } from './components/CompositionBars'
import { LiabilitiesDetail } from './components/LiabilitiesDetail'
import { SolvencyTrendSection } from './components/SolvencyTrendSection'
import { CapitalComparisonBars } from './components/CapitalComparisonBars'

interface CapitalPageProps {
  searchParams: Promise<{
    period?: string
  }>
}

export default async function CapitalPage({ searchParams }: CapitalPageProps) {
  // Await searchParams (Next.js 15 async requirement)
  const params = await searchParams
  const periodParam = params.period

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
              Sube una plantilla para ver el balance general y estructura de capital.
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

    // Fetch capital page data
    const capitalData = await fetchCapitalPageData({ year, month })

    return (
      <main className="container mx-auto px-4 py-6 space-y-8">
        {/* Header with title and period selector */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Estructura de Capital y Balance General</h1>
          <div className="flex items-center gap-4">
            <PeriodSelector
              periods={availablePeriods}
              current={`${year}-${month}`}
            />
          </div>
        </div>

        {/* Solvency KPI Summary Cards */}
        <SolvencySummary
          metrics={capitalData.solvencyMetrics}
          series={capitalData.solvencySeries}
        />

        {/* Comparison Bars (Real vs PY) */}
        <CapitalComparisonBars
          currentData={{
            totalAssets: capitalData.balanceSheet.current.totalActivo,
            totalLiabilities: capitalData.balanceSheet.current.totalPasivo,
            equity: capitalData.balanceSheet.current.capital,
          }}
          priorYearData={
            capitalData.balanceSheet.priorYear
              ? {
                  totalAssets: capitalData.balanceSheet.priorYear.totalActivo,
                  totalLiabilities: capitalData.balanceSheet.priorYear.totalPasivo,
                  equity: capitalData.balanceSheet.priorYear.capital,
                }
              : null
          }
        />

        {/* Balance Sheet Table */}
        <section>
          <h2 className="text-lg font-semibold mb-3">Balance General</h2>
          <BalanceSheetTable data={capitalData.balanceSheet} accounts={capitalData.allAccounts} year={year} month={month} />
        </section>

        {/* Composition Bars */}
        <section>
          <h2 className="text-lg font-semibold mb-3">Composición de Activos y Pasivos</h2>
          <CompositionBars data={capitalData.balanceSheet} />
        </section>

        {/* Liabilities Detail */}
        <section>
          <h2 className="text-lg font-semibold mb-3">Detalle de Pasivos</h2>
          <LiabilitiesDetail accounts={capitalData.liabilityAccounts} />
        </section>

        {/* Solvency Trend Chart */}
        <section>
          <h2 className="text-lg font-semibold mb-3">Tendencia de Indicadores de Solvencia</h2>
          <SolvencyTrendSection series={capitalData.solvencySeries} />
        </section>
      </main>
    )
  } catch (error) {
    console.error('Capital page error:', error)
    return (
      <main className="container mx-auto px-4 py-6">
        <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
          <h1 className="text-2xl font-bold mb-4 text-red-600">
            Error al cargar datos de balance
          </h1>
          <p className="text-muted-foreground">
            {error instanceof Error ? error.message : 'Error desconocido'}
          </p>
        </div>
      </main>
    )
  }
}
