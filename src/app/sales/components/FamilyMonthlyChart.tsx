'use client'

// Family Monthly Chart: Stacked bars by client for selected family (current + prior year)

import { useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LabelList } from 'recharts'
import { getSpanishMonthAbbr, formatWeight, formatWeightCompact } from '@/lib/charts/formatters'
import { CHART_COLORS } from '@/lib/charts/colors'

interface FamilyMonthlyChartProps {
  data: Array<{ month: number; client: string; tons: number; priorYearTons: number }>
  familyName: string
}

// Color palette for up to 8 clients (distinct colors)
const CLIENT_COLORS = [
  '#3b82f6', // blue-500
  '#22c55e', // green-500
  '#f59e0b', // amber-500
  '#8b5cf6', // violet-500
  '#06b6d4', // cyan-500
  '#ec4899', // pink-500
  '#84cc16', // lime-500
  '#f97316', // orange-500
]

export function FamilyMonthlyChart({ data, familyName }: FamilyMonthlyChartProps) {
  // Transform data: pivot from array to records keyed by month with client values as properties
  const chartData = useMemo(() => {
    // Get all unique client values
    const clientValues = Array.from(new Set(data.map((d) => d.client))).sort()

    // Build array of months 1-12
    const months = Array.from({ length: 12 }, (_, i) => i + 1)

    return months.map((month) => {
      const monthData: Record<string, number | string> = {
        month,
        month_name: getSpanishMonthAbbr(month),
      }

      // Add each client as a property (current year)
      for (const client of clientValues) {
        const entry = data.find((d) => d.month === month && d.client === client)
        monthData[client] = entry ? entry.tons : 0
      }

      // Compute stacked total for label
      let stackTotal = 0
      for (const client of clientValues) {
        stackTotal += (monthData[client] as number) || 0
      }
      monthData['_total'] = stackTotal

      // Add total prior year for this month (all clients combined)
      const priorYearTotal = data
        .filter((d) => d.month === month)
        .reduce((sum, d) => sum + d.priorYearTons, 0)
      monthData['prior_year_total'] = priorYearTotal

      return monthData
    })
  }, [data])

  // Get unique client values for Bar components
  const clientValues = useMemo(() => {
    return Array.from(new Set(data.map((d) => d.client))).sort()
  }, [data])

  const renderStackLabel = (props: any) => {
    const { x, y, width, index } = props
    const total = chartData[index]?.['_total'] as number
    if (!total) return null
    return (
      <text x={x + width / 2} y={y - 4} textAnchor="middle" fontSize={11} fill="#334155">
        {formatWeightCompact(total)}
      </text>
    )
  }

  const renderPYLabel = (props: any) => {
    const { x, y, width, value } = props
    if (!value) return null
    return (
      <text x={x + width / 2} y={y - 4} textAnchor="middle" fontSize={11} fill="#64748b">
        {formatWeightCompact(value as number)}
      </text>
    )
  }

  return (
    <div>
      <ResponsiveContainer width="100%" height={380}>
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} />
          <XAxis
            dataKey="month_name"
            stroke={CHART_COLORS.axis}
            tick={{ fontSize: 12 }}
          />
          <YAxis
            stroke={CHART_COLORS.axis}
            tick={{ fontSize: 12 }}
            label={{ value: 'TON', angle: -90, position: 'insideLeft' }}
          />
          <Tooltip
            formatter={(value: any, name: any) => {
              const tons = typeof value === 'number' ? value : 0
              const labelName = name ? String(name) : 'N/A'
              if (labelName === 'prior_year_total') {
                return [formatWeight(tons), 'Año Anterior (Total)']
              }
              return [formatWeight(tons), labelName]
            }}
            contentStyle={{
              backgroundColor: 'rgba(255, 255, 255, 0.96)',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
            }}
          />
          <Legend />
          {clientValues.map((client, index) => (
            <Bar
              key={client}
              dataKey={client}
              stackId="current"
              fill={CLIENT_COLORS[index % CLIENT_COLORS.length]}
            >
              {index === clientValues.length - 1 && (
                <LabelList content={renderStackLabel} position="top" />
              )}
            </Bar>
          ))}
          <Bar
            dataKey="prior_year_total"
            fill={CHART_COLORS.prior_year}
            opacity={0.7}
          >
            <LabelList content={renderPYLabel} position="top" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
