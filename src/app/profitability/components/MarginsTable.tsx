'use client'

import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import type { MonthlyMetric } from '@/lib/sales/types'
import { formatPercentage, getSpanishMonthAbbr } from '@/lib/charts/formatters'

interface MarginsTableProps {
  grossMargin: MonthlyMetric[]
  operatingMargin: MonthlyMetric[]
  ebitdaMargin: MonthlyMetric[]
  netMargin: MonthlyMetric[]
}

export function MarginsTable({ grossMargin, operatingMargin, ebitdaMargin, netMargin }: MarginsTableProps) {
  const c = 'px-1.5 py-0.5 text-[11px] leading-tight'

  const valColor = (v: number | null) => {
    if (v === null) return ''
    if (v >= 25) return 'text-green-600'
    if (v >= 10) return ''
    if (v >= 0) return 'text-amber-600'
    return 'text-red-600'
  }

  // Only show months that have data
  const activeMonths = grossMargin.filter(m => m.actual !== null)

  const rows = [
    { label: 'Bruto', data: grossMargin },
    { label: 'Operativo', data: operatingMargin },
    { label: 'EBITDA', data: ebitdaMargin },
    { label: 'Neto', data: netMargin },
  ]

  return (
    <div className="overflow-x-auto mb-8">
      <h3 className="text-sm font-semibold mb-2 text-slate-700">Margenes Mensuales (%)</h3>
      <Table>
        <TableHeader>
          <TableRow className="h-6">
            <TableHead className={`${c} whitespace-nowrap`}>Margen</TableHead>
            {activeMonths.map(m => (
              <TableHead key={m.month} className={`text-right ${c}`}>
                {getSpanishMonthAbbr(m.month)}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(row => (
            <TableRow key={row.label} className="h-6">
              <TableCell className={`font-medium whitespace-nowrap ${c}`}>{row.label}</TableCell>
              {activeMonths.map(m => {
                const item = row.data.find(d => d.month === m.month)
                const val = item?.actual ?? null
                return (
                  <TableCell key={m.month} className={`text-right tabular-nums font-medium ${c} ${valColor(val)}`}>
                    {val !== null ? formatPercentage(val) : '—'}
                  </TableCell>
                )
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
