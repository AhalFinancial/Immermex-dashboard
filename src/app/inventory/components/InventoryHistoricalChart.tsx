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
} from 'recharts'
import { CHART_COLORS } from '@/lib/charts/colors'
import { formatNumber } from '@/lib/charts/formatters'
import type { InventoryHistoricalPoint } from '@/lib/inventory/types'

interface InventoryHistoricalChartProps {
  data: InventoryHistoricalPoint[]
}

const COLORS = {
  planta: '#3b82f6',   // blue-500 for Planta
  fiscal: '#10b981',   // emerald-500 for Fiscal
} as const

export function InventoryHistoricalChart({ data }: InventoryHistoricalChartProps) {
  // Transform data for stacked bar chart
  const chartData = data.map(point => ({
    label: point.monthLabel,
    Planta: point.plantTon,
    Fiscal: point.fiscalTon,
  }))

  return (
    <div className="mb-12">
      <h2 className="text-xl font-bold mb-4">Inventario Ultimos 6 Meses (TON)</h2>
      <ResponsiveContainer width="100%" height={400}>
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} />
          <XAxis
            dataKey="label"
            tick={{ fill: CHART_COLORS.axis }}
            tickLine={{ stroke: CHART_COLORS.axis }}
          />
          <YAxis
            tick={{ fill: CHART_COLORS.axis }}
            tickLine={{ stroke: CHART_COLORS.axis }}
            tickFormatter={(value) => `${formatNumber(value)} TON`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
            }}
            formatter={(value: any, name: any) => [
              `${formatNumber(value as number)} TON`,
              String(name)
            ]}
          />
          <Legend wrapperStyle={{ paddingTop: '20px' }} iconType="rect" />
          <Bar
            dataKey="Planta"
            stackId="inventory"
            fill={COLORS.planta}
            radius={[0, 0, 0, 0]}
          />
          <Bar
            dataKey="Fiscal"
            stackId="inventory"
            fill={COLORS.fiscal}
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
