'use client'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { MonthlyPL } from '@/lib/sales/types'
import { formatCurrencyMillion, formatPercentage } from '@/lib/charts/formatters'

interface PLTableProps {
  data: {
    actual: MonthlyPL | null
    budget: MonthlyPL | null
    priorYear: MonthlyPL | null
  }
  view: string
}

export function PLTable({ data, view }: PLTableProps) {
  const { actual, budget, priorYear } = data

  // Direction-aware delta coloring
  const isExpenseRow = (row: string) => ['cogs', 'opex'].includes(row)
  const deltaColor = (value: number | null, isExpense: boolean) => {
    if (value === null) return 'text-muted-foreground'
    if (isExpense) {
      // For expenses: lower is better (green if negative delta, red if positive)
      return value <= 0 ? 'text-green-600' : 'text-red-600'
    } else {
      // For revenue/profit: higher is better (green if positive delta, red if negative)
      return value >= 0 ? 'text-green-600' : 'text-red-600'
    }
  }

  // Calculate delta
  const calcDelta = (act: number | null, ref: number | null) => {
    if (act === null || ref === null) return null
    return act - ref
  }

  // Format value
  const fmt = (value: number | null, isPercent = false) => {
    if (value === null) return '—'
    return isPercent ? formatPercentage(value) : formatCurrencyMillion(value)
  }

  // Column headers (change based on view)
  const headers = view === 'ytd'
    ? ['Concepto', 'Real YTD', 'Ppto YTD', 'Delta', 'AA YTD', 'Delta']
    : ['Concepto', 'Real', 'Presupuesto', 'Delta', 'Año Anterior', 'Delta']

  return (
    <div className="mb-12 overflow-x-auto">
      <h2 className="text-xl font-bold mb-4">Estado de Resultados</h2>
      <Table>
        <TableHeader>
          <TableRow>
            {headers.map((h, idx) => (
              <TableHead
                key={idx}
                className={idx === 0 ? '' : 'text-right'}
              >
                {h}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {/* Ventas Netas */}
          <TableRow>
            <TableCell className="font-medium">Ventas Netas</TableCell>
            <TableCell className="text-right">{fmt(actual?.revenue || null)}</TableCell>
            <TableCell className="text-right">{fmt(budget?.revenue || null)}</TableCell>
            <TableCell className={`text-right ${deltaColor(calcDelta(actual?.revenue || null, budget?.revenue || null), false)}`}>
              {fmt(calcDelta(actual?.revenue || null, budget?.revenue || null))}
            </TableCell>
            <TableCell className="text-right">{fmt(priorYear?.revenue || null)}</TableCell>
            <TableCell className={`text-right ${deltaColor(calcDelta(actual?.revenue || null, priorYear?.revenue || null), false)}`}>
              {fmt(calcDelta(actual?.revenue || null, priorYear?.revenue || null))}
            </TableCell>
          </TableRow>

          {/* Costo de Ventas */}
          <TableRow>
            <TableCell className="font-medium">Costo de Ventas</TableCell>
            <TableCell className="text-right">{fmt(actual?.cogs || null)}</TableCell>
            <TableCell className="text-right">{fmt(budget?.cogs || null)}</TableCell>
            <TableCell className={`text-right ${deltaColor(calcDelta(actual?.cogs || null, budget?.cogs || null), true)}`}>
              {fmt(calcDelta(actual?.cogs || null, budget?.cogs || null))}
            </TableCell>
            <TableCell className="text-right">{fmt(priorYear?.cogs || null)}</TableCell>
            <TableCell className={`text-right ${deltaColor(calcDelta(actual?.cogs || null, priorYear?.cogs || null), true)}`}>
              {fmt(calcDelta(actual?.cogs || null, priorYear?.cogs || null))}
            </TableCell>
          </TableRow>

          {/* Separator */}
          <TableRow className="border-t-2">
            <TableCell colSpan={6}></TableCell>
          </TableRow>

          {/* Utilidad Bruta */}
          <TableRow>
            <TableCell className="font-semibold">Utilidad Bruta</TableCell>
            <TableCell className="text-right font-semibold">{fmt(actual?.gross_profit || null)}</TableCell>
            <TableCell className="text-right font-semibold">{fmt(budget?.gross_profit || null)}</TableCell>
            <TableCell className={`text-right font-semibold ${deltaColor(calcDelta(actual?.gross_profit || null, budget?.gross_profit || null), false)}`}>
              {fmt(calcDelta(actual?.gross_profit || null, budget?.gross_profit || null))}
            </TableCell>
            <TableCell className="text-right font-semibold">{fmt(priorYear?.gross_profit || null)}</TableCell>
            <TableCell className={`text-right font-semibold ${deltaColor(calcDelta(actual?.gross_profit || null, priorYear?.gross_profit || null), false)}`}>
              {fmt(calcDelta(actual?.gross_profit || null, priorYear?.gross_profit || null))}
            </TableCell>
          </TableRow>

          {/* Margen Bruto % */}
          <TableRow>
            <TableCell className="font-medium italic">Margen Bruto %</TableCell>
            <TableCell className="text-right italic">{fmt(actual?.gross_margin_pct || null, true)}</TableCell>
            <TableCell className="text-right italic">{fmt(budget?.gross_margin_pct || null, true)}</TableCell>
            <TableCell className={`text-right italic ${deltaColor(calcDelta(actual?.gross_margin_pct || null, budget?.gross_margin_pct || null), false)}`}>
              {fmt(calcDelta(actual?.gross_margin_pct || null, budget?.gross_margin_pct || null), true)}
            </TableCell>
            <TableCell className="text-right italic">{fmt(priorYear?.gross_margin_pct || null, true)}</TableCell>
            <TableCell className={`text-right italic ${deltaColor(calcDelta(actual?.gross_margin_pct || null, priorYear?.gross_margin_pct || null), false)}`}>
              {fmt(calcDelta(actual?.gross_margin_pct || null, priorYear?.gross_margin_pct || null), true)}
            </TableCell>
          </TableRow>

          {/* Separator */}
          <TableRow className="border-t-2">
            <TableCell colSpan={6}></TableCell>
          </TableRow>

          {/* Gastos Operativos */}
          <TableRow>
            <TableCell className="font-medium">Gastos Operativos</TableCell>
            <TableCell className="text-right">{fmt(actual?.opex || null)}</TableCell>
            <TableCell className="text-right">{fmt(budget?.opex || null)}</TableCell>
            <TableCell className={`text-right ${deltaColor(calcDelta(actual?.opex || null, budget?.opex || null), true)}`}>
              {fmt(calcDelta(actual?.opex || null, budget?.opex || null))}
            </TableCell>
            <TableCell className="text-right">{fmt(priorYear?.opex || null)}</TableCell>
            <TableCell className={`text-right ${deltaColor(calcDelta(actual?.opex || null, priorYear?.opex || null), true)}`}>
              {fmt(calcDelta(actual?.opex || null, priorYear?.opex || null))}
            </TableCell>
          </TableRow>

          {/* Separator */}
          <TableRow className="border-t-2">
            <TableCell colSpan={6}></TableCell>
          </TableRow>

          {/* Utilidad Operativa */}
          <TableRow>
            <TableCell className="font-semibold">Utilidad Operativa</TableCell>
            <TableCell className="text-right font-semibold">{fmt(actual?.operating_income || null)}</TableCell>
            <TableCell className="text-right font-semibold">{fmt(budget?.operating_income || null)}</TableCell>
            <TableCell className={`text-right font-semibold ${deltaColor(calcDelta(actual?.operating_income || null, budget?.operating_income || null), false)}`}>
              {fmt(calcDelta(actual?.operating_income || null, budget?.operating_income || null))}
            </TableCell>
            <TableCell className="text-right font-semibold">{fmt(priorYear?.operating_income || null)}</TableCell>
            <TableCell className={`text-right font-semibold ${deltaColor(calcDelta(actual?.operating_income || null, priorYear?.operating_income || null), false)}`}>
              {fmt(calcDelta(actual?.operating_income || null, priorYear?.operating_income || null))}
            </TableCell>
          </TableRow>

          {/* Margen Operativo % */}
          <TableRow>
            <TableCell className="font-medium italic">Margen Operativo %</TableCell>
            <TableCell className="text-right italic">{fmt(actual?.operating_margin_pct || null, true)}</TableCell>
            <TableCell className="text-right italic">{fmt(budget?.operating_margin_pct || null, true)}</TableCell>
            <TableCell className={`text-right italic ${deltaColor(calcDelta(actual?.operating_margin_pct || null, budget?.operating_margin_pct || null), false)}`}>
              {fmt(calcDelta(actual?.operating_margin_pct || null, budget?.operating_margin_pct || null), true)}
            </TableCell>
            <TableCell className="text-right italic">{fmt(priorYear?.operating_margin_pct || null, true)}</TableCell>
            <TableCell className={`text-right italic ${deltaColor(calcDelta(actual?.operating_margin_pct || null, priorYear?.operating_margin_pct || null), false)}`}>
              {fmt(calcDelta(actual?.operating_margin_pct || null, priorYear?.operating_margin_pct || null), true)}
            </TableCell>
          </TableRow>

          {/* Separator */}
          <TableRow className="border-t-2">
            <TableCell colSpan={6}></TableCell>
          </TableRow>

          {/* EBITDA */}
          <TableRow>
            <TableCell className="font-semibold">EBITDA</TableCell>
            <TableCell className="text-right font-semibold">{fmt(actual?.ebitda || null)}</TableCell>
            <TableCell className="text-right font-semibold">{fmt(budget?.ebitda || null)}</TableCell>
            <TableCell className={`text-right font-semibold ${deltaColor(calcDelta(actual?.ebitda || null, budget?.ebitda || null), false)}`}>
              {fmt(calcDelta(actual?.ebitda || null, budget?.ebitda || null))}
            </TableCell>
            <TableCell className="text-right font-semibold">{fmt(priorYear?.ebitda || null)}</TableCell>
            <TableCell className={`text-right font-semibold ${deltaColor(calcDelta(actual?.ebitda || null, priorYear?.ebitda || null), false)}`}>
              {fmt(calcDelta(actual?.ebitda || null, priorYear?.ebitda || null))}
            </TableCell>
          </TableRow>

          {/* Margen EBITDA % */}
          <TableRow>
            <TableCell className="font-medium italic">Margen EBITDA %</TableCell>
            <TableCell className="text-right italic">{fmt(actual?.ebitda_margin_pct || null, true)}</TableCell>
            <TableCell className="text-right italic">{fmt(budget?.ebitda_margin_pct || null, true)}</TableCell>
            <TableCell className={`text-right italic ${deltaColor(calcDelta(actual?.ebitda_margin_pct || null, budget?.ebitda_margin_pct || null), false)}`}>
              {fmt(calcDelta(actual?.ebitda_margin_pct || null, budget?.ebitda_margin_pct || null), true)}
            </TableCell>
            <TableCell className="text-right italic">{fmt(priorYear?.ebitda_margin_pct || null, true)}</TableCell>
            <TableCell className={`text-right italic ${deltaColor(calcDelta(actual?.ebitda_margin_pct || null, priorYear?.ebitda_margin_pct || null), false)}`}>
              {fmt(calcDelta(actual?.ebitda_margin_pct || null, priorYear?.ebitda_margin_pct || null), true)}
            </TableCell>
          </TableRow>

          {/* Separator */}
          <TableRow className="border-t-2">
            <TableCell colSpan={6}></TableCell>
          </TableRow>

          {/* Resultado Financiero */}
          <TableRow>
            <TableCell className="font-medium">Resultado Financiero</TableCell>
            <TableCell className="text-right">{fmt(actual?.financial_result || null)}</TableCell>
            <TableCell className="text-right">{fmt(budget?.financial_result || null)}</TableCell>
            <TableCell className={`text-right ${deltaColor(calcDelta(actual?.financial_result || null, budget?.financial_result || null), false)}`}>
              {fmt(calcDelta(actual?.financial_result || null, budget?.financial_result || null))}
            </TableCell>
            <TableCell className="text-right">{fmt(priorYear?.financial_result || null)}</TableCell>
            <TableCell className={`text-right ${deltaColor(calcDelta(actual?.financial_result || null, priorYear?.financial_result || null), false)}`}>
              {fmt(calcDelta(actual?.financial_result || null, priorYear?.financial_result || null))}
            </TableCell>
          </TableRow>

          {/* Separator */}
          <TableRow className="border-t-2">
            <TableCell colSpan={6}></TableCell>
          </TableRow>

          {/* Utilidad Neta */}
          <TableRow>
            <TableCell className="font-bold text-lg">Utilidad Neta</TableCell>
            <TableCell className="text-right font-bold text-lg">{fmt(actual?.net_income || null)}</TableCell>
            <TableCell className="text-right font-bold text-lg">{fmt(budget?.net_income || null)}</TableCell>
            <TableCell className={`text-right font-bold text-lg ${deltaColor(calcDelta(actual?.net_income || null, budget?.net_income || null), false)}`}>
              {fmt(calcDelta(actual?.net_income || null, budget?.net_income || null))}
            </TableCell>
            <TableCell className="text-right font-bold text-lg">{fmt(priorYear?.net_income || null)}</TableCell>
            <TableCell className={`text-right font-bold text-lg ${deltaColor(calcDelta(actual?.net_income || null, priorYear?.net_income || null), false)}`}>
              {fmt(calcDelta(actual?.net_income || null, priorYear?.net_income || null))}
            </TableCell>
          </TableRow>

          {/* Margen Neto % */}
          <TableRow>
            <TableCell className="font-medium italic">Margen Neto %</TableCell>
            <TableCell className="text-right italic">{fmt(actual?.net_margin_pct || null, true)}</TableCell>
            <TableCell className="text-right italic">{fmt(budget?.net_margin_pct || null, true)}</TableCell>
            <TableCell className={`text-right italic ${deltaColor(calcDelta(actual?.net_margin_pct || null, budget?.net_margin_pct || null), false)}`}>
              {fmt(calcDelta(actual?.net_margin_pct || null, budget?.net_margin_pct || null), true)}
            </TableCell>
            <TableCell className="text-right italic">{fmt(priorYear?.net_margin_pct || null, true)}</TableCell>
            <TableCell className={`text-right italic ${deltaColor(calcDelta(actual?.net_margin_pct || null, priorYear?.net_margin_pct || null), false)}`}>
              {fmt(calcDelta(actual?.net_margin_pct || null, priorYear?.net_margin_pct || null), true)}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  )
}
