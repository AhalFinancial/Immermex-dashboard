'use client'

import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import type { MonthlyMetric } from '@/lib/sales/types'
import { formatCurrencyMillion, formatPercentage, getSpanishMonthAbbr } from '@/lib/charts/formatters'
import { CHART_COLORS } from '@/lib/charts/colors'

interface GrossProfitTableProps {
  data: MonthlyMetric[]
}

export function GrossProfitTable({ data }: GrossProfitTableProps) {
  const c = 'px-1.5 py-0.5 text-[11px] leading-tight'

  const activeMonths = data.filter(m => m.actual !== null)

  // YTD totals
  const ytd = {
    actual: activeMonths.reduce((s, m) => s + (m.actual ?? 0), 0),
    budget: activeMonths.every(m => m.budget !== null)
      ? activeMonths.reduce((s, m) => s + (m.budget ?? 0), 0)
      : null,
    prior_year: activeMonths.every(m => m.prior_year !== null)
      ? activeMonths.reduce((s, m) => s + (m.prior_year ?? 0), 0)
      : null,
  }

  const deltaPct = (a: number | null, b: number | null) => {
    if (a === null || b === null || b === 0) return null
    return ((a - b) / Math.abs(b)) * 100
  }

  const deltaColor = (v: number | null) => {
    if (v === null) return ''
    return v >= 0 ? 'text-green-600' : 'text-red-600'
  }

  const fmtDelta = (v: number | null) => v !== null ? formatPercentage(v) : '—'

  type RowDef = {
    label: string
    values: (m: MonthlyMetric) => string
    ytdValue: string
    colorFn?: (m: MonthlyMetric) => string
    ytdColor?: string
  }

  const rows: RowDef[] = [
    {
      label: 'Actual',
      values: m => m.actual !== null ? formatCurrencyMillion(m.actual) : '—',
      ytdValue: formatCurrencyMillion(ytd.actual),
    },
    {
      label: 'Ppto',
      values: m => m.budget !== null ? formatCurrencyMillion(m.budget) : '—',
      ytdValue: ytd.budget !== null ? formatCurrencyMillion(ytd.budget) : '—',
    },
    {
      label: '%Δ Ppto',
      values: m => fmtDelta(deltaPct(m.actual, m.budget)),
      ytdValue: fmtDelta(deltaPct(ytd.actual, ytd.budget)),
      colorFn: m => deltaColor(deltaPct(m.actual, m.budget)),
      ytdColor: deltaColor(deltaPct(ytd.actual, ytd.budget)),
    },
    {
      label: 'AA',
      values: m => m.prior_year !== null ? formatCurrencyMillion(m.prior_year) : '—',
      ytdValue: ytd.prior_year !== null ? formatCurrencyMillion(ytd.prior_year) : '—',
    },
    {
      label: '%Δ AA',
      values: m => fmtDelta(deltaPct(m.actual, m.prior_year)),
      ytdValue: fmtDelta(deltaPct(ytd.actual, ytd.prior_year)),
      colorFn: m => deltaColor(deltaPct(m.actual, m.prior_year)),
      ytdColor: deltaColor(deltaPct(ytd.actual, ytd.prior_year)),
    },
  ]

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="h-6">
            <TableHead className={`${c} whitespace-nowrap`}></TableHead>
            {activeMonths.map(m => (
              <TableHead key={m.month} className={`text-right ${c}`}>
                {getSpanishMonthAbbr(m.month)}
              </TableHead>
            ))}
            <TableHead className={`text-right ${c} border-l border-slate-300 font-bold`}>YTD</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(row => (
            <TableRow key={row.label} className="h-6">
              <TableCell className={`font-medium whitespace-nowrap ${c}`}>{row.label}</TableCell>
              {activeMonths.map(m => (
                <TableCell
                  key={m.month}
                  className={`text-right tabular-nums ${c} ${row.colorFn ? row.colorFn(m) : ''}`}
                >
                  {row.values(m)}
                </TableCell>
              ))}
              <TableCell className={`text-right tabular-nums font-medium ${c} border-l border-slate-300 ${row.ytdColor ?? ''}`}>
                {row.ytdValue}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
