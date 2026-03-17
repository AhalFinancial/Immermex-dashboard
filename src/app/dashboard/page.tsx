import Link from 'next/link'
import { fetchAvailablePeriods, fetchPriorYearPeriodId, fetchDashboardData, fetchDashboardDataYTD } from '@/lib/kpi/data-fetching'
import { calculateAllKPIs } from '@/lib/kpi/calculations'
import { generateInsights } from '@/lib/kpi/insights'
import { KPIGrid } from './components/KPIGrid'
import { NarrativeInsights } from './components/NarrativeInsights'
import { PeriodSelector } from './components/PeriodSelector'
import { ScenarioSelector } from './components/ScenarioSelector'
import { ViewToggle } from './components/ViewToggle'

interface DashboardPageProps {
  searchParams: Promise<{
    period?: string
    scenario?: string
    view?: string
  }>
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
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
              Sube una plantilla para ver el dashboard.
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
      ? availablePeriods.find(
          (p) => `${p.year}-${p.month}` === periodParam
        ) || availablePeriods[0]
      : availablePeriods[0]

    const { year, month, period_id } = currentPeriod

    // Fetch prior year period ID
    const priorYearPeriodId = await fetchPriorYearPeriodId(year, month)

    // Fetch dashboard data based on view mode
    const dashboardData = view === 'ytd'
      ? await fetchDashboardDataYTD({
          periodId: period_id,
          year,
          month,
          scenario,
          priorYearPeriodId,
        })
      : await fetchDashboardData({
          periodId: period_id,
          year,
          month,
          scenario,
          priorYearPeriodId,
        })

    // Calculate KPIs
    const kpis = calculateAllKPIs(dashboardData)

    // Generate insights
    const insights = generateInsights(kpis)

    return (
      <main className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Overview</h1>
          <div className="flex items-center gap-4">
            <ViewToggle current={view} />
            <PeriodSelector
              periods={availablePeriods}
              current={`${year}-${month}`}
            />
            <ScenarioSelector current={scenario} />
          </div>
        </div>
        <KPIGrid kpis={kpis} />
        {insights.length > 0 && <NarrativeInsights insights={insights} />}
      </main>
    )
  } catch (error) {
    console.error('Dashboard error:', error)
    return (
      <main className="container mx-auto px-4 py-6">
        <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
          <h1 className="text-2xl font-bold mb-4 text-red-600">
            Error al cargar datos del dashboard
          </h1>
          <p className="text-muted-foreground">
            {error instanceof Error ? error.message : 'Error desconocido'}
          </p>
        </div>
      </main>
    )
  }
}
