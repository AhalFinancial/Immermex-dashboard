'use client'

// Client Monthly Chart: Stacked bars by familia for selected client + prior year column

import { useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LabelList } from 'recharts'
import { getSpanishMonthAbbr, formatWeight, formatWeightCompact } from '@/lib/charts/formatters'
import { CHART_COLORS } from '@/lib/charts/colors'

interface ClientMonthlyChartProps {
  data: Array<{ month: number; familia: string; tons: number }>
  priorYearData?: Array<{ month: number; tons: number }>
  clientName: string
}

const FAMILIA_COLORS = [
  '#3b82f6', // blue-500
  '#22c55e', // green-500
  '#f59e0b', // amber-500
  '#8b5cf6', // violet-500
  '#06b6d4', // cyan-500
  '#ec4899', // pink-500
  '#84cc16', // lime-500
  '#f97316', // orange-500
  '#6366f1', // indigo-500
  '#14b8a6', // teal-500
]

export function ClientMonthlyChart({ data, priorYearData, clientName }: ClientMonthlyChartProps) {
  const familiaValues = useMemo(() => {
    return Array.from(new Set(data.map((d) => d.familia))).sort()
  }, [data])

  const chartData = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, i) => i + 1)

    return months.map((month) => {
      const monthData: Record<string, number | string> = {
        month,
        month_name: getSpanishMonthAbbr(month),
      }

      for (const familia of familiaValues) {
        const entry = data.find((d) => d.month === month && d.familia === familia)
        monthData[familia] = entry ? entry.tons : 0
      }

      // Compute stacked total for label
      let stackTotal = 0
      for (const familia of familiaValues) {
        stackTotal += (monthData[familia] as number) || 0
      }
      monthData['_total'] = stackTotal

      // Add prior year total
      const pyEntry = priorYearData?.find((d) => d.month === month)
      monthData['Año Anterior'] = pyEntry ? pyEntry.tons : 0

      return monthData
    })
  }, [data, familiaValues, priorYearData])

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
          formatter={(value: any, name: any) => [formatWeight(typeof value === 'number' ? value : 0), String(name)]}
          contentStyle={{
            backgroundColor: 'rgba(255, 255, 255, 0.96)',
            border: '1px solid #e2e8f0',
            borderRadius: '6px',
          }}
        />
        <Legend />
        {familiaValues.map((familia, index) => (
          <Bar
            key={familia}
            dataKey={familia}
            stackId="current"
            fill={FAMILIA_COLORS[index % FAMILIA_COLORS.length]}
          >
            {index === familiaValues.length - 1 && (
              <LabelList content={renderStackLabel} position="top" />
            )}
          </Bar>
        ))}
        <Bar
          dataKey="Año Anterior"
          fill={CHART_COLORS.prior_year || '#94a3b8'}
          opacity={0.6}
        >
          <LabelList content={renderPYLabel} position="top" />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
