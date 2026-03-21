'use client'

import { Card, CardContent } from '@/components/ui/card'
import { formatCurrency } from '@/lib/charts/formatters'
import type { CashFlowData, LiquidityMetrics } from '@/lib/cashflow/types'

interface CashFlowSummaryProps {
  cashFlow: CashFlowData | null
  liquidity: LiquidityMetrics
}

export function CashFlowSummary({ cashFlow, liquidity }: CashFlowSummaryProps) {
  const netCashFlow = cashFlow?.netCashFlow ?? 0
  const razonCirculante = liquidity.razonCirculante
  const pruebaAcida = liquidity.pruebaAcida
  const capitalDeTrabajo = liquidity.capitalDeTrabajo
  const capitalDeTrabajoRatio = liquidity.capitalDeTrabajoRatio

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Card 1: Flujo Neto */}
      <Card className="p-4">
        <div className="text-xs text-muted-foreground mb-1">Flujo Neto</div>
        <div className="text-xl font-bold">{formatCurrency(netCashFlow)}</div>
      </Card>

      {/* Card 2: Razon Circulante */}
      <Card className="p-4">
        <div className="text-xs text-muted-foreground mb-1">Razon Circulante</div>
        <div className="text-xl font-bold">{razonCirculante.toFixed(2)}</div>
      </Card>

      {/* Card 3: Prueba Acida */}
      <Card className="p-4">
        <div className="text-xs text-muted-foreground mb-1">Prueba Acida</div>
        <div className="text-xl font-bold">{pruebaAcida.toFixed(2)}</div>
      </Card>

      {/* Card 4: Capital de Trabajo */}
      <Card className="p-4">
        <div className="text-xs text-muted-foreground mb-1">Capital de Trabajo</div>
        <div className="text-xl font-bold">{formatCurrency(capitalDeTrabajo)}</div>
        <div className="text-xs text-muted-foreground mt-1">
          {(capitalDeTrabajoRatio * 100).toFixed(1)}% de Activos
        </div>
      </Card>
    </div>
  )
}
