import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowUp, ArrowDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { InventoryKPIData } from '@/lib/inventory/types'

interface ReportInventarioProps {
  kpis: InventoryKPIData
}

export function ReportInventario({ kpis }: ReportInventarioProps) {
  // Format TON values with no decimals
  const formatTON = (value: number): string => {
    return `${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 }).format(value)} TON`
  }

  // Calculate YoY delta percentage
  const calculateYoYDelta = (current: number, prior: number | null): number | null => {
    if (prior === null || prior === 0) return null
    return ((current - prior) / prior) * 100
  }

  // Render delta with icon
  const renderDelta = (delta: number | null) => {
    if (delta === null) {
      return (
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <span>--</span>
        </div>
      )
    }

    if (delta === 0) {
      return (
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <span>0.0% YoY</span>
        </div>
      )
    }

    const Icon = delta > 0 ? ArrowUp : ArrowDown
    const deltaColor = delta > 0 ? 'text-green-600' : 'text-red-600'

    return (
      <div className={cn('flex items-center gap-1 text-xs', deltaColor)}>
        <Icon className="h-3 w-3" />
        <span>{Math.abs(delta).toFixed(1)}% YoY</span>
      </div>
    )
  }

  // KPI card definitions
  const kpiCards = [
    {
      name: 'Inventario Planta',
      value: kpis.plantTON,
      priorValue: kpis.priorYear?.plantTON ?? null,
    },
    {
      name: 'Inventario Fiscal',
      value: kpis.fiscalTON,
      priorValue: kpis.priorYear?.fiscalTON ?? null,
    },
    {
      name: 'Inventario Total',
      value: kpis.totalTON,
      priorValue: kpis.priorYear?.totalTON ?? null,
    },
    {
      name: 'Inventario Estancado',
      value: kpis.stagnantTON,
      priorValue: kpis.priorYear?.stagnantTON ?? null,
    },
  ]

  return (
    <section className="report-section">
      <h2 className="text-2xl font-bold mb-6">4. Inventario</h2>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {kpiCards.map((card) => {
          const yoyDelta = calculateYoYDelta(card.value, card.priorValue)
          return (
            <Card key={card.name}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{card.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold mb-2">{formatTON(card.value)}</div>
                <div className="space-y-1">
                  {renderDelta(yoyDelta)}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Summary Text */}
      <div className="prose prose-sm max-w-none">
        <p className="text-muted-foreground">
          El inventario total es de {formatTON(kpis.totalTON)}, distribuido en{' '}
          {formatTON(kpis.plantTON)} en planta y {formatTON(kpis.fiscalTON)} en almacen fiscal.
          {kpis.stagnantTON > 0 && (
            <> Se detectaron {formatTON(kpis.stagnantTON)} de inventario estancado (ancho mayor a 200mm).</>
          )}
        </p>
      </div>
    </section>
  )
}
