'use client'

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Rectangle,
} from 'recharts'
import type { CashFlowData } from '@/lib/cashflow/types'
import { transformToWaterfall } from '@/lib/cashflow/calculations'
import { formatCurrencyMillion } from '@/lib/charts/formatters'
import { CHART_COLORS } from '@/lib/charts/colors'

interface WaterfallSectionProps {
  cashFlow: CashFlowData | null
}

/** Short labels for x-axis to avoid clipping */
const SHORT_LABELS: Record<string, string> = {
  'Utilidad Neta': 'Util. Neta',
  'Cuentas por Cobrar': 'CxC',
  'Inventario': 'Inventario',
  'Proveedores': 'Proveed.',
  'Acreedores Div.': 'Acreed.',
  'Fiscal Neto': 'Fiscal',
  'Otros Ajustes CT': 'Otros CT',
  'Inversion': 'Inversion',
  'Deuda Financiera': 'Deuda Fin.',
  'Proveedores LP': 'Prov. LP',
  'Flujo Neto de Efectivo': 'Flujo Neto',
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

  const waterfallData = transformToWaterfall(cashFlow).map(bar => ({
    ...bar,
    shortLabel: SHORT_LABELS[bar.label] || bar.label,
  }))

  const WaterfallBar = (props: any) => {
    const { x, y, width, height, payload } = props

    // Color based on sign: green positive, red negative, blue total
    let barColor: string
    if (payload.type === 'total') {
      barColor = payload.value >= 0 ? CHART_COLORS.positive : CHART_COLORS.negative
    } else if (payload.type === 'positive') {
      barColor = CHART_COLORS.positive
    } else {
      barColor = CHART_COLORS.negative
    }

    return (
      <Rectangle
        x={x}
        y={y}
        width={width}
        height={height}
        fill={barColor}
        radius={[3, 3, 0, 0]}
      />
    )
  }

  return (
    <div className="mb-8">
      <h2 className="text-xl font-bold mb-4">Flujo de Efectivo del Mes</h2>

      <ResponsiveContainer width="100%" height={350}>
        <BarChart data={waterfallData} margin={{ left: 20, right: 10, top: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} />
          <XAxis
            dataKey="shortLabel"
            tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
            tickLine={{ stroke: CHART_COLORS.axis }}
            interval={0}
          />
          <YAxis
            tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
            tickLine={{ stroke: CHART_COLORS.axis }}
            tickFormatter={(value) => formatCurrencyMillion(value)}
            width={70}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
              fontSize: 12,
            }}
            formatter={(_value: any, _name: any, props: any) => {
              const bar = props.payload
              return [formatCurrencyMillion(bar.value), bar.label]
            }}
          />
          <ReferenceLine y={0} stroke={CHART_COLORS.axis} strokeWidth={1} />
          <Bar dataKey="range" shape={<WaterfallBar />} legendType="none" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
