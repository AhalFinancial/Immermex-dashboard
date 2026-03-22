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
  Cell,
} from 'recharts'
import { CHART_COLORS } from '@/lib/charts/colors'
import { formatCurrencyMillion, formatCurrency } from '@/lib/charts/formatters'

interface CapitalComparisonBarsProps {
  currentData: {
    totalAssets: number
    totalLiabilities: number
    equity: number
  }
  priorYearData: {
    totalAssets: number
    totalLiabilities: number
    equity: number
  } | null
}

export function CapitalComparisonBars({
  currentData,
  priorYearData,
}: CapitalComparisonBarsProps) {
  // Build chart data with grouped bars
  const chartData = [
    {
      category: 'Activo Total',
      actual: currentData.totalAssets,
      prior_year: priorYearData?.totalAssets || null,
    },
    {
      category: 'Pasivo Total',
      actual: currentData.totalLiabilities,
      prior_year: priorYearData?.totalLiabilities || null,
    },
    {
      category: 'Capital Contable',
      actual: currentData.equity,
      prior_year: priorYearData?.equity || null,
    },
  ]

  return (
    <div className="mb-12">
      <h2 className="text-xl font-bold mb-4">Comparacion: Real vs Ano Anterior</h2>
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
            tickFormatter={formatCurrencyMillion}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
            }}
            formatter={(value: unknown) => formatCurrency(value as number)}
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
