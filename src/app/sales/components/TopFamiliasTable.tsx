'use client'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import type { TopFamilia } from '@/lib/sales/types'
import { CHART_COLORS } from '@/lib/charts/colors'
import { formatWeight, formatCurrency, formatPercentage, formatWeightCompact, formatCurrencyMillion } from '@/lib/charts/formatters'

interface TopFamiliasTableProps {
  familias: TopFamilia[]
  compact?: boolean
}

function DetailTooltip({ name, data }: {
  name: string
  data: { current_ton: number; prior_year_ton: number; yoy_delta_ton_pct: number; current_mxn: number; prior_year_mxn: number; yoy_delta_mxn_pct: number }
}) {
  const deltaTon = data.current_ton - data.prior_year_ton
  const deltaMxn = data.current_mxn - data.prior_year_mxn
  const deltaColor = (v: number) => v >= 0 ? '#22c55e' : '#ef4444'

  return (
    <div className="text-left space-y-2 min-w-[240px]">
      <div className="font-semibold text-sm border-b border-white/20 pb-1">{name}</div>

      <div>
        <div className="text-[10px] uppercase tracking-wider text-white/60 mb-0.5">Toneladas</div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs">
          <span className="text-white/70">Actual:</span>
          <span className="text-right font-medium">{formatWeight(data.current_ton)}</span>
          <span className="text-white/70">Año Anterior:</span>
          <span className="text-right">{formatWeight(data.prior_year_ton)}</span>
          <span className="text-white/70">Diferencia:</span>
          <span className="text-right" style={{ color: deltaColor(deltaTon) }}>
            {deltaTon >= 0 ? '+' : ''}{formatWeight(deltaTon)}
          </span>
          <span className="text-white/70">Variacion %:</span>
          <span className="text-right" style={{ color: deltaColor(data.yoy_delta_ton_pct) }}>
            {data.yoy_delta_ton_pct >= 0 ? '+' : ''}{formatPercentage(data.yoy_delta_ton_pct)}
          </span>
        </div>
      </div>

      <div>
        <div className="text-[10px] uppercase tracking-wider text-white/60 mb-0.5">Ventas MXN</div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs">
          <span className="text-white/70">Actual:</span>
          <span className="text-right font-medium">{formatCurrency(data.current_mxn)}</span>
          <span className="text-white/70">Año Anterior:</span>
          <span className="text-right">{formatCurrency(data.prior_year_mxn)}</span>
          <span className="text-white/70">Diferencia:</span>
          <span className="text-right" style={{ color: deltaColor(deltaMxn) }}>
            {deltaMxn >= 0 ? '+' : ''}{formatCurrency(deltaMxn)}
          </span>
          <span className="text-white/70">Variacion %:</span>
          <span className="text-right" style={{ color: deltaColor(data.yoy_delta_mxn_pct) }}>
            {data.yoy_delta_mxn_pct >= 0 ? '+' : ''}{formatPercentage(data.yoy_delta_mxn_pct)}
          </span>
        </div>
      </div>

      {data.current_ton > 0 && data.prior_year_ton > 0 && (
        <div>
          <div className="text-[10px] uppercase tracking-wider text-white/60 mb-0.5">Precio Promedio / TON</div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs">
            <span className="text-white/70">Actual:</span>
            <span className="text-right font-medium">{formatCurrency(data.current_mxn / data.current_ton)}</span>
            <span className="text-white/70">Año Anterior:</span>
            <span className="text-right">{formatCurrency(data.prior_year_mxn / data.prior_year_ton)}</span>
          </div>
        </div>
      )}
    </div>
  )
}

export function TopFamiliasTable({ familias, compact = false }: TopFamiliasTableProps) {
  if (familias.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Sin datos de familias
      </div>
    )
  }

  const getDeltaColor = (value: number) => {
    return value >= 0 ? CHART_COLORS.positive : CHART_COLORS.negative
  }

  if (!compact) {
    return (
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">#</TableHead>
              <TableHead>Familia</TableHead>
              <TableHead className="text-right">Ventas TON</TableHead>
              <TableHead className="text-right">Ventas MXN</TableHead>
              <TableHead className="text-right">TON Año Ant.</TableHead>
              <TableHead className="text-right">MXN Año Ant.</TableHead>
              <TableHead className="text-right">Delta TON %</TableHead>
              <TableHead className="text-right">Delta MXN %</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {familias.map((familia, index) => (
              <TableRow key={index}>
                <TableCell className="font-medium">{index + 1}</TableCell>
                <TableCell>{familia.familia_name}</TableCell>
                <TableCell className="text-right">{formatWeight(familia.current_ton)}</TableCell>
                <TableCell className="text-right">{formatCurrency(familia.current_mxn)}</TableCell>
                <TableCell className="text-right">{formatWeight(familia.prior_year_ton)}</TableCell>
                <TableCell className="text-right">{formatCurrency(familia.prior_year_mxn)}</TableCell>
                <TableCell className="text-right" style={{ color: getDeltaColor(familia.yoy_delta_ton_pct) }}>
                  {formatPercentage(familia.yoy_delta_ton_pct)}
                </TableCell>
                <TableCell className="text-right" style={{ color: getDeltaColor(familia.yoy_delta_mxn_pct) }}>
                  {formatPercentage(familia.yoy_delta_mxn_pct)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    )
  }

  const c = 'px-2 py-1 text-xs'

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className={c}>#</TableHead>
            <TableHead className={c}>Familia</TableHead>
            <TableHead className={`text-right ${c}`}>TON</TableHead>
            <TableHead className={`text-right ${c}`}>MXN</TableHead>
            <TableHead className={`text-right ${c}`}>Δ TON</TableHead>
            <TableHead className={`text-right ${c}`}>Δ MXN</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {familias.map((familia, index) => (
            <Tooltip key={index}>
              <TooltipTrigger render={<tr />} className="border-b transition-colors hover:bg-muted/50 cursor-default">
                <TableCell className={`font-medium ${c}`}>{index + 1}</TableCell>
                <TableCell className={`${c} max-w-[140px] truncate`}>
                  {familia.familia_name}
                </TableCell>
                <TableCell className={`text-right font-medium ${c}`}>
                  {formatWeightCompact(familia.current_ton)}
                </TableCell>
                <TableCell className={`text-right font-medium ${c}`}>
                  {formatCurrencyMillion(familia.current_mxn)}
                </TableCell>
                <TableCell className={`text-right ${c}`} style={{ color: getDeltaColor(familia.yoy_delta_ton_pct) }}>
                  {formatPercentage(familia.yoy_delta_ton_pct)}
                </TableCell>
                <TableCell className={`text-right ${c}`} style={{ color: getDeltaColor(familia.yoy_delta_mxn_pct) }}>
                  {formatPercentage(familia.yoy_delta_mxn_pct)}
                </TableCell>
              </TooltipTrigger>
              <TooltipContent side="left" className="max-w-none p-3">
                <DetailTooltip name={familia.familia_name} data={familia} />
              </TooltipContent>
            </Tooltip>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
