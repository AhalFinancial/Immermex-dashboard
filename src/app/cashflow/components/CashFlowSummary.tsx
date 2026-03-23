'use client'

import { Card, CardContent } from '@/components/ui/card'
import {
  LineChart,
  Line,
  ResponsiveContainer,
} from 'recharts'
import { formatCurrencyMillion } from '@/lib/charts/formatters'
import type { CashFlowData, LiquidityMetrics, LiquiditySeriesPoint } from '@/lib/cashflow/types'
import { CHART_COLORS } from '@/lib/charts/colors'

interface CashFlowSummaryProps {
  cashFlow: CashFlowData | null
  liquidity: LiquidityMetrics
  liquiditySeries: LiquiditySeriesPoint[]
}

export function CashFlowSummary({ cashFlow, liquidity, liquiditySeries }: CashFlowSummaryProps) {
  const netCashFlow = cashFlow?.netCashFlow ?? 0

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <Card className="px-3 py-2">
        <div className="text-[11px] text-muted-foreground">Flujo Neto</div>
        <div className="text-base font-bold">{formatCurrencyMillion(netCashFlow)}</div>
      </Card>
      <Card className="px-3 py-2">
        <div className="text-[11px] text-muted-foreground">Razon Circulante</div>
        <div className="text-base font-bold">{liquidity.razonCirculante.toFixed(2)}</div>
        <div aria-hidden="true">
          <ResponsiveContainer width={80} height={24}>
            <LineChart data={liquiditySeries}>
              <Line type="monotone" dataKey="razonCirculante" stroke={CHART_COLORS.actual} strokeWidth={1.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card className="px-3 py-2">
        <div className="text-[11px] text-muted-foreground">Prueba Acida</div>
        <div className="text-base font-bold">{liquidity.pruebaAcida.toFixed(2)}</div>
        <div aria-hidden="true">
          <ResponsiveContainer width={80} height={24}>
            <LineChart data={liquiditySeries}>
              <Line type="monotone" dataKey="pruebaAcida" stroke={CHART_COLORS.actual} strokeWidth={1.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card className="px-3 py-2">
        <div className="text-[11px] text-muted-foreground">Capital de Trabajo</div>
        <div className="text-base font-bold">
          {formatCurrencyMillion(liquidity.capitalDeTrabajo)}
          <span className="text-[10px] font-normal text-muted-foreground ml-1">
            ({(liquidity.capitalDeTrabajoRatio * 100).toFixed(1)}%)
          </span>
        </div>
        <div aria-hidden="true">
          <ResponsiveContainer width={80} height={24}>
            <LineChart data={liquiditySeries}>
              <Line type="monotone" dataKey="capitalDeTrabajo" stroke={CHART_COLORS.actual} strokeWidth={1.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  )
}
