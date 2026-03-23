'use client'

import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import type { MonthlyMetric } from '@/lib/sales/types'
import { CHART_COLORS } from '@/lib/charts/colors'
import {
  formatCurrency,
  formatWeight,
  formatNumber,
  formatPercentage,
  getSpanishMonthAbbr,
  formatCurrencyMillion,
  formatBarLabel,
} from '@/lib/charts/formatters'

interface ComboChartProps {
  title: string
  data: MonthlyMetric[]
  yAxisLabel: string
  valueUnit: 'currency' | 'weight' | 'number' | 'percentage'
  view: 'mensual' | 'ytd'
  showBudget?: boolean
}

export function ComboChart({
  title,
  data,
  yAxisLabel,
  valueUnit,
  view,
  showBudget = true,
}: ComboChartProps) {
  // Transform MonthlyMetric[] to Recharts format
  const chartData = data.map((item, index) => {
    const base = {
      month: getSpanishMonthAbbr(item.month),
      actual: item.actual,
      prior_year: item.prior_year,
      budget: item.budget,
    }

    // Compute YTD cumulative if view is 'ytd'
    if (view === 'ytd') {
      const ytd_actual = data
        .slice(0, index + 1)
        .reduce((sum, m) => sum + (m.actual ?? 0), 0)
      const ytd_budget = data
        .slice(0, index + 1)
        .reduce((sum, m) => sum + (m.budget ?? 0), 0)

      return {
        ...base,
        ytd_actual,
        ytd_budget,
      }
    }

    return base
  })

  // Format value based on unit type
  const formatValue = (value: number) => {
    if (valueUnit === 'currency') return formatCurrencyMillion(value)
    if (valueUnit === 'weight') return formatWeight(value)
    if (valueUnit === 'percentage') return formatPercentage(value)
    return formatNumber(value)
  }

  const formatTooltipValue = (value: number) => {
    if (valueUnit === 'currency') return formatCurrency(value)
    if (valueUnit === 'weight') return formatWeight(value)
    if (valueUnit === 'percentage') return formatPercentage(value)
    return formatNumber(value)
  }

  return (
    <div className="mb-12">
      <h2 className="text-xl font-bold mb-4">{title}</h2>
      <ResponsiveContainer width="100%" height={400}>
        <ComposedChart data={chartData}>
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
            tickFormatter={formatValue}
            domain={(() => {
              // Y-axis domain based on actual + budget only (prior year excluded
              // so outlier prior-year values don't compress the useful range)
              const vals = chartData.flatMap(d => [d.actual, d.budget].filter((v): v is number => v != null))
              if (vals.length === 0) return ['auto', 'auto'] as const
              const min = Math.min(...vals)
              const max = Math.max(...vals)
              const pad = (max - min) * 0.1 || Math.abs(max) * 0.1 || 1
              return [Math.floor(min - pad), Math.ceil(max + pad)] as const
            })()}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
            }}
            formatter={(value: unknown) => formatTooltipValue(value as number)}
          />
          <Legend wrapperStyle={{ paddingTop: '20px' }} iconType="rect" />

          {/* Grouped bars */}
          <Bar
            dataKey="actual"
            name="Actual"
            fill={CHART_COLORS.actual}
            radius={[4, 4, 0, 0]}
            label={{ position: 'top', fontSize: 10, fill: '#64748b', formatter: (v: any) => formatBarLabel(typeof v === 'number' ? v : 0, valueUnit) }}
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

          {/* YTD cumulative lines (only when view is 'ytd') */}
          {view === 'ytd' && (
            <>
              <Line
                type="monotone"
                dataKey="ytd_actual"
                name="YTD Actual"
                stroke={CHART_COLORS.actual}
                strokeWidth={3}
                dot={{ r: 4 }}
              />
              {showBudget && (
                <Line
                  type="monotone"
                  dataKey="ytd_budget"
                  name="YTD Presupuesto"
                  stroke={CHART_COLORS.budget}
                  strokeWidth={3}
                  strokeDasharray="5 5"
                  dot={{ r: 4 }}
                />
              )}
            </>
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
