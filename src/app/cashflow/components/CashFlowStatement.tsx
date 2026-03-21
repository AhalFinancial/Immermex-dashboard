'use client'

import type { CashFlowData } from '@/lib/cashflow/types'
import { getSpanishMonthAbbr } from '@/lib/charts/formatters'

interface CashFlowStatementProps {
  cashFlows: CashFlowData[]
  year: number
}

/** Format number in thousands, or dash if zero/null. Negative shown with minus, positive without sign. */
function fmt(value: number): string {
  if (value === 0) return '-'
  const inThousands = value / 1000
  return new Intl.NumberFormat('es-MX', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(inThousands))
}

/** Row types for styling differentiation */
type RowKind = 'header' | 'item' | 'subtotal' | 'total'

interface StatementRow {
  label: string
  kind: RowKind
  values: (number | null)[] // 12 months + total
}

function buildRows(cashFlows: CashFlowData[]): StatementRow[] {
  // Build a map of month -> CashFlowData for quick lookup
  const byMonth = new Map<number, CashFlowData>()
  for (const cf of cashFlows) {
    byMonth.set(cf.month, cf)
  }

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
    // Operating Activities
    { label: 'Actividades de Operacion', kind: 'header' as RowKind, values: Array(13).fill(null) },
    { label: 'Utilidad Neta', kind: 'item' as RowKind, values: rowValues(cf => cf.netIncome) },
    { label: 'Ajustes al Capital de Trabajo:', kind: 'header' as RowKind, values: Array(13).fill(null) },
    { label: '  Cuentas por Cobrar', kind: 'item' as RowKind, values: rowValues(cf => -cf.wcAdjustments.deltaAR) },
    { label: '  Inventario', kind: 'item' as RowKind, values: rowValues(cf => -cf.wcAdjustments.deltaInventory) },
    { label: '  Cuentas por Pagar', kind: 'item' as RowKind, values: rowValues(cf => cf.wcAdjustments.deltaAP) },
    { label: 'Flujo de Operacion', kind: 'subtotal' as RowKind, values: rowValues(cf => cf.operatingCashFlow) },

    // Investing Activities
    { label: 'Actividades de Inversion', kind: 'header' as RowKind, values: Array(13).fill(null) },
    { label: 'Inversion en Activos Fijos', kind: 'item' as RowKind, values: rowValues(cf => cf.investingCashFlow) },
    { label: 'Flujo de Inversion', kind: 'subtotal' as RowKind, values: rowValues(cf => cf.investingCashFlow) },

    // Financing Activities
    { label: 'Actividades de Financiamiento', kind: 'header' as RowKind, values: Array(13).fill(null) },
    { label: 'Deuda / Financiamiento', kind: 'item' as RowKind, values: rowValues(cf => cf.financingCashFlow) },
    { label: 'Flujo de Financiamiento', kind: 'subtotal' as RowKind, values: rowValues(cf => cf.financingCashFlow) },

    // Net Cash Flow
    { label: 'Flujo Neto de Efectivo', kind: 'total' as RowKind, values: rowValues(cf => cf.netCashFlow) },
  ]
}

export function CashFlowStatement({ cashFlows, year }: CashFlowStatementProps) {
  const rows = buildRows(cashFlows)
  const months = Array.from({ length: 12 }, (_, i) => i + 1)
  // Determine which months have data
  const activeMonths = new Set(cashFlows.map(cf => cf.month))

  return (
    <section>
      <h2 className="text-lg font-semibold mb-3">
        Estado de Flujo de Efectivo {year}
        <span className="text-sm font-normal text-muted-foreground ml-2">(miles MXN)</span>
      </h2>
      <div className="overflow-x-auto border rounded-lg">
        <table className="w-full text-xs whitespace-nowrap">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="text-left py-2 px-3 font-semibold sticky left-0 bg-muted/50 min-w-[200px]">
                Concepto
              </th>
              {months.map(m => (
                <th
                  key={m}
                  className={`text-right py-2 px-2 font-semibold min-w-[72px] ${
                    !activeMonths.has(m) ? 'text-muted-foreground/40' : ''
                  }`}
                >
                  {getSpanishMonthAbbr(m)}
                </th>
              ))}
              <th className="text-right py-2 px-3 font-bold min-w-[80px] bg-muted">
                Total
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
                  {months.map((m, mi) => {
                    const val = row.values[mi]
                    if (isHeader) {
                      return <td key={m} className="py-1.5 px-2" />
                    }
                    return (
                      <td
                        key={m}
                        className={`py-1.5 px-2 text-right tabular-nums ${
                          val !== null && val < 0 ? 'text-red-600' : ''
                        }${!activeMonths.has(m) ? ' text-muted-foreground/40' : ''}`}
                      >
                        {val !== null ? fmt(val) : '-'}
                      </td>
                    )
                  })}
                  <td
                    className={`py-1.5 px-3 text-right tabular-nums font-semibold ${
                      isTotal ? 'bg-slate-200 dark:bg-slate-700' : isSubtotal ? 'bg-slate-100 dark:bg-slate-800' : 'bg-muted'
                    } ${row.values[12] !== null && row.values[12]! < 0 ? 'text-red-600' : ''}`}
                  >
                    {isHeader ? '' : row.values[12] !== null ? fmt(row.values[12]!) : '-'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
