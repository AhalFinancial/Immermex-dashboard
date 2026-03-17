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
import type { MonthlyMetric } from '@/lib/sales/types'
import { CHART_COLORS } from '@/lib/charts/colors'
import { formatCurrency, formatWeight, formatNumber, getSpanishMonthAbbr } from '@/lib/charts/formatters'

interface GroupedBarSectionProps {
  title: string
  data: MonthlyMetric[]
  yAxisLabel: string
  valueUnit: 'currency' | 'weight' | 'number'
  showBudget?: boolean
}

export function GroupedBarSection({
  title,
  data,
  yAxisLabel,
  valueUnit,
  showBudget = true,
}: GroupedBarSectionProps) {
  // Transform MonthlyMetric[] to Recharts format
  const chartData = data.map((item) => ({
    month: getSpanishMonthAbbr(item.month),
    actual: item.actual,
    prior_year: item.prior_year,
    budget: item.budget,
  }))

  // Format value based on unit type
  const formatValue = (value: number) => {
    if (valueUnit === 'currency') return formatCurrency(value)
    if (valueUnit === 'weight') return formatWeight(value)
    return formatNumber(value)
  }

  return (
    <div className="mb-12">
      <h2 className="text-xl font-bold mb-4">{title}</h2>
      <ResponsiveContainer width="100%" height={350}>
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} />
          <XAxis
            dataKey="month"
            tick={{ fill: CHART_COLORS.axis }}
            tickLine={{ stroke: CHART_COLORS.axis }}
          />
          <YAxis
            label={{ value: yAxisLabel, angle: -90, position: 'insideLeft' }}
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
            formatter={(value: unknown) => formatValue(value as number)}
          />
          <Legend
            wrapperStyle={{ paddingTop: '20px' }}
            iconType="rect"
          />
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
          {showBudget && (
            <Bar
              dataKey="budget"
              name="Presupuesto"
              fill={CHART_COLORS.budget}
              radius={[4, 4, 0, 0]}
            />
          )}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
