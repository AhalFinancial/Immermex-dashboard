import Link from 'next/link'
import { fetchAvailablePeriods, fetchInventoryPageData } from '@/lib/inventory/data-fetching'
import { PeriodSelector } from '@/app/dashboard/components/PeriodSelector'
import { InventoryClient } from './components/InventoryClient'

interface InventoryPageProps {
  searchParams: Promise<{
    period?: string
  }>
}

export default async function InventoryPage({ searchParams }: InventoryPageProps) {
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
            <h1 className="text-2xl font-bold mb-4">No hay datos de inventario</h1>
            <p className="text-muted-foreground mb-6">
              Sube una plantilla para ver el inventario de planta y fiscal.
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

    // Default to first available period (most recent), or match periodParam
    const currentPeriod = periodParam
      ? availablePeriods.find((p) => `${p.year}-${p.month}` === periodParam) ||
        availablePeriods[0]
      : availablePeriods[0]

    // Compute prior year period ID for YoY comparison
    const priorYearPeriod = availablePeriods.find(
      (p) => p.year === currentPeriod.year - 1 && p.month === currentPeriod.month
    )
    const priorYearPeriodId = priorYearPeriod ? priorYearPeriod.period_id : null

    // Fetch inventory data (including 6-month history)
    const data = await fetchInventoryPageData(
      currentPeriod.period_id,
      priorYearPeriodId,
      currentPeriod.year,
      currentPeriod.month
    )

    return (
      <main className="container mx-auto px-4 py-6 space-y-8">
        {/* Header with title and period selector */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Inventario</h1>
          <PeriodSelector
            periods={availablePeriods}
            current={`${currentPeriod.year}-${currentPeriod.month}`}
          />
        </div>

        {/* Client-side inventory UI */}
        <InventoryClient
          plantRows={data.plantRows}
          fiscalRows={data.fiscalRows}
          kpis={data.kpis}
          historicalData={data.historicalData}
        />
      </main>
    )
  } catch (error) {
    console.error('Inventory page error:', error)
    return (
      <main className="container mx-auto px-4 py-6">
        <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
          <h1 className="text-2xl font-bold mb-4 text-red-600">
            Error al cargar inventario
          </h1>
          <p className="text-muted-foreground">
            {error instanceof Error ? error.message : 'Error desconocido'}. Verifica la conexión o contacta soporte.
          </p>
        </div>
      </main>
    )
  }
}
