'use client'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import type { SolvencySeriesPoint } from '@/lib/capital/types'
import { CHART_COLORS } from '@/lib/charts/colors'
import { formatCurrency } from '@/lib/charts/formatters'

interface SolvencyTrendSectionProps {
  series: SolvencySeriesPoint[]
}

export function SolvencyTrendSection({ series }: SolvencyTrendSectionProps) {
  const chartData = series.map((point) => ({
    label: point.label,
    razonEndeudamiento: point.razonEndeudamiento,
    apalancamiento: point.apalancamiento,
    coberturaIntereses: point.coberturaIntereses,
    deudaEBITDA: point.deudaEBITDA,
    capitalTrabajoRatio: point.capitalTrabajoRatio,
    capitalTrabajoNeto: point.capitalTrabajoNeto / 1_000_000, // Convert to millions
  }))

  return (
    <ResponsiveContainer width="100%" height={350}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} />
        <XAxis
          dataKey="label"
          tick={{ fill: CHART_COLORS.axis }}
          tickLine={{ stroke: CHART_COLORS.axis }}
        />
        <YAxis
          yAxisId="left"
          label={{ value: 'Ratio', angle: -90, position: 'insideLeft' }}
          tick={{ fill: CHART_COLORS.axis }}
          tickLine={{ stroke: CHART_COLORS.axis }}
        />
        <YAxis
          yAxisId="right"
          orientation="right"
          label={{ value: 'Capital (M)', angle: 90, position: 'insideRight' }}
          tick={{ fill: CHART_COLORS.axis }}
          tickLine={{ stroke: CHART_COLORS.axis }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'white',
            border: '1px solid #e2e8f0',
            borderRadius: '6px',
          }}
          formatter={(value: any, name: any) => {
            if (name === 'Cap. Trabajo (M)') {
              return `${formatCurrency((value as number) * 1_000_000)}`
            }
            return (value as number).toFixed(2)
          }}
        />
        <Legend wrapperStyle={{ paddingTop: '20px' }} iconType="line" />
        <Line
          yAxisId="left"
          type="monotone"
          dataKey="razonEndeudamiento"
          name="Endeudamiento"
          stroke="#3b82f6"
          strokeWidth={2}
          dot={{ r: 3 }}
        />
        <Line
          yAxisId="left"
          type="monotone"
          dataKey="apalancamiento"
          name="Apalancamiento"
          stroke="#f59e0b"
          strokeWidth={2}
          dot={{ r: 3 }}
        />
        <Line
          yAxisId="left"
          type="monotone"
          dataKey="coberturaIntereses"
          name="Cobertura Int."
          stroke="#8b5cf6"
          strokeWidth={2}
          dot={{ r: 3 }}
        />
        <Line
          yAxisId="left"
          type="monotone"
          dataKey="deudaEBITDA"
          name="Deuda/EBITDA"
          stroke="#06b6d4"
          strokeWidth={2}
          dot={{ r: 3 }}
        />
        <Line
          yAxisId="left"
          type="monotone"
          dataKey="capitalTrabajoRatio"
          name="Cap. Trabajo"
          stroke="#22c55e"
          strokeWidth={2}
          dot={{ r: 3 }}
        />
        <Line
          yAxisId="right"
          type="monotone"
          dataKey="capitalTrabajoNeto"
          name="Cap. Trabajo (M)"
          stroke="#94a3b8"
          strokeWidth={2}
          dot={{ r: 3 }}
          strokeDasharray="5 5"
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
