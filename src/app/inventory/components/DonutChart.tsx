'use client'

import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts'
import { CHART_COLORS } from '@/lib/charts/colors'

interface DonutChartProps {
  data: Array<{ name: string; value: number }>
}

// Color palette for familia segments (using CHART_COLORS values + extras)
const COLORS = [
  CHART_COLORS.actual,      // blue-500
  CHART_COLORS.budget,      // green-500
  CHART_COLORS.operating,   // amber-500
  CHART_COLORS.ebitda,      // violet-500
  CHART_COLORS.net,         // cyan-500
  '#ec4899',                // pink-500
  '#84cc16',                // lime-500
]

export function DonutChart({ data }: DonutChartProps) {
  // Format TON value with 2 decimals
  const formatTON = (value: number): string => {
    return `${new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)} TON`
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={100}
          dataKey="value"
          label={({ percent }) => percent ? `${(percent * 100).toFixed(0)}%` : ''}
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip formatter={(value) => typeof value === 'number' ? formatTON(value) : '--'} />
      </PieChart>
    </ResponsiveContainer>
  )
}
