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
} from 'recharts'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { CashFlowMonthlyMetric } from '@/lib/cashflow/types'
import { CHART_COLORS } from '@/lib/charts/colors'
import { formatCurrency, formatPercentage, getSpanishMonthName } from '@/lib/charts/formatters'

interface MonthlyCashFlowSectionProps {
  monthlyCashFlow: CashFlowMonthlyMetric[]
  priorYearMonthlyCashFlow: CashFlowMonthlyMetric[]
}

export function MonthlyCashFlowSection({
  monthlyCashFlow,
  priorYearMonthlyCashFlow,
}: MonthlyCashFlowSectionProps) {
  // Merge current year and prior year data for chart
  const chartData = monthlyCashFlow.map((item, idx) => ({
    month: item.month_name,
    actual: item.actual,
    prior_year: priorYearMonthlyCashFlow[idx]?.actual || null,
  }))

  // Calculate delta color
  const getDeltaColor = (value: number | null) => {
    if (value === null) return CHART_COLORS.neutral
    return value >= 0 ? CHART_COLORS.positive : CHART_COLORS.negative
  }

  return (
    <div className="mb-12">
      <h2 className="text-xl font-bold mb-4">Flujo de Efectivo Mensual</h2>

      {/* Part A: Bar Chart */}
      <ResponsiveContainer width="100%" height={350}>
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} />
          <XAxis
            dataKey="month"
            tick={{ fill: CHART_COLORS.axis }}
            tickLine={{ stroke: CHART_COLORS.axis }}
          />
          <YAxis
            tick={{ fill: CHART_COLORS.axis }}
            tickLine={{ stroke: CHART_COLORS.axis }}
            tickFormatter={(value) => new Intl.NumberFormat('es-MX', {
              notation: 'compact',
              compactDisplay: 'short',
            }).format(value)}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
            }}
            formatter={(value: unknown) => formatCurrency(value as number)}
          />
          <Legend wrapperStyle={{ paddingTop: '20px' }} iconType="rect" />
          <Bar
            dataKey="actual"
            name="Actual"
            fill={CHART_COLORS.actual}
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="prior_year"
            name="Año Anterior"
            fill={CHART_COLORS.prior_year}
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>

      {/* Part B: YoY Comparison Table */}
      <div className="mt-8 overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Mes</TableHead>
              <TableHead className="text-right">Actual</TableHead>
              <TableHead className="text-right">Año Anterior</TableHead>
              <TableHead className="text-right">Variacion ($)</TableHead>
              <TableHead className="text-right">Variacion (%)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {monthlyCashFlow.map((item, idx) => {
              const priorYear = priorYearMonthlyCashFlow[idx]?.actual || null
              const deltaAbsolute = item.actual !== null && priorYear !== null
                ? item.actual - priorYear
                : null
              const deltaPercent = deltaAbsolute !== null && priorYear !== null && priorYear !== 0
                ? (deltaAbsolute / priorYear) * 100
                : null

              // Only show rows with actual data
              if (item.actual === null) return null

              return (
                <TableRow key={item.month}>
                  <TableCell className="font-medium">
                    {getSpanishMonthName(item.month)}
                  </TableCell>
                  <TableCell className="text-right">
                    {item.actual !== null ? formatCurrency(item.actual) : '—'}
                  </TableCell>
                  <TableCell className="text-right">
                    {priorYear !== null ? formatCurrency(priorYear) : '—'}
                  </TableCell>
                  <TableCell
                    className="text-right"
                    style={{ color: getDeltaColor(deltaAbsolute) }}
                  >
                    {deltaAbsolute !== null ? formatCurrency(deltaAbsolute) : '—'}
                  </TableCell>
                  <TableCell
                    className="text-right"
                    style={{ color: getDeltaColor(deltaPercent) }}
                  >
                    {deltaPercent !== null ? formatPercentage(deltaPercent) : '—'}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
