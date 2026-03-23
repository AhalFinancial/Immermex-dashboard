'use client'

import { useMemo } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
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
    // Shorten label for X axis: "Ene 2025" → "Ene 25"
    shortLabel: point.label.replace(/\s20(\d{2})/, " '$1"),
    razonEndeudamiento: point.razonEndeudamiento,
    apalancamiento: point.apalancamiento,
    apalancamientoConCosto: point.apalancamientoConCosto,
    coberturaIntereses: point.coberturaIntereses,
    deudaEBITDA: point.deudaEBITDA,
    capitalTrabajoRatio: point.capitalTrabajoRatio,
    capitalTrabajoNeto: point.capitalTrabajoNeto / 1_000_000,
  }))

  // Compute Y-axis domain from all ratios EXCEPT deudaEBITDA
  // so that extreme Deuda/EBITDA values don't collapse the chart
  const { yMin, yMax } = useMemo(() => {
    const ratioKeys = ['razonEndeudamiento', 'apalancamiento', 'apalancamientoConCosto', 'coberturaIntereses', 'capitalTrabajoRatio'] as const
    let min = Infinity
    let max = -Infinity
    for (const d of chartData) {
      for (const k of ratioKeys) {
        const v = d[k]
        if (v < min) min = v
        if (v > max) max = v
      }
    }
    if (!isFinite(min)) min = 0
    if (!isFinite(max)) max = 1
    const pad = (max - min) * 0.15 || 0.1
    return {
      yMin: Math.max(0, Math.floor((min - pad) * 10) / 10),
      yMax: Math.ceil((max + pad) * 10) / 10,
    }
  }, [chartData])

  return (
    <ResponsiveContainer width="100%" height={370}>
      <LineChart data={chartData} margin={{ left: 5, right: 10, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} />
        <XAxis
          dataKey="shortLabel"
          tick={{ fill: CHART_COLORS.axis, fontSize: 10 }}
          tickLine={{ stroke: CHART_COLORS.axis }}
          angle={-35}
          textAnchor="end"
          height={50}
          interval={0}
        />
        <YAxis
          yAxisId="left"
          domain={[yMin, yMax]}
          allowDataOverflow
          label={{ value: 'Ratio', angle: -90, position: 'insideLeft', style: { fontSize: 11 } }}
          tick={{ fill: CHART_COLORS.axis, fontSize: 10 }}
          tickLine={{ stroke: CHART_COLORS.axis }}
          tickCount={6}
        />
        <YAxis
          yAxisId="right"
          orientation="right"
          label={{ value: 'Cap. Trabajo (M)', angle: 90, position: 'insideRight', style: { fontSize: 11 } }}
          tick={{ fill: CHART_COLORS.axis, fontSize: 10 }}
          tickLine={{ stroke: CHART_COLORS.axis }}
          tickCount={6}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'white',
            border: '1px solid #e2e8f0',
            borderRadius: '6px',
            fontSize: '11px',
          }}
          labelFormatter={(label) => {
            // Find the full label from chartData
            const pt = chartData.find(d => d.shortLabel === label)
            return pt?.label ?? label
          }}
          formatter={(value: any, name: any) => {
            if (name === 'Cap. Trabajo (M)') {
              return `${formatCurrency((value as number) * 1_000_000)}`
            }
            const v = value as number
            if (name === 'Deuda/EBITDA' && v > yMax) {
              return `${v.toFixed(1)}x (fuera de escala)`
            }
            return v.toFixed(2)
          }}
        />
        <Legend
          wrapperStyle={{ paddingTop: '10px', fontSize: '11px' }}
          iconType="line"
        />
        {/* Reference line at zero */}
        <ReferenceLine yAxisId="left" y={0} stroke="#94a3b8" strokeWidth={0.5} />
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
          dataKey="apalancamientoConCosto"
          name="Apal. con Costo"
          stroke="#ef4444"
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
          strokeDasharray="6 3"
        />
        <Line
          yAxisId="left"
          type="monotone"
          dataKey="capitalTrabajoRatio"
          name="Cap. Trabajo %"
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
