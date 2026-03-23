'use client'

import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import type { MonthlyPL } from '@/lib/sales/types'
import { formatCurrencyMillion, formatPercentage } from '@/lib/charts/formatters'

interface PLTableProps {
  actualSeries: MonthlyPL[]
  budgetSeries: MonthlyPL[]
  priorYearSeries: MonthlyPL[]
  year: number
  currentMonth: number
}

interface PLLine {
  label: string
  getter: (pl: MonthlyPL) => number
  isPercent?: boolean
  isExpense?: boolean
  kind: 'item' | 'subtotal' | 'total' | 'margin'
}

const PL_LINES: PLLine[] = [
  { label: 'Ventas Netas', getter: pl => pl.revenue, kind: 'item' },
  { label: 'Costo de Ventas', getter: pl => pl.cogs, isExpense: true, kind: 'item' },
  { label: 'Utilidad Bruta', getter: pl => pl.gross_profit, kind: 'subtotal' },
  { label: 'Margen Bruto %', getter: pl => pl.gross_margin_pct, isPercent: true, kind: 'margin' },
  { label: 'Gastos Operativos', getter: pl => pl.opex, isExpense: true, kind: 'item' },
  { label: 'Utilidad Operativa', getter: pl => pl.operating_income, kind: 'subtotal' },
  { label: 'Margen Operativo %', getter: pl => pl.operating_margin_pct, isPercent: true, kind: 'margin' },
  { label: 'EBITDA', getter: pl => pl.ebitda, kind: 'subtotal' },
  { label: 'Margen EBITDA %', getter: pl => pl.ebitda_margin_pct, isPercent: true, kind: 'margin' },
  { label: 'Resultado Financiero', getter: pl => -pl.financial_result, isExpense: true, kind: 'item' },
  { label: 'Utilidad Neta', getter: pl => pl.net_income, kind: 'total' },
  { label: 'Margen Neto %', getter: pl => pl.net_margin_pct, isPercent: true, kind: 'margin' },
]

function aggregateYTD(series: MonthlyPL[]): MonthlyPL | null {
  if (series.length === 0) return null
  const ytd: MonthlyPL = {
    month: 0, revenue: 0, cogs: 0, gross_profit: 0, gross_margin_pct: 0,
    opex: 0, operating_income: 0, operating_margin_pct: 0,
    ebitda: 0, ebitda_margin_pct: 0,
    financial_result: 0, net_income: 0, net_margin_pct: 0,
  }
  for (const pl of series) {
    ytd.revenue += pl.revenue; ytd.cogs += pl.cogs
    ytd.gross_profit += pl.gross_profit; ytd.opex += pl.opex
    ytd.operating_income += pl.operating_income; ytd.ebitda += pl.ebitda
    ytd.financial_result += pl.financial_result; ytd.net_income += pl.net_income
  }
  if (ytd.revenue > 0) {
    ytd.gross_margin_pct = (ytd.gross_profit / ytd.revenue) * 100
    ytd.operating_margin_pct = (ytd.operating_income / ytd.revenue) * 100
    ytd.ebitda_margin_pct = (ytd.ebitda / ytd.revenue) * 100
    ytd.net_margin_pct = (ytd.net_income / ytd.revenue) * 100
  }
  return ytd
}

export function PLTable({ actualSeries, budgetSeries, priorYearSeries, year, currentMonth }: PLTableProps) {
  const actual = actualSeries.find(pl => pl.month === currentMonth) ?? null
  const budget = budgetSeries.find(pl => pl.month === currentMonth) ?? null
  const priorYear = priorYearSeries.find(pl => pl.month === currentMonth) ?? null
  const ytdActual = aggregateYTD(actualSeries)
  const ytdBudget = aggregateYTD(budgetSeries)
  const ytdPriorYear = aggregateYTD(priorYearSeries)

  const hasBudget = budget !== null || ytdBudget !== null

  const fmt = (value: number | null, isPercent: boolean) => {
    if (value === null) return '—'
    return isPercent ? formatPercentage(value) : formatCurrencyMillion(value)
  }

  const calcDeltaPct = (act: number | null, ref: number | null) => {
    if (act === null || ref === null || ref === 0) return null
    return ((act - ref) / Math.abs(ref)) * 100
  }

  const deltaColor = (value: number | null, isExpense: boolean) => {
    if (value === null) return ''
    if (isExpense) return value <= 0 ? 'text-green-600' : 'text-red-600'
    return value >= 0 ? 'text-green-600' : 'text-red-600'
  }

  const renderDelta = (delta: number | null, isPercent: boolean) => {
    if (delta === null) return '—'
    if (isPercent) return `${delta >= 0 ? '+' : ''}${delta.toFixed(1)}pp`
    return formatPercentage(delta)
  }

  const c = 'px-1.5 py-0.5 text-[11px] leading-tight'
  const bgtCols = hasBudget ? 2 : 0

  function renderCells(
    act: MonthlyPL | null, bgt: MonthlyPL | null, py: MonthlyPL | null,
    line: PLLine, borderLeft = false,
  ) {
    const actVal = act ? line.getter(act) : null
    const bgtVal = bgt ? line.getter(bgt) : null
    const pyVal = py ? line.getter(py) : null
    const bgtDelta = line.isPercent
      ? (actVal !== null && bgtVal !== null ? actVal - bgtVal : null)
      : calcDeltaPct(actVal, bgtVal)
    const pyDelta = line.isPercent
      ? (actVal !== null && pyVal !== null ? actVal - pyVal : null)
      : calcDeltaPct(actVal, pyVal)
    const bl = borderLeft ? 'border-l-2 border-slate-300' : ''

    return (
      <>
        <TableCell className={`text-right font-medium tabular-nums ${c} ${bl}`}>
          {fmt(actVal, !!line.isPercent)}
        </TableCell>
        {hasBudget && (
          <TableCell className={`text-right tabular-nums ${c}`}>
            {fmt(bgtVal, !!line.isPercent)}
          </TableCell>
        )}
        {hasBudget && (
          <TableCell className={`text-right tabular-nums ${c} ${deltaColor(bgtDelta, !!line.isExpense)}`}>
            {renderDelta(bgtDelta, !!line.isPercent)}
          </TableCell>
        )}
        <TableCell className={`text-right tabular-nums ${c}`}>
          {fmt(pyVal, !!line.isPercent)}
        </TableCell>
        <TableCell className={`text-right tabular-nums ${c} ${deltaColor(pyDelta, !!line.isExpense)}`}>
          {renderDelta(pyDelta, !!line.isPercent)}
        </TableCell>
      </>
    )
  }

  return (
    <section>
      <h2 className="text-lg font-bold mb-2">Estado de Resultados</h2>
      <div className="overflow-x-auto">
        <Table className="w-full">
          <TableHeader>
            <TableRow className="h-6">
              <TableHead className={c} rowSpan={2}>Concepto</TableHead>
              <TableHead className={`text-center ${c} border-b-0`} colSpan={3 + bgtCols}>Mes</TableHead>
              <TableHead className={`text-center ${c} border-b-0 border-l-2 border-slate-300`} colSpan={3 + bgtCols}>YTD</TableHead>
            </TableRow>
            <TableRow className="h-6">
              <TableHead className={`text-right ${c}`}>Real</TableHead>
              {hasBudget && <TableHead className={`text-right ${c}`}>Ppto</TableHead>}
              {hasBudget && <TableHead className={`text-right ${c}`}>%Δ</TableHead>}
              <TableHead className={`text-right ${c}`}>AA</TableHead>
              <TableHead className={`text-right ${c}`}>%Δ</TableHead>
              <TableHead className={`text-right ${c} border-l-2 border-slate-300`}>Real</TableHead>
              {hasBudget && <TableHead className={`text-right ${c}`}>Ppto</TableHead>}
              {hasBudget && <TableHead className={`text-right ${c}`}>%Δ</TableHead>}
              <TableHead className={`text-right ${c}`}>AA</TableHead>
              <TableHead className={`text-right ${c}`}>%Δ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {PL_LINES.map((line) => {
              const rowClass =
                line.kind === 'total'
                  ? 'bg-slate-100 font-bold border-t'
                  : line.kind === 'subtotal'
                  ? 'bg-slate-50/70 font-semibold'
                  : line.kind === 'margin'
                  ? 'italic text-muted-foreground'
                  : ''
              return (
                <TableRow key={line.label} className={`h-6 ${rowClass}`}>
                  <TableCell className={`${c} whitespace-nowrap ${line.kind === 'margin' ? 'pl-4' : ''}`}>
                    {line.label}
                  </TableCell>
                  {renderCells(actual, budget, priorYear, line)}
                  {renderCells(ytdActual, ytdBudget, ytdPriorYear, line, true)}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </section>
  )
}
