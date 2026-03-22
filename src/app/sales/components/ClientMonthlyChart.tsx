'use client'

// Client Monthly Chart: Stacked bars by familia for selected client

import { useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { getSpanishMonthAbbr, formatWeight } from '@/lib/charts/formatters'
import { CHART_COLORS } from '@/lib/charts/colors'

interface ClientMonthlyChartProps {
  data: Array<{ month: number; familia: string; tons: number }>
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

export function ClientMonthlyChart({ data, clientName }: ClientMonthlyChartProps) {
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

      return monthData
    })
  }, [data, familiaValues])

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
            stackId="a"
            fill={FAMILIA_COLORS[index % FAMILIA_COLORS.length]}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  )
}
