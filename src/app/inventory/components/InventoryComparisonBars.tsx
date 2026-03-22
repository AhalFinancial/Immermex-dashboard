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
import { formatWeight, formatNumber } from '@/lib/charts/formatters'

interface InventoryComparisonBarsProps {
  currentTotals: {
    plantTon: number
    fiscalTon: number
    totalTon: number
  }
  priorYearTotals: {
    plantTon: number
    fiscalTon: number
    totalTon: number
  } | null
}

export function InventoryComparisonBars({
  currentTotals,
  priorYearTotals,
}: InventoryComparisonBarsProps) {
  // Build chart data with grouped bars
  const chartData = [
    {
      category: 'Planta',
      actual: currentTotals.plantTon,
      prior_year: priorYearTotals?.plantTon || null,
    },
    {
      category: 'Fiscal',
      actual: currentTotals.fiscalTon,
      prior_year: priorYearTotals?.fiscalTon || null,
    },
    {
      category: 'Total',
      actual: currentTotals.totalTon,
      prior_year: priorYearTotals?.totalTon || null,
    },
  ]

  return (
    <div className="mb-12">
      <h2 className="text-xl font-bold mb-4">Inventario: Real vs Ano Anterior (TON)</h2>
      <ResponsiveContainer width="100%" height={400}>
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} />
          <XAxis
            dataKey="category"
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
            formatter={(value: unknown) => formatWeight(value as number)}
          />
          <Legend wrapperStyle={{ paddingTop: '20px' }} iconType="rect" />
          <Bar
            dataKey="actual"
            name="Actual"
            fill={CHART_COLORS.actual}
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="prior_year"
            name="Año Anterior"
            fill={CHART_COLORS.prior_year}
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
