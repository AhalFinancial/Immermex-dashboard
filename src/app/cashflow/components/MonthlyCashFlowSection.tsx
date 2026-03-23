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
  ReferenceLine,
  Cell,
} from 'recharts'
import type { CashFlowData } from '@/lib/cashflow/types'
import { CHART_COLORS } from '@/lib/charts/colors'
import { formatCurrencyMillion, getSpanishMonthAbbr } from '@/lib/charts/formatters'

interface MonthlyCashFlowSectionProps {
  cashFlowSeries: CashFlowData[]
  priorYearCashFlowSeries: CashFlowData[]
  currentMonth: number
}

const COLORS = {
  operating: '#3b82f6',       // blue-500
  investing: '#f59e0b',       // amber-500
  financing: '#8b5cf6',       // violet-500
  // Prior year: muted grey tones for clear contrast
  priorOperating: '#9ca3af',  // gray-400
  priorInvesting: '#b0b0b0',  // gray-350
  priorFinancing: '#d1d5db',  // gray-300
} as const

export function MonthlyCashFlowSection({
  cashFlowSeries,
  priorYearCashFlowSeries,
  currentMonth,
}: MonthlyCashFlowSectionProps) {
  const currentByMonth = new Map(cashFlowSeries.map((cf) => [cf.month, cf]))
  const priorByMonth = new Map(priorYearCashFlowSeries.map((cf) => [cf.month, cf]))

  const chartData = Array.from({ length: 12 }, (_, i) => {
    const m = i + 1
    const cur = currentByMonth.get(m)
    const pri = priorByMonth.get(m)
    return {
      monthNum: m,
      month: getSpanishMonthAbbr(m),
      operating: cur ? cur.operatingCashFlow : null,
      investing: cur ? cur.investingCashFlow : null,
      financing: cur ? cur.financingCashFlow : null,
      priorOperating: pri ? pri.operatingCashFlow : null,
      priorInvesting: pri ? pri.investingCashFlow : null,
      priorFinancing: pri ? pri.financingCashFlow : null,
    }
  })

  // Compute Y-axis domain from current year data only (ignore prior year outliers)
  const currentYearValues = chartData.flatMap(d => [d.operating, d.investing, d.financing].filter(v => v !== null) as number[])
  // For stacked bars, compute per-month stacked totals (positive and negative separately)
  const stackedRanges = chartData.map(d => {
    const vals = [d.operating ?? 0, d.investing ?? 0, d.financing ?? 0]
    const pos = vals.filter(v => v > 0).reduce((s, v) => s + v, 0)
    const neg = vals.filter(v => v < 0).reduce((s, v) => s + v, 0)
    return { pos, neg }
  })
  const yMax = Math.max(...stackedRanges.map(r => r.pos), 0)
  const yMin = Math.min(...stackedRanges.map(r => r.neg), 0)
  const padding = (yMax - yMin) * 0.1
  const yDomain: [number, number] = [Math.floor(yMin - padding), Math.ceil(yMax + padding)]

  // Custom x-axis tick with current month highlight
  const CustomTick = (props: any) => {
    const { x, y, payload } = props
    const entry = chartData.find(d => d.month === payload.value)
    const isCurrent = entry?.monthNum === currentMonth

    return (
      <g transform={`translate(${x},${y})`}>
        {isCurrent && (
          <rect
            x={-16}
            y={2}
            width={32}
            height={16}
            rx={3}
            fill="#3b82f6"
            opacity={0.15}
          />
        )}
        <text
          x={0}
          y={12}
          textAnchor="middle"
          fill={isCurrent ? '#3b82f6' : CHART_COLORS.axis}
          fontSize={11}
          fontWeight={isCurrent ? 700 : 400}
        >
          {payload.value}
        </text>
      </g>
    )
  }

  return (
    <div className="mb-8">
      <h2 className="text-xl font-bold mb-4">Flujo de Efectivo Mensual</h2>

      <ResponsiveContainer width="100%" height={400}>
        <BarChart data={chartData} barGap={2} barCategoryGap="20%" margin={{ left: 20, right: 10, top: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} />
          <XAxis
            dataKey="month"
            tick={<CustomTick />}
            tickLine={{ stroke: CHART_COLORS.axis }}
            interval={0}
          />
          <YAxis
            tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
            tickLine={{ stroke: CHART_COLORS.axis }}
            tickFormatter={(value) => formatCurrencyMillion(value)}
            width={70}
            domain={yDomain}
            allowDataOverflow
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
              fontSize: 12,
            }}
            formatter={(value: unknown, name) => {
              if (typeof name !== 'string') return ['--', '']
              const labels: Record<string, string> = {
                operating: 'Operacion',
                investing: 'Inversion',
                financing: 'Financiamiento',
                priorOperating: 'Operacion (AA)',
                priorInvesting: 'Inversion (AA)',
                priorFinancing: 'Financiam. (AA)',
              }
              return [formatCurrencyMillion(value as number), labels[name] || name]
            }}
          />
          <Legend
            wrapperStyle={{ paddingTop: '12px', fontSize: 11 }}
            iconType="rect"
            formatter={(value: string) => {
              const labels: Record<string, string> = {
                operating: 'Operacion',
                investing: 'Inversion',
                financing: 'Financiamiento',
                priorOperating: 'Operacion (AA)',
                priorInvesting: 'Inversion (AA)',
                priorFinancing: 'Financiam. (AA)',
              }
              return labels[value] || value
            }}
          />
          <ReferenceLine y={0} stroke={CHART_COLORS.axis} strokeWidth={1} />

          {/* Current year stack — solid colors */}
          <Bar dataKey="operating" stackId="current" fill={COLORS.operating} />
          <Bar dataKey="investing" stackId="current" fill={COLORS.investing} />
          <Bar dataKey="financing" stackId="current" fill={COLORS.financing} radius={[3, 3, 0, 0]} />

          {/* Prior year stack — muted grey tones */}
          <Bar dataKey="priorOperating" stackId="prior" fill={COLORS.priorOperating} />
          <Bar dataKey="priorInvesting" stackId="prior" fill={COLORS.priorInvesting} />
          <Bar dataKey="priorFinancing" stackId="prior" fill={COLORS.priorFinancing} radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
