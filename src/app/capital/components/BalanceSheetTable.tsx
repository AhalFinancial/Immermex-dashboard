'use client'

import { useState } from 'react'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import type { BalanceSheetData, BalanceSheetLineItems, AccountDetail } from '@/lib/capital/types'
import { formatCurrencyMillion, formatPercentage, getSpanishMonthAbbr } from '@/lib/charts/formatters'

interface BalanceSheetTableProps {
  data: BalanceSheetData
  accounts?: AccountDetail[]
  year: number
  month: number
}

type RowKind = 'header' | 'item' | 'subtotal' | 'total' | 'detail'
type Bal = { current: number; priorMonth: number | null; priorYear: number | null }

interface BSRow {
  label: string
  kind: RowKind
  bal: Bal
  indent: number
  expandKey?: string
  parentKey?: string
}

function gb(accounts: AccountDetail[], code: string): Bal {
  const a = accounts.find(x => x.cuentaCodigo === code)
  return { current: a?.currentBalance ?? 0, priorMonth: a?.priorMonthBalance ?? null, priorYear: a?.priorYearBalance ?? null }
}

function sumB(accounts: AccountDetail[], codes: string[]): Bal {
  let c = 0, pm: number | null = 0, py: number | null = 0
  let hasPM = false, hasPY = false
  for (const code of codes) {
    const b = gb(accounts, code)
    c += b.current
    if (b.priorMonth !== null) { pm! += b.priorMonth; hasPM = true }
    if (b.priorYear !== null) { py! += b.priorYear; hasPY = true }
  }
  return { current: c, priorMonth: hasPM ? pm : null, priorYear: hasPY ? py : null }
}

function sumRng(accounts: AccountDetail[], s: string, e: string, excl: string[] = []): Bal {
  const parents = accounts.filter(a => {
    const seg = a.cuentaCodigo.split('-')[0]
    if (seg < s || seg > e || !a.cuentaCodigo.endsWith('-000-000')) return false
    for (const p of excl) { if (a.cuentaCodigo.startsWith(p)) return false }
    return true
  })
  return sumB(accounts, parents.map(a => a.cuentaCodigo))
}

function addB(a: Bal, b: Bal): Bal {
  return {
    current: a.current + b.current,
    priorMonth: a.priorMonth !== null || b.priorMonth !== null ? (a.priorMonth ?? 0) + (b.priorMonth ?? 0) : null,
    priorYear: a.priorYear !== null || b.priorYear !== null ? (a.priorYear ?? 0) + (b.priorYear ?? 0) : null,
  }
}

function subB(a: Bal, b: Bal): Bal {
  return {
    current: a.current - b.current,
    priorMonth: a.priorMonth !== null && b.priorMonth !== null ? a.priorMonth - b.priorMonth : a.priorMonth,
    priorYear: a.priorYear !== null && b.priorYear !== null ? a.priorYear - b.priorYear : a.priorYear,
  }
}

/** Helper to build Bal from BalanceSheetLineItems for subtotals/totals */
function balFromLI(
  field: keyof BalanceSheetLineItems,
  current: BalanceSheetLineItems,
  priorMonth: BalanceSheetLineItems | null,
  priorYear: BalanceSheetLineItems | null
): Bal {
  return {
    current: current[field],
    priorMonth: priorMonth?.[field] ?? null,
    priorYear: priorYear?.[field] ?? null,
  }
}

const MATERIALITY_THRESHOLD = 200_000

/** Build liability detail rows with materiality threshold and "Otros" grouping */
function buildLiabilityDetailRows(
  accounts: AccountDetail[],
  parentCode: string,
  otrosLabel: string,
): BSRow[] {
  const rows: BSRow[] = []
  const parentKey = `liab-${parentCode}`

  // Get all leaf accounts under this parent
  const seg = parentCode.split('-')[0]
  const children = accounts.filter(a => {
    if (!a.cuentaCodigo.startsWith(seg + '-')) return false
    if (a.cuentaCodigo === parentCode) return false
    // Only leaf-level (non-parent) accounts
    return true
  })

  let otrosBal: Bal = { current: 0, priorMonth: null, priorYear: null }
  let hasOtros = false

  for (const child of children) {
    if (Math.abs(child.currentBalance) >= MATERIALITY_THRESHOLD) {
      rows.push({
        label: child.cuentaNombre || child.cuentaCodigo,
        kind: 'detail',
        bal: { current: child.currentBalance, priorMonth: child.priorMonthBalance, priorYear: child.priorYearBalance },
        indent: 2,
        parentKey,
      })
    } else if (child.currentBalance !== 0) {
      otrosBal = addB(otrosBal, {
        current: child.currentBalance,
        priorMonth: child.priorMonthBalance,
        priorYear: child.priorYearBalance,
      })
      hasOtros = true
    }
  }

  if (hasOtros) {
    rows.push({
      label: otrosLabel,
      kind: 'detail',
      bal: otrosBal,
      indent: 2,
      parentKey,
    })
  }

  return rows
}

function buildRows(data: BalanceSheetData, accounts: AccountDetail[]): BSRow[] {
  const rows: BSRow[] = []
  const { current, priorMonth: pm, priorYear: py } = data
  const add = (label: string, kind: RowKind, bal: Bal, indent: number, expandKey?: string, parentKey?: string) =>
    rows.push({ label, kind, bal, indent, expandKey, parentKey })
  const hdr = (label: string) => rows.push({ label, kind: 'header', bal: { current: 0, priorMonth: null, priorYear: null }, indent: 0 })
  const li = (field: keyof BalanceSheetLineItems) => balFromLI(field, current, pm, py)

  // ACTIVO CORTO PLAZO
  hdr('Activo a corto plazo')
  add('Bancos', 'item', gb(accounts, '102-000-000'), 1)
  add('Cuentas por cobrar', 'item', gb(accounts, '103-000-000'), 1)

  const invTotal = gb(accounts, '108-000-000')
  add('Inventarios', 'item', invTotal, 1, 'inv')
  add('Planta', 'detail', gb(accounts, '108-999-000'), 2, undefined, 'inv')
  add('En transito', 'detail', gb(accounts, '108-005-000'), 2, undefined, 'inv')
  add('Almacen fiscal', 'detail', gb(accounts, '108-006-000'), 2, undefined, 'inv')

  add('Impuestos por recuperar', 'item', sumB(accounts, ['109-000-000', '110-000-000']), 1)
  // Otros activos circulantes + BS plug (otrosActivosAjuste) to force A = P + C
  const otrosActivos = addB(sumRng(accounts, '104', '107'), gb(accounts, '111-000-000'))
  const plugBal: Bal = {
    current: current.otrosActivosAjuste,
    priorMonth: pm?.otrosActivosAjuste ?? null,
    priorYear: py?.otrosActivosAjuste ?? null,
  }
  add('Otros activos circulantes', 'item', addB(otrosActivos, plugBal), 1)

  add('Total activo corto plazo', 'subtotal', li('activoCirculante'), 0)

  // ACTIVO LARGO PLAZO
  hdr('Activo a largo plazo')
  add('Maquinaria y equipo', 'item', addB(gb(accounts, '120-000-000'), gb(accounts, '121-000-000')), 1)
  add('Otros activos fijos', 'item', sumB(accounts, ['122-000-000', '123-000-000', '124-000-000', '125-000-000', '126-000-000', '127-000-000']), 1)
  add('Activos intangibles', 'item', sumB(accounts, ['130-000-000', '131-000-000']), 1)
  add('Depositos en garantia', 'item', gb(accounts, '140-000-000'), 1)

  add('Total activo largo plazo', 'subtotal', li('activoFijo'), 0)

  add('Total de activo', 'total', li('totalActivo'), 0)

  // PASIVO CORTO PLAZO
  hdr('Pasivo a corto plazo')

  // Proveedores: 200 (nacionales) + foreign CP from 204 + transito (207) + almacen fiscal (208)
  const provNac = gb(accounts, '200-000-000')
  const provExtCP = sumRng(accounts, '204', '204', ['204-000', '204-001', '204-009'])
  const provTrans = gb(accounts, '207-000-000')
  const almFiscP = gb(accounts, '208-000-000')
  const provTotal = addB(addB(addB(provNac, provExtCP), provTrans), almFiscP)
  const provKey = 'prov'
  add('Proveedores', 'item', provTotal, 1, provKey)

  // Proveedores detail: show sub-items > 200K, group rest as "Otros Proveedores"
  const provDetailRows = buildLiabilityDetailRows(accounts, '200-000-000', 'Otros Proveedores')
  rows.push(...provDetailRows)

  // If 207 (transito) or 208 (almacen fiscal) are material, show them too
  if (Math.abs(provTrans.current) >= MATERIALITY_THRESHOLD) {
    add('Mercancia en transito', 'detail', provTrans, 2, undefined, provKey)
  }
  if (Math.abs(almFiscP.current) >= MATERIALITY_THRESHOLD) {
    add('Almacen fiscal', 'detail', almFiscP, 2, undefined, provKey)
  }

  // Deuda financiera CP
  add('Deuda financiera CP', 'item', gb(accounts, '210-005-000'), 1)

  // Acreedores diversos - only main line
  add('Acreedores diversos', 'item', gb(accounts, '201-000-000'), 1)

  // Anticipo a clientes
  add('Anticipo a clientes', 'item', gb(accounts, '206-000-000'), 1)

  // Impuestos por pagar - consolidated single line
  add('Impuestos por pagar', 'item', sumB(accounts, ['202-000-000', '203-000-000', '205-000-000']), 1)

  add('Total pasivo corto plazo', 'subtotal', li('pasivoCortoplazo'), 0)

  // PASIVO LARGO PLAZO
  hdr('Pasivo a largo plazo')
  const deudaCP = gb(accounts, '210-005-000')
  const deuda210 = gb(accounts, '210-000-000')
  add('Deuda financiera', 'item', subB(deuda210, deudaCP), 1)
  add('Proveedores largo plazo', 'item', sumB(accounts, ['204-001-000', '204-009-000']), 1)

  add('Total pasivo largo plazo', 'subtotal', li('pasivoLargoplazo'), 0)

  add('Total de pasivo', 'total', li('totalPasivo'), 0)

  // CAPITAL
  hdr('Capital contable')
  add('Capital social', 'item', li('capitalSocial'), 1)
  add('Perdidas acumuladas', 'item', li('perdidasAcumuladas'), 1)
  add('Resultado del ejercicio', 'item', li('resultadoEjercicio'), 1)

  add('Total capital contable', 'subtotal', li('capital'), 0)

  add('PASIVO + CAPITAL', 'total', li('totalPasivoCapital'), 0)

  return rows
}

const c = 'px-1.5 py-0.5 text-[11px] leading-tight'

function deltaPct(act: number | null, ref: number | null): number | null {
  if (act === null || ref === null || ref === 0) return null
  return ((act - ref) / Math.abs(ref)) * 100
}

function deltaColor(v: number | null): string {
  if (v === null) return ''
  return v >= 0 ? 'text-green-600' : 'text-red-600'
}

export function BalanceSheetTable({ data, accounts, year, month }: BalanceSheetTableProps) {
  const rows = accounts && accounts.length > 0 ? buildRows(data, accounts) : []
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  if (rows.length === 0) return <div className="text-muted-foreground text-sm">No hay datos disponibles</div>

  const toggle = (key: string) => setExpanded(prev => {
    const next = new Set(prev); next.has(key) ? next.delete(key) : next.add(key); return next
  })

  const fmt = (v: number | null) => v !== null ? formatCurrencyMillion(v) : '—'
  const fmtD = (v: number | null) => v !== null ? formatPercentage(v) : '—'

  // Column header labels with month names
  const currentLabel = `${getSpanishMonthAbbr(month)} ${year}`
  const priorMonthDate = month > 1 ? { m: month - 1, y: year } : { m: 12, y: year - 1 }
  const priorMonthLabel = `${getSpanishMonthAbbr(priorMonthDate.m)} ${priorMonthDate.y}`
  const priorYearLabel = `${getSpanishMonthAbbr(month)} ${year - 1}`

  return (
    <div className="overflow-x-auto">
      <Table className="w-full">
        <TableHeader>
          <TableRow className="h-6">
            <TableHead className={c} rowSpan={2}>Concepto</TableHead>
            <TableHead className={`text-center ${c} border-b-0`} colSpan={5}>Periodo</TableHead>
          </TableRow>
          <TableRow className="h-6">
            <TableHead className={`text-right ${c}`}>{currentLabel}</TableHead>
            <TableHead className={`text-right ${c}`}>{priorMonthLabel}</TableHead>
            <TableHead className={`text-right ${c}`}>%Δ</TableHead>
            <TableHead className={`text-right ${c}`}>{priorYearLabel}</TableHead>
            <TableHead className={`text-right ${c}`}>%Δ</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, idx) => {
            if (row.parentKey && !expanded.has(row.parentKey)) return null
            const isHdr = row.kind === 'header'
            const isSub = row.kind === 'subtotal'
            const isTot = row.kind === 'total'
            const isDet = row.kind === 'detail'
            const isExp = !!row.expandKey
            const open = row.expandKey ? expanded.has(row.expandKey) : false

            const momD = deltaPct(row.bal.current, row.bal.priorMonth)
            const aaD = deltaPct(row.bal.current, row.bal.priorYear)

            const rowCls = isTot ? 'bg-slate-100 font-bold border-t'
              : isSub ? 'bg-slate-50/70 font-semibold'
              : isHdr ? 'italic text-muted-foreground'
              : isDet ? 'text-muted-foreground' : ''

            return (
              <TableRow key={idx} className={`h-6 ${rowCls}`}>
                <TableCell className={`${c} whitespace-nowrap`} style={{ paddingLeft: `${0.375 + row.indent * 0.75}rem` }}>
                  {isExp ? (
                    <button onClick={() => toggle(row.expandKey!)} className="inline-flex items-center gap-1 hover:underline cursor-pointer group">
                      <svg width="14" height="14" viewBox="0 0 16 16" className={`shrink-0 text-slate-400 group-hover:text-slate-600 transition-transform duration-150 ${open ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M6 4l4 4-4 4" />
                      </svg>
                      <span className="font-medium">{row.label}</span>
                    </button>
                  ) : isDet ? (
                    <span className="inline-flex items-center gap-1">
                      <span className="w-3.5 h-px bg-slate-300 shrink-0 inline-block" />
                      <span>{row.label}</span>
                    </span>
                  ) : row.label}
                </TableCell>
                {isHdr ? (
                  <><TableCell className={c} /><TableCell className={c} /><TableCell className={c} /><TableCell className={c} /><TableCell className={c} /></>
                ) : (
                  <>
                    <TableCell className={`text-right font-medium tabular-nums ${c} ${row.bal.current < 0 ? 'text-red-600' : ''}`}>
                      {fmt(row.bal.current)}
                    </TableCell>
                    <TableCell className={`text-right tabular-nums ${c}`}>
                      {fmt(row.bal.priorMonth)}
                    </TableCell>
                    <TableCell className={`text-right tabular-nums ${c} ${deltaColor(momD)}`}>
                      {fmtD(momD)}
                    </TableCell>
                    <TableCell className={`text-right tabular-nums ${c}`}>
                      {fmt(row.bal.priorYear)}
                    </TableCell>
                    <TableCell className={`text-right tabular-nums ${c} ${deltaColor(aaD)}`}>
                      {fmtD(aaD)}
                    </TableCell>
                  </>
                )}
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
