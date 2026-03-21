'use client'

import type { BalanceSheetData } from '@/lib/capital/types'
import { formatCurrency } from '@/lib/charts/formatters'

interface BalanceSheetTableProps {
  data: BalanceSheetData
}

/** Row types for styling differentiation */
type RowKind = 'header' | 'item' | 'subtotal' | 'total'

interface TableRow {
  label: string
  kind: RowKind
  current: number | null
  priorYear: number | null
}

function buildRows(data: BalanceSheetData): TableRow[] {
  return [
    // ACTIVO
    { label: 'ACTIVO', kind: 'header', current: null, priorYear: null },
    {
      label: 'Activo Circulante',
      kind: 'item',
      current: data.current.activoCirculante,
      priorYear: data.priorYear?.activoCirculante ?? null,
    },
    {
      label: 'Activo Fijo',
      kind: 'item',
      current: data.current.activoFijo,
      priorYear: data.priorYear?.activoFijo ?? null,
    },
    {
      label: 'Total Activo',
      kind: 'subtotal',
      current: data.current.totalActivo,
      priorYear: data.priorYear?.totalActivo ?? null,
    },

    // PASIVO
    { label: 'PASIVO', kind: 'header', current: null, priorYear: null },
    {
      label: 'Pasivo Corto Plazo',
      kind: 'item',
      current: data.current.pasivoCortoplazo,
      priorYear: data.priorYear?.pasivoCortoplazo ?? null,
    },
    {
      label: 'Pasivo Largo Plazo',
      kind: 'item',
      current: data.current.pasivoLargoplazo,
      priorYear: data.priorYear?.pasivoLargoplazo ?? null,
    },
    {
      label: 'Total Pasivo',
      kind: 'subtotal',
      current: data.current.totalPasivo,
      priorYear: data.priorYear?.totalPasivo ?? null,
    },

    // CAPITAL
    { label: 'CAPITAL', kind: 'header', current: null, priorYear: null },
    {
      label: 'Capital Contable',
      kind: 'item',
      current: data.current.capital,
      priorYear: data.priorYear?.capital ?? null,
    },

    // TOTAL
    {
      label: 'PASIVO + CAPITAL',
      kind: 'total',
      current: data.current.totalPasivoCapital,
      priorYear: data.priorYear
        ? (data.priorYear.totalPasivo ?? 0) + (data.priorYear.capital ?? 0)
        : null,
    },
  ]
}

export function BalanceSheetTable({ data }: BalanceSheetTableProps) {
  const rows = buildRows(data)

  return (
    <div className="overflow-x-auto border rounded-lg">
      <table className="w-full text-xs whitespace-nowrap">
        <thead>
          <tr className="border-b bg-muted/50">
            <th className="text-left py-2 px-3 font-semibold sticky left-0 bg-muted/50 min-w-[200px]">
              Concepto
            </th>
            <th className="text-right py-2 px-3 font-semibold min-w-[140px]">
              Periodo Actual
            </th>
            <th className="text-right py-2 px-3 font-semibold min-w-[140px]">
              Año Anterior
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => {
            const isHeader = row.kind === 'header'
            const isSubtotal = row.kind === 'subtotal'
            const isTotal = row.kind === 'total'

            return (
              <tr
                key={idx}
                className={`
                  border-b last:border-b-0
                  ${isHeader ? 'bg-muted/30' : ''}
                  ${isSubtotal ? 'bg-slate-100 dark:bg-slate-800 font-medium' : ''}
                  ${isTotal ? 'bg-slate-200 dark:bg-slate-700 font-bold border-t-2 border-slate-400' : ''}
                `}
              >
                <td
                  className={`py-1.5 px-3 sticky left-0 ${
                    isHeader ? 'font-semibold text-muted-foreground bg-muted/30' : ''
                  }${isSubtotal ? 'bg-slate-100 dark:bg-slate-800' : ''}${
                    isTotal ? 'bg-slate-200 dark:bg-slate-700' : ''
                  }${!isHeader && !isSubtotal && !isTotal ? 'bg-background' : ''}`}
                >
                  {row.label}
                </td>
                <td
                  className={`py-1.5 px-3 text-right tabular-nums ${
                    row.current !== null && row.current < 0 ? 'text-red-600' : ''
                  }`}
                >
                  {isHeader ? '' : row.current !== null ? formatCurrency(row.current) : '-'}
                </td>
                <td
                  className={`py-1.5 px-3 text-right tabular-nums ${
                    row.priorYear !== null && row.priorYear < 0 ? 'text-red-600' : ''
                  }`}
                >
                  {isHeader ? '' : row.priorYear !== null ? formatCurrency(row.priorYear) : '-'}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
