'use client'

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Rectangle,
} from 'recharts'
import type { CashFlowData } from '@/lib/cashflow/types'
import { transformToWaterfall } from '@/lib/cashflow/calculations'
import { formatCurrency, formatNumber } from '@/lib/charts/formatters'
import { CHART_COLORS } from '@/lib/charts/colors'

interface WaterfallSectionProps {
  cashFlow: CashFlowData | null
}

export function WaterfallSection({ cashFlow }: WaterfallSectionProps) {
  if (!cashFlow) {
    return (
      <div>
        <h2 className="text-xl font-bold mb-4">Flujo de Efectivo del Mes</h2>
        <p className="text-muted-foreground">Sin datos para este periodo</p>
      </div>
    )
  }

  const waterfallData = transformToWaterfall(cashFlow)

  // Custom shape renderer for waterfall bars
  const WaterfallBar = (props: any) => {
    const { fill, x, y, width, height, payload } = props

    // Determine color based on bar type
    let barColor: string = CHART_COLORS.actual
    if (payload.type === 'positive') {
      barColor = CHART_COLORS.positive
    } else if (payload.type === 'negative') {
      barColor = CHART_COLORS.negative
    }

    return (
      <Rectangle
        x={x}
        y={y}
        width={width}
        height={height}
        fill={barColor}
        radius={[4, 4, 0, 0]}
      />
    )
  }

  return (
    <div className="mb-12">
      <h2 className="text-xl font-bold mb-4">Flujo de Efectivo del Mes</h2>

      <ResponsiveContainer width="100%" height={400}>
        <BarChart data={waterfallData}>
          <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} />
          <XAxis
            dataKey="label"
            tick={{ fill: CHART_COLORS.axis, fontSize: 12 }}
            tickLine={{ stroke: CHART_COLORS.axis }}
            angle={-45}
            textAnchor="end"
            height={120}
          />
          <YAxis
            tick={{ fill: CHART_COLORS.axis }}
            tickLine={{ stroke: CHART_COLORS.axis }}
            tickFormatter={formatNumber}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
            }}
            formatter={(value: any, name: any, props: any) => {
              const bar = props.payload
              return [
                <>
                  <div>{formatCurrency(bar.value)}</div>
                  <div className="text-xs text-muted-foreground">
                    Total: {formatCurrency(bar.end)}
                  </div>
                </>,
                bar.label
              ]
            }}
          />
          <Legend
            wrapperStyle={{ paddingTop: '20px' }}
            iconType="rect"
          />
          <Bar
            dataKey="range"
            shape={<WaterfallBar />}
          />
        </BarChart>
      </ResponsiveContainer>

      {/* Summary data row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
        <div className="p-3 border rounded">
          <div className="text-xs text-muted-foreground">Operativo</div>
          <div className="text-sm font-semibold">{formatCurrency(cashFlow.operatingCashFlow)}</div>
        </div>
        <div className="p-3 border rounded">
          <div className="text-xs text-muted-foreground">Inversion</div>
          <div className="text-sm font-semibold">{formatCurrency(cashFlow.investingCashFlow)}</div>
        </div>
        <div className="p-3 border rounded">
          <div className="text-xs text-muted-foreground">Financiamiento</div>
          <div className="text-sm font-semibold">{formatCurrency(cashFlow.financingCashFlow)}</div>
        </div>
        <div className="p-3 border rounded">
          <div className="text-xs text-muted-foreground">Flujo Neto</div>
          <div className="text-sm font-semibold">{formatCurrency(cashFlow.netCashFlow)}</div>
        </div>
      </div>
    </div>
  )
}
