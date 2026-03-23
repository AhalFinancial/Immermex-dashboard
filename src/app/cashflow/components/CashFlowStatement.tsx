'use client'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { CashFlowData } from '@/lib/cashflow/types'
import { getSpanishMonthAbbr, formatCurrencyMillion } from '@/lib/charts/formatters'

interface CashFlowStatementProps {
  cashFlows: CashFlowData[]
  year: number
}

function fmt(value: number): string {
  if (value === 0) return '—'
  return formatCurrencyMillion(value)
}

type RowKind = 'header' | 'item' | 'subtotal' | 'total'

interface StatementRow {
  label: string
  kind: RowKind
  values: (number | null)[]
}

function buildRows(cashFlows: CashFlowData[]): StatementRow[] {
  const byMonth = new Map<number, CashFlowData>()
  for (const cf of cashFlows) byMonth.set(cf.month, cf)

  function monthVal(month: number, getter: (cf: CashFlowData) => number): number | null {
    const cf = byMonth.get(month)
    return cf ? getter(cf) : null
  }

  function rowValues(getter: (cf: CashFlowData) => number): (number | null)[] {
    const monthly = Array.from({ length: 12 }, (_, i) => monthVal(i + 1, getter))
    const total = monthly.reduce<number>((sum, v) => sum + (v ?? 0), 0)
    return [...monthly, total]
  }

  return [
    { label: 'Actividades de Operacion', kind: 'header', values: Array(13).fill(null) },
    { label: 'Utilidad Neta', kind: 'item', values: rowValues(cf => cf.netIncome) },
    { label: 'Ajustes al Capital de Trabajo:', kind: 'header', values: Array(13).fill(null) },
    { label: '  Cuentas por Cobrar', kind: 'item', values: rowValues(cf => -cf.wcAdjustments.deltaAR) },
    { label: '  Inventario', kind: 'item', values: rowValues(cf => -cf.wcAdjustments.deltaInventory) },
    { label: '  Proveedores', kind: 'item', values: rowValues(cf => cf.wcAdjustments.deltaProveedores) },
    { label: '  Acreedores Diversos', kind: 'item', values: rowValues(cf => cf.wcAdjustments.deltaAcreedores) },
    { label: '  Credito Fiscal Neto', kind: 'item', values: rowValues(cf => -cf.wcAdjustments.deltaFiscalNeto) },
    { label: '  Otros Ajustes de CT', kind: 'item', values: rowValues(cf => cf.wcAdjustments.deltaOtherWC) },
    { label: 'Flujo de Operacion', kind: 'subtotal', values: rowValues(cf => cf.operatingCashFlow) },
    { label: 'Actividades de Inversion', kind: 'header', values: Array(13).fill(null) },
    { label: 'Inversion en Activos Fijos', kind: 'item', values: rowValues(cf => cf.investingCashFlow) },
    { label: 'Flujo de Inversion', kind: 'subtotal', values: rowValues(cf => cf.investingCashFlow) },
    { label: 'Actividades de Financiamiento', kind: 'header', values: Array(13).fill(null) },
    { label: 'Deuda Financiera', kind: 'item', values: rowValues(cf => cf.financingCashFlow) },
    { label: 'Proveedores LP', kind: 'item', values: rowValues(cf => cf.proveedoresLP) },
    { label: 'Flujo de Financiamiento', kind: 'subtotal', values: rowValues(cf => cf.financingCashFlow + cf.proveedoresLP) },
    { label: 'Flujo Neto de Efectivo', kind: 'total', values: rowValues(cf => cf.netCashFlow) },
  ]
}

const c = 'px-2 py-1 text-xs'

export function CashFlowStatement({ cashFlows, year }: CashFlowStatementProps) {
  const rows = buildRows(cashFlows)
  const months = Array.from({ length: 12 }, (_, i) => i + 1)
  const activeMonths = new Set(cashFlows.map(cf => cf.month))

  return (
    <section className="mb-8">
      <h2 className="text-xl font-bold mb-4">
        Estado de Flujo de Efectivo {year}
      </h2>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className={c}>Concepto</TableHead>
              {months.map(m => (
                <TableHead
                  key={m}
                  className={`text-right ${c} ${!activeMonths.has(m) ? 'text-muted-foreground/40' : ''}`}
                >
                  {getSpanishMonthAbbr(m)}
                </TableHead>
              ))}
              <TableHead className={`text-right ${c} border-l-2 border-slate-300 font-bold`}>
                Total
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, idx) => {
              const rowClass =
                row.kind === 'total'
                  ? 'bg-slate-100 font-bold border-t-2'
                  : row.kind === 'subtotal'
                  ? 'bg-slate-50 font-semibold'
                  : row.kind === 'header'
                  ? 'italic text-muted-foreground'
                  : ''

              return (
                <TableRow key={idx} className={rowClass}>
                  <TableCell className={`${c} whitespace-nowrap ${row.kind === 'item' ? 'pl-5' : ''}`}>
                    {row.label}
                  </TableCell>
                  {months.map((m, mi) => {
                    const val = row.values[mi]
                    if (row.kind === 'header') {
                      return <TableCell key={m} className={c} />
                    }
                    return (
                      <TableCell
                        key={m}
                        className={`text-right tabular-nums ${c} ${
                          val !== null && val < 0 ? 'text-red-600' : ''
                        }${!activeMonths.has(m) ? ' text-muted-foreground/40' : ''}`}
                      >
                        {val !== null ? fmt(val) : '—'}
                      </TableCell>
                    )
                  })}
                  <TableCell
                    className={`text-right tabular-nums font-semibold border-l-2 border-slate-300 ${c} ${
                      row.values[12] !== null && row.values[12]! < 0 ? 'text-red-600' : ''
                    }`}
                  >
                    {row.kind === 'header' ? '' : row.values[12] !== null ? fmt(row.values[12]!) : '—'}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </section>
  )
}
