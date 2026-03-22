'use client'

// Client Monthly Chart: Stacked bars by ancho for selected client

import { useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { getSpanishMonthAbbr, formatWeight } from '@/lib/charts/formatters'
import { CHART_COLORS } from '@/lib/charts/colors'

interface ClientMonthlyChartProps {
  data: Array<{ month: number; ancho: string; tons: number }>
  clientName: string
}

// Color palette for up to 10 ancho values (distinct colors)
const ANCHO_COLORS = [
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
  // Transform data: pivot from array to records keyed by month with ancho values as properties
  const chartData = useMemo(() => {
    // Get all unique ancho values
    const anchoValues = Array.from(new Set(data.map((d) => d.ancho))).sort()

    // Build array of months 1-12
    const months = Array.from({ length: 12 }, (_, i) => i + 1)

    return months.map((month) => {
      const monthData: Record<string, number | string> = {
        month,
        month_name: getSpanishMonthAbbr(month),
      }

      // Add each ancho as a property
      for (const ancho of anchoValues) {
        const entry = data.find((d) => d.month === month && d.ancho === ancho)
        monthData[ancho] = entry ? entry.tons : 0
      }

      return monthData
    })
  }, [data])

  // Get unique ancho values for Bar components
  const anchoValues = useMemo(() => {
    return Array.from(new Set(data.map((d) => d.ancho))).sort()
  }, [data])

  return (
    <div className="space-y-3">
      <h3 className="text-lg font-semibold">Ventas Mensuales: {clientName}</h3>
      <ResponsiveContainer width="100%" height={400}>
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
              const anchoName = name ? String(name) : 'N/A'
              return [formatWeight(tons), `Ancho: ${anchoName}`]
            }}
            contentStyle={{
              backgroundColor: 'rgba(255, 255, 255, 0.96)',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
            }}
          />
          <Legend />
          {anchoValues.map((ancho, index) => (
            <Bar
              key={ancho}
              dataKey={ancho}
              stackId="a"
              fill={ANCHO_COLORS[index % ANCHO_COLORS.length]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
