'use client'

import { Fragment, useState } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { LiabilityAccount } from '@/lib/capital/types'
import { formatCurrencyMillion, formatPercentage } from '@/lib/charts/formatters'

interface LiabilitiesDetailProps {
  accounts: LiabilityAccount[]
}

const MATERIALITY = 200_000

interface CategoryNode {
  label: string
  total: number
  totalPY: number | null
  children: { label: string; balance: number; balancePY: number | null }[]
  othersBalance: number
  othersPY: number | null
}

/** Map first segment to category label */
function getCategoryLabel(seg: string): string {
  const map: Record<string, string> = {
    '200': 'Proveedores',
    '201': 'Acreedores diversos',
    '202': 'Impuestos por pagar',
    '203': 'Impuestos por pagar',
    '204': 'Proveedores extranjeros',
    '205': 'Impuestos por pagar',
    '206': 'Anticipo de clientes',
    '207': 'Mercancia en transito',
    '208': 'Almacen fiscal',
    '210': 'Deuda financiera',
  }
  return map[seg] || `Pasivo ${seg}`
}

/** Check if account is a tax-related segment */
function isTaxSegment(seg: string): boolean {
  return ['202', '203', '205'].includes(seg)
}

function buildCategories(accounts: LiabilityAccount[]): CategoryNode[] {
  // Group accounts by category (merge tax segments)
  const catMap = new Map<string, CategoryNode>()

  for (const acc of accounts) {
    const seg = acc.cuentaCodigo.split('-')[0]
    // Skip parent-level accounts (XXX-000-000)
    if (acc.cuentaCodigo.endsWith('-000-000')) continue

    const catKey = isTaxSegment(seg) ? 'tax' : seg
    const catLabel = isTaxSegment(seg) ? 'Impuestos por pagar' : getCategoryLabel(seg)

    if (!catMap.has(catKey)) {
      catMap.set(catKey, { label: catLabel, total: 0, totalPY: null, children: [], othersBalance: 0, othersPY: null })
    }
    const cat = catMap.get(catKey)!
    cat.total += acc.currentBalance
    if (acc.priorYearBalance !== null) {
      cat.totalPY = (cat.totalPY ?? 0) + acc.priorYearBalance
    }

    if (Math.abs(acc.currentBalance) >= MATERIALITY) {
      cat.children.push({
        label: acc.cuentaNombre || acc.cuentaCodigo,
        balance: acc.currentBalance,
        balancePY: acc.priorYearBalance,
      })
    } else if (acc.currentBalance !== 0) {
      cat.othersBalance += acc.currentBalance
      if (acc.priorYearBalance !== null) {
        cat.othersPY = (cat.othersPY ?? 0) + acc.priorYearBalance
      }
    }
  }

  // Sort by absolute total descending, filter out zero categories
  return Array.from(catMap.values())
    .filter(c => Math.abs(c.total) > 0.01)
    .sort((a, b) => Math.abs(b.total) - Math.abs(a.total))
}

const c = 'px-2 py-1 text-[11px] leading-tight'

export function LiabilitiesDetail({ accounts }: LiabilitiesDetailProps) {
  const categories = buildCategories(accounts)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  if (categories.length === 0) {
    return (
      <div className="border rounded-lg p-6 text-center text-muted-foreground">
        No se encontraron cuentas de pasivo
      </div>
    )
  }

  const toggle = (key: string) => setExpanded(prev => {
    const next = new Set(prev); next.has(key) ? next.delete(key) : next.add(key); return next
  })

  const fmt = (v: number) => formatCurrencyMillion(v)
  const fmtN = (v: number | null) => v !== null ? formatCurrencyMillion(v) : '—'

  const grandTotal = categories.reduce((s, c) => s + c.total, 0)
  const grandTotalPY = categories.reduce((s, c) => s + (c.totalPY ?? 0), 0)

  return (
    <div className="overflow-x-auto border rounded-lg">
      <Table>
        <TableHeader>
          <TableRow className="h-7">
            <TableHead className={c}>Concepto</TableHead>
            <TableHead className={`${c} text-right`}>Periodo Actual</TableHead>
            <TableHead className={`${c} text-right`}>% del Total</TableHead>
            <TableHead className={`${c} text-right`}>Ano Anterior</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {categories.map((cat) => {
            const key = cat.label
            const hasDetail = cat.children.length > 0 || cat.othersBalance !== 0
            const isOpen = expanded.has(key)
            const pct = grandTotal !== 0 ? (cat.total / grandTotal) * 100 : 0

            return (
              <Fragment key={key}>
                <TableRow className="h-6 font-medium">
                  <TableCell className={`${c} whitespace-nowrap`}>
                    {hasDetail ? (
                      <button onClick={() => toggle(key)} className="inline-flex items-center gap-1 hover:underline cursor-pointer group">
                        <svg width="14" height="14" viewBox="0 0 16 16" className={`shrink-0 text-slate-400 group-hover:text-slate-600 transition-transform duration-150 ${isOpen ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M6 4l4 4-4 4" />
                        </svg>
                        <span className="font-medium">{cat.label}</span>
                      </button>
                    ) : cat.label}
                  </TableCell>
                  <TableCell className={`${c} text-right tabular-nums ${cat.total < 0 ? 'text-red-600' : ''}`}>
                    {fmt(cat.total)}
                  </TableCell>
                  <TableCell className={`${c} text-right tabular-nums text-muted-foreground`}>
                    {formatPercentage(pct)}
                  </TableCell>
                  <TableCell className={`${c} text-right tabular-nums`}>
                    {fmtN(cat.totalPY)}
                  </TableCell>
                </TableRow>
                {/* Detail rows (expanded) */}
                {isOpen && cat.children.map((child, ci) => (
                  <TableRow key={`${key}-${ci}`} className="h-6 text-muted-foreground">
                    <TableCell className={c} style={{ paddingLeft: '1.5rem' }}>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-3.5 h-px bg-slate-300 shrink-0 inline-block" />
                        <span>{child.label}</span>
                      </span>
                    </TableCell>
                    <TableCell className={`${c} text-right tabular-nums ${child.balance < 0 ? 'text-red-600' : ''}`}>
                      {fmt(child.balance)}
                    </TableCell>
                    <TableCell className={c} />
                    <TableCell className={`${c} text-right tabular-nums`}>
                      {fmtN(child.balancePY)}
                    </TableCell>
                  </TableRow>
                ))}
                {isOpen && cat.othersBalance !== 0 && (
                  <TableRow key={`${key}-otros`} className="h-6 text-muted-foreground italic">
                    <TableCell className={c} style={{ paddingLeft: '1.5rem' }}>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-3.5 h-px bg-slate-300 shrink-0 inline-block" />
                        <span>Otros {cat.label.toLowerCase()}</span>
                      </span>
                    </TableCell>
                    <TableCell className={`${c} text-right tabular-nums`}>
                      {fmt(cat.othersBalance)}
                    </TableCell>
                    <TableCell className={c} />
                    <TableCell className={`${c} text-right tabular-nums`}>
                      {fmtN(cat.othersPY)}
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            )
          })}
          {/* Grand total */}
          <TableRow className="h-7 bg-slate-100 font-bold border-t">
            <TableCell className={c}>Total Pasivos</TableCell>
            <TableCell className={`${c} text-right tabular-nums`}>{fmt(grandTotal)}</TableCell>
            <TableCell className={`${c} text-right tabular-nums`}>100%</TableCell>
            <TableCell className={`${c} text-right tabular-nums`}>{fmt(grandTotalPY)}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  )
}
