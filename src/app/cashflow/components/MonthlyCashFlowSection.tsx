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
} from 'recharts'
import { Card, CardContent } from '@/components/ui/card'
import type { CashFlowData } from '@/lib/cashflow/types'
import { CHART_COLORS } from '@/lib/charts/colors'
import { formatCurrency, getSpanishMonthAbbr } from '@/lib/charts/formatters'

interface MonthlyCashFlowSectionProps {
  cashFlowSeries: CashFlowData[]
  priorYearCashFlowSeries: CashFlowData[]
  currentMonth: number
}

const COLORS = {
  operating: '#3b82f6',       // blue-500
  investing: '#f59e0b',       // amber-500
  financing: '#8b5cf6',       // violet-500
  priorOperating: '#93c5fd',  // blue-300
  priorInvesting: '#fcd34d',  // amber-300
  priorFinancing: '#c4b5fd',  // violet-300
} as const

export function MonthlyCashFlowSection({
  cashFlowSeries,
  priorYearCashFlowSeries,
  currentMonth,
}: MonthlyCashFlowSectionProps) {
  // Build chart data: 12 months, with current and prior year stacked components
  const currentByMonth = new Map(cashFlowSeries.map((cf) => [cf.month, cf]))
  const priorByMonth = new Map(priorYearCashFlowSeries.map((cf) => [cf.month, cf]))

  const chartData = Array.from({ length: 12 }, (_, i) => {
    const m = i + 1
    const cur = currentByMonth.get(m)
    const pri = priorByMonth.get(m)
    return {
      month: getSpanishMonthAbbr(m),
      // Current year stacked
      operating: cur ? cur.operatingCashFlow : null,
      investing: cur ? cur.investingCashFlow : null,
      financing: cur ? cur.financingCashFlow : null,
      // Prior year stacked
      priorOperating: pri ? pri.operatingCashFlow : null,
      priorInvesting: pri ? pri.investingCashFlow : null,
      priorFinancing: pri ? pri.financingCashFlow : null,
    }
  })

  // Current month KPI cards
  const currentCF = currentByMonth.get(currentMonth)
  const kpis = currentCF
    ? [
        { label: 'Flujo Neto', value: currentCF.netCashFlow },
        { label: 'Operacion', value: currentCF.operatingCashFlow },
        { label: 'Inversion', value: currentCF.investingCashFlow },
        { label: 'Financiamiento', value: currentCF.financingCashFlow },
      ]
    : []

  return (
    <div className="mb-12">
      <h2 className="text-xl font-bold mb-4">Flujo de Efectivo Mensual</h2>

      {/* KPI cards for current month */}
      {kpis.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {kpis.map((kpi) => (
            <Card key={kpi.label} className="p-3">
              <CardContent className="p-0">
                <div className="text-xs text-muted-foreground">{kpi.label}</div>
                <div
                  className={`text-lg font-bold tabular-nums ${
                    kpi.value < 0 ? 'text-red-600' : ''
                  }`}
                >
                  {formatCurrency(kpi.value)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Stacked bar chart */}
      <ResponsiveContainer width="100%" height={400}>
        <BarChart data={chartData} barGap={2} barCategoryGap="20%">
          <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} />
          <XAxis
            dataKey="month"
            tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
            tickLine={{ stroke: CHART_COLORS.axis }}
            interval={0}
          />
          <YAxis
            tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
            tickLine={{ stroke: CHART_COLORS.axis }}
            tickFormatter={(value) =>
              new Intl.NumberFormat('es-MX', {
                notation: 'compact',
                compactDisplay: 'short',
              }).format(value)
            }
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
                priorOperating: 'Operacion (Ant)',
                priorInvesting: 'Inversion (Ant)',
                priorFinancing: 'Financiamiento (Ant)',
              }
              return [formatCurrency(value as number), labels[name] || name]
            }}
          />
          <Legend
            wrapperStyle={{ paddingTop: '12px', fontSize: 12 }}
            iconType="rect"
            formatter={(value: string) => {
              const labels: Record<string, string> = {
                operating: 'Operacion',
                investing: 'Inversion',
                financing: 'Financiamiento',
                priorOperating: 'Operacion (Ant)',
                priorInvesting: 'Inversion (Ant)',
                priorFinancing: 'Financiamiento (Ant)',
              }
              return labels[value] || value
            }}
          />
          <ReferenceLine y={0} stroke={CHART_COLORS.axis} strokeWidth={1} />

          {/* Current year stack */}
          <Bar dataKey="operating" stackId="current" fill={COLORS.operating} />
          <Bar dataKey="investing" stackId="current" fill={COLORS.investing} />
          <Bar dataKey="financing" stackId="current" fill={COLORS.financing} radius={[3, 3, 0, 0]} />

          {/* Prior year stack */}
          <Bar dataKey="priorOperating" stackId="prior" fill={COLORS.priorOperating} />
          <Bar dataKey="priorInvesting" stackId="prior" fill={COLORS.priorInvesting} />
          <Bar dataKey="priorFinancing" stackId="prior" fill={COLORS.priorFinancing} radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
