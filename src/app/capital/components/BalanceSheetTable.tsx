'use client'

import type { BalanceSheetData, AccountDetail } from '@/lib/capital/types'
import { formatCurrency } from '@/lib/charts/formatters'

interface BalanceSheetTableProps {
  data: BalanceSheetData
  accounts?: AccountDetail[]
}

/** Row types for styling differentiation */
type RowKind = 'header' | 'item' | 'subaccount' | 'subtotal' | 'total'

interface TableRow {
  label: string
  code?: string
  kind: RowKind
  current: number | null
  priorYear: number | null
  indent: number
}

function buildRows(data: BalanceSheetData, accounts?: AccountDetail[]): TableRow[] {
  if (!accounts || accounts.length === 0) {
    // Fallback: show summary view
    return buildSummaryRows(data)
  }

  // Build detailed view with sub-accounts
  const rows: TableRow[] = []

  // ACTIVO Section
  rows.push({ label: 'ACTIVO', kind: 'header', current: null, priorYear: null, indent: 0 })

  // Activo Circulante (102-119)
  rows.push({ label: 'Activo Circulante', kind: 'item', current: data.current.activoCirculante, priorYear: data.priorYear?.activoCirculante ?? null, indent: 1 })
  const circulanteAccounts = accounts.filter(a => {
    const code = a.cuentaCodigo
    return code >= '102' && code <= '119'
  })
  for (const acc of circulanteAccounts) {
    rows.push({
      label: acc.cuentaNombre,
      code: acc.cuentaCodigo,
      kind: 'subaccount',
      current: acc.currentBalance,
      priorYear: acc.priorYearBalance,
      indent: 2,
    })
  }

  // Activo Fijo (120-199)
  rows.push({ label: 'Activo Fijo', kind: 'item', current: data.current.activoFijo, priorYear: data.priorYear?.activoFijo ?? null, indent: 1 })
  const fijoAccounts = accounts.filter(a => {
    const code = a.cuentaCodigo
    return code >= '120' && code <= '199'
  })
  for (const acc of fijoAccounts) {
    rows.push({
      label: acc.cuentaNombre,
      code: acc.cuentaCodigo,
      kind: 'subaccount',
      current: acc.currentBalance,
      priorYear: acc.priorYearBalance,
      indent: 2,
    })
  }

  rows.push({ label: 'Total Activo', kind: 'subtotal', current: data.current.totalActivo, priorYear: data.priorYear?.totalActivo ?? null, indent: 0 })

  // PASIVO Section
  rows.push({ label: 'PASIVO', kind: 'header', current: null, priorYear: null, indent: 0 })

  // Pasivo Corto Plazo (200-209)
  rows.push({ label: 'Pasivo Corto Plazo', kind: 'item', current: data.current.pasivoCortoplazo, priorYear: data.priorYear?.pasivoCortoplazo ?? null, indent: 1 })
  const cortoAccounts = accounts.filter(a => {
    const code = a.cuentaCodigo
    return code >= '200' && code <= '209'
  })
  for (const acc of cortoAccounts) {
    rows.push({
      label: acc.cuentaNombre,
      code: acc.cuentaCodigo,
      kind: 'subaccount',
      current: acc.currentBalance,
      priorYear: acc.priorYearBalance,
      indent: 2,
    })
  }

  // Pasivo Largo Plazo (210-299)
  rows.push({ label: 'Pasivo Largo Plazo', kind: 'item', current: data.current.pasivoLargoplazo, priorYear: data.priorYear?.pasivoLargoplazo ?? null, indent: 1 })
  const largoAccounts = accounts.filter(a => {
    const code = a.cuentaCodigo
    return code >= '210' && code <= '299'
  })
  for (const acc of largoAccounts) {
    rows.push({
      label: acc.cuentaNombre,
      code: acc.cuentaCodigo,
      kind: 'subaccount',
      current: acc.currentBalance,
      priorYear: acc.priorYearBalance,
      indent: 2,
    })
  }

  rows.push({ label: 'Total Pasivo', kind: 'subtotal', current: data.current.totalPasivo, priorYear: data.priorYear?.totalPasivo ?? null, indent: 0 })

  // CAPITAL Section
  rows.push({ label: 'CAPITAL', kind: 'header', current: null, priorYear: null, indent: 0 })
  rows.push({ label: 'Capital Contable', kind: 'item', current: data.current.capital, priorYear: data.priorYear?.capital ?? null, indent: 1 })
  const capitalAccounts = accounts.filter(a => {
    const code = a.cuentaCodigo
    return code >= '300' && code <= '399'
  })
  for (const acc of capitalAccounts) {
    rows.push({
      label: acc.cuentaNombre,
      code: acc.cuentaCodigo,
      kind: 'subaccount',
      current: acc.currentBalance,
      priorYear: acc.priorYearBalance,
      indent: 2,
    })
  }

  // TOTAL
  rows.push({
    label: 'PASIVO + CAPITAL',
    kind: 'total',
    current: data.current.totalPasivoCapital,
    priorYear: data.priorYear ? (data.priorYear.totalPasivo ?? 0) + (data.priorYear.capital ?? 0) : null,
    indent: 0,
  })

  return rows
}

function buildSummaryRows(data: BalanceSheetData): TableRow[] {
  return [
    // ACTIVO
    { label: 'ACTIVO', kind: 'header', current: null, priorYear: null, indent: 0 },
    { label: 'Activo Circulante', kind: 'item', current: data.current.activoCirculante, priorYear: data.priorYear?.activoCirculante ?? null, indent: 1 },
    { label: 'Activo Fijo', kind: 'item', current: data.current.activoFijo, priorYear: data.priorYear?.activoFijo ?? null, indent: 1 },
    { label: 'Total Activo', kind: 'subtotal', current: data.current.totalActivo, priorYear: data.priorYear?.totalActivo ?? null, indent: 0 },
    // PASIVO
    { label: 'PASIVO', kind: 'header', current: null, priorYear: null, indent: 0 },
    { label: 'Pasivo Corto Plazo', kind: 'item', current: data.current.pasivoCortoplazo, priorYear: data.priorYear?.pasivoCortoplazo ?? null, indent: 1 },
    { label: 'Pasivo Largo Plazo', kind: 'item', current: data.current.pasivoLargoplazo, priorYear: data.priorYear?.pasivoLargoplazo ?? null, indent: 1 },
    { label: 'Total Pasivo', kind: 'subtotal', current: data.current.totalPasivo, priorYear: data.priorYear?.totalPasivo ?? null, indent: 0 },
    // CAPITAL
    { label: 'CAPITAL', kind: 'header', current: null, priorYear: null, indent: 0 },
    { label: 'Capital Contable', kind: 'item', current: data.current.capital, priorYear: data.priorYear?.capital ?? null, indent: 1 },
    // TOTAL
    { label: 'PASIVO + CAPITAL', kind: 'total', current: data.current.totalPasivoCapital, priorYear: data.priorYear ? (data.priorYear.totalPasivo ?? 0) + (data.priorYear.capital ?? 0) : null, indent: 0 },
  ]
}

export function BalanceSheetTable({ data, accounts }: BalanceSheetTableProps) {
  const rows = buildRows(data, accounts)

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
            const isItem = row.kind === 'item'
            const isSubaccount = row.kind === 'subaccount'
            const isSubtotal = row.kind === 'subtotal'
            const isTotal = row.kind === 'total'

            const paddingLeft = `${0.75 + row.indent * 0.75}rem`

            return (
              <tr
                key={idx}
                className={`
                  border-b last:border-b-0
                  ${isHeader ? 'bg-muted/30' : ''}
                  ${isItem ? 'font-medium' : ''}
                  ${isSubaccount ? 'text-muted-foreground' : ''}
                  ${isSubtotal ? 'bg-slate-100 dark:bg-slate-800 font-medium' : ''}
                  ${isTotal ? 'bg-slate-200 dark:bg-slate-700 font-bold border-t-2 border-slate-400' : ''}
                `}
              >
                <td
                  style={{ paddingLeft }}
                  className={`py-1.5 pr-3 sticky left-0 ${
                    isHeader ? 'font-semibold text-muted-foreground bg-muted/30' : ''
                  }${isSubtotal ? 'bg-slate-100 dark:bg-slate-800' : ''}${
                    isTotal ? 'bg-slate-200 dark:bg-slate-700' : ''
                  }${!isHeader && !isSubtotal && !isTotal ? 'bg-background' : ''}`}
                >
                  {row.code ? `${row.code} - ${row.label}` : row.label}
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
