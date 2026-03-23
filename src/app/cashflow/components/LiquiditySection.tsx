'use client'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import type { LiquiditySeriesPoint } from '@/lib/cashflow/types'
import { CHART_COLORS } from '@/lib/charts/colors'
import { formatCurrency } from '@/lib/charts/formatters'

interface LiquiditySectionProps {
  liquiditySeries: LiquiditySeriesPoint[]
}

export function LiquiditySection({ liquiditySeries }: LiquiditySectionProps) {
  // Transform series data for full trend chart (12-month rolling)
  const trendData = liquiditySeries.map((point) => ({
    label: point.label,
    razonCirculante: point.razonCirculante,
    pruebaAcida: point.pruebaAcida,
    capitalDeTrabajo: point.capitalDeTrabajo / 1_000_000,
  }))

  return (
    <div className="mb-12">
      <h2 className="text-xl font-bold mb-4">Tendencia de Liquidez (12 Meses)</h2>

      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={trendData}>
          <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} />
          <XAxis
            dataKey="label"
            tick={{ fill: CHART_COLORS.axis }}
            tickLine={{ stroke: CHART_COLORS.axis }}
          />
          <YAxis
            yAxisId="left"
            label={{ value: 'Ratio', angle: -90, position: 'insideLeft' }}
            tick={{ fill: CHART_COLORS.axis }}
            tickLine={{ stroke: CHART_COLORS.axis }}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            label={{ value: 'Capital (M)', angle: 90, position: 'insideRight' }}
            tick={{ fill: CHART_COLORS.axis }}
            tickLine={{ stroke: CHART_COLORS.axis }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
            }}
            formatter={(value: any, name: any) => {
              if (name === 'Capital de Trabajo') {
                return `${formatCurrency((value as number) * 1_000_000)}`
              }
              return (value as number).toFixed(2)
            }}
          />
          <Legend wrapperStyle={{ paddingTop: '20px' }} iconType="line" />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="razonCirculante"
            name="Razon Circulante"
            stroke={CHART_COLORS.actual}
            strokeWidth={2}
            dot={{ r: 3 }}
          />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="pruebaAcida"
            name="Prueba Acida"
            stroke={CHART_COLORS.operating}
            strokeWidth={2}
            dot={{ r: 3 }}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="capitalDeTrabajo"
            name="Capital de Trabajo"
            stroke={CHART_COLORS.ebitda}
            strokeWidth={2}
            dot={{ r: 3 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
