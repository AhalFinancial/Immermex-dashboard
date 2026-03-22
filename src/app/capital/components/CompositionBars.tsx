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
import type { BalanceSheetData } from '@/lib/capital/types'
import { formatCurrency } from '@/lib/charts/formatters'

interface CompositionBarsProps {
  data: BalanceSheetData
}

export function CompositionBars({ data }: CompositionBarsProps) {
  const chartData = [
    {
      name: 'Activos',
      Circulante: data.current.activoCirculante,
      Fijo: data.current.activoFijo,
    },
    {
      name: 'Pasivos y Capital',
      'Pasivo CP': data.current.pasivoCortoplazo,
      'Pasivo LP': data.current.pasivoLargoplazo,
      Capital: data.current.capital,
    },
  ]

  // Calculate totals for percentage calculation
  const activoTotal = data.current.activoCirculante + data.current.activoFijo
  const pasivoCapitalTotal =
    data.current.pasivoCortoplazo + data.current.pasivoLargoplazo + data.current.capital

  return (
    <ResponsiveContainer width="100%" height={150}>
      <BarChart data={chartData} layout="vertical">
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis type="number" />
        <YAxis dataKey="name" type="category" width={120} />
        <Tooltip
          formatter={(value, name, props: any) => {
            if (typeof value !== 'number') return ['--', name]
            const rowName = props.payload.name
            const total = rowName === 'Activos' ? activoTotal : pasivoCapitalTotal
            const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : '0.0'
            return [`${formatCurrency(value)} (${percentage}%)`, name]
          }}
        />
        <Legend />
        <Bar dataKey="Circulante" stackId="a" fill="#3b82f6" />
        <Bar dataKey="Fijo" stackId="a" fill="#94a3b8" />
        <Bar dataKey="Pasivo CP" stackId="a" fill="#f59e0b" />
        <Bar dataKey="Pasivo LP" stackId="a" fill="#ef4444" />
        <Bar dataKey="Capital" stackId="a" fill="#22c55e" />
      </BarChart>
    </ResponsiveContainer>
  )
}
