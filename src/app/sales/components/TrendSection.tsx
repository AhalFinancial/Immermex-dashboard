'use client'

import {
  AreaChart,
  Area,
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
  formatPercentage,
  formatNumber,
  getSpanishMonthAbbr,
} from '@/lib/charts/formatters'

interface TrendSectionProps {
  title: string
  data: MonthlyMetric[] | Array<{ month_name: string; [key: string]: number | string | null }>
  yAxisLabel: string
  valueUnit: 'currency' | 'percentage' | 'number'
  series?: Array<{ key: string; name: string; color: string }>
}

export function TrendSection({
  title,
  data,
  yAxisLabel,
  valueUnit,
  series,
}: TrendSectionProps) {
  // Format value based on unit type
  const formatValue = (value: number) => {
    if (valueUnit === 'currency') return formatCurrency(value)
    if (valueUnit === 'percentage') return formatPercentage(value)
    return formatNumber(value)
  }

  // Check if single-series mode (MonthlyMetric[])
  const isSingleSeries = !series

  // Transform data for Recharts
  const chartData = isSingleSeries
    ? (data as MonthlyMetric[]).map((item) => ({
        month: getSpanishMonthAbbr(item.month),
        actual: item.actual,
        budget: item.budget,
      }))
    : (data as Array<{ month_name: string; [key: string]: number | string | null }>).map((item) => {
        const { month_name, ...rest } = item
        return {
          month: month_name as string,
          ...rest,
        }
      })

  return (
    <div className="mb-12">
      <h2 className="text-xl font-bold mb-4">{title}</h2>
      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={chartData}>
          <defs>
            {isSingleSeries && (
              <>
                <linearGradient id="actualGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={CHART_COLORS.actual} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={CHART_COLORS.actual} stopOpacity={0} />
                </linearGradient>
              </>
            )}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} />
          <XAxis
            dataKey="month"
            tick={{ fill: CHART_COLORS.axis }}
            tickLine={{ stroke: CHART_COLORS.axis }}
          />
          <YAxis
            domain={['auto', 'auto']}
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
          <Legend wrapperStyle={{ paddingTop: '20px' }} iconType="line" />

          {isSingleSeries ? (
            <>
              <Area
                type="monotone"
                dataKey="actual"
                name="Actual"
                stroke={CHART_COLORS.actual}
                strokeWidth={2}
                fill="url(#actualGradient)"
              />
              <Line
                type="monotone"
                dataKey="budget"
                name="Presupuesto"
                stroke={CHART_COLORS.budget}
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
              />
            </>
          ) : (
            <>
              {series!.map((s) => (
                <Line
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.name}
                  stroke={s.color}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              ))}
            </>
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
