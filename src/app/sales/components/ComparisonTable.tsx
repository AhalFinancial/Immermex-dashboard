'use client'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { MonthlyMetric } from '@/lib/sales/types'
import { CHART_COLORS } from '@/lib/charts/colors'
import {
  formatCurrency,
  formatCurrencyMillion,
  formatWeight,
  formatWeightCompact,
  formatPercentage,
  formatNumber,
  getSpanishMonthName,
  getSpanishMonthAbbr,
} from '@/lib/charts/formatters'

interface ComparisonTableProps {
  data: MonthlyMetric[]
  valueUnit: 'currency' | 'weight' | 'percentage' | 'number'
  showYTDTotal?: boolean
  compact?: boolean
  title?: string
}

export function ComparisonTable({
  data,
  valueUnit,
  showYTDTotal = true,
  compact = false,
  title,
}: ComparisonTableProps) {
  // Format value based on unit type and compact mode
  const formatValue = (value: number | null) => {
    if (value === null) return '—'
    if (compact) {
      if (valueUnit === 'currency') return formatCurrencyMillion(value)
      if (valueUnit === 'weight') return formatWeightCompact(value)
    }
    if (valueUnit === 'currency') return formatCurrency(value)
    if (valueUnit === 'weight') return formatWeight(value)
    if (valueUnit === 'percentage') return formatPercentage(value)
    return formatNumber(value)
  }

  // Calculate delta (absolute and percentage)
  const calculateDelta = (actual: number | null, reference: number | null) => {
    if (actual === null || reference === null) return { absolute: null, percent: null }
    const absolute = actual - reference
    const percent = reference !== 0 ? (absolute / reference) * 100 : 0
    return { absolute, percent }
  }

  // Determine delta color
  const getDeltaColor = (value: number | null) => {
    if (value === null) return CHART_COLORS.neutral
    return value >= 0 ? CHART_COLORS.positive : CHART_COLORS.negative
  }

  // Calculate YTD totals (only months with actual data)
  const dataWithActual = data.filter((item) => item.actual !== null)
  const ytdTotals = showYTDTotal
    ? {
        actual: dataWithActual.reduce((sum, item) => sum + (item.actual ?? 0), 0),
        budget: dataWithActual.every((item) => item.budget !== null)
          ? dataWithActual.reduce((sum, item) => sum + (item.budget || 0), 0)
          : null,
        prior_year: dataWithActual.every((item) => item.prior_year !== null)
          ? dataWithActual.reduce((sum, item) => sum + (item.prior_year || 0), 0)
          : null,
      }
    : null

  const monthLabel = (m: number) => compact ? getSpanishMonthAbbr(m) : getSpanishMonthName(m)
  const cellPad = compact ? 'px-2 py-1' : ''
  const textSize = compact ? 'text-xs' : ''

  // Compact mode: 6 columns (no absolute deltas)
  if (compact) {
    return (
      <div className="overflow-x-auto">
        {title && <h3 className="text-sm font-semibold mb-2 text-slate-700">{title}</h3>}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className={`${cellPad} ${textSize}`}>Mes</TableHead>
              <TableHead className={`text-right ${cellPad} ${textSize}`}>Actual</TableHead>
              <TableHead className={`text-right ${cellPad} ${textSize}`}>Ppto</TableHead>
              <TableHead className={`text-right ${cellPad} ${textSize}`}>%Δ</TableHead>
              <TableHead className={`text-right ${cellPad} ${textSize}`}>AA</TableHead>
              <TableHead className={`text-right ${cellPad} ${textSize}`}>%Δ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((item) => {
              const budgetDelta = calculateDelta(item.actual, item.budget)
              const yoyDelta = calculateDelta(item.actual, item.prior_year)
              return (
                <TableRow key={item.month}>
                  <TableCell className={`font-medium ${cellPad} ${textSize}`}>
                    {monthLabel(item.month)}
                  </TableCell>
                  <TableCell className={`text-right ${cellPad} ${textSize}`}>
                    {formatValue(item.actual)}
                  </TableCell>
                  <TableCell className={`text-right ${cellPad} ${textSize}`}>
                    {formatValue(item.budget)}
                  </TableCell>
                  <TableCell
                    className={`text-right ${cellPad} ${textSize}`}
                    style={{ color: getDeltaColor(budgetDelta.percent) }}
                  >
                    {budgetDelta.percent !== null ? formatPercentage(budgetDelta.percent) : '—'}
                  </TableCell>
                  <TableCell className={`text-right ${cellPad} ${textSize}`}>
                    {formatValue(item.prior_year)}
                  </TableCell>
                  <TableCell
                    className={`text-right ${cellPad} ${textSize}`}
                    style={{ color: getDeltaColor(yoyDelta.percent) }}
                  >
                    {yoyDelta.percent !== null ? formatPercentage(yoyDelta.percent) : '—'}
                  </TableCell>
                </TableRow>
              )
            })}
            {ytdTotals && (
              <TableRow className="font-bold border-t-2">
                <TableCell className={`${cellPad} ${textSize}`}>YTD</TableCell>
                <TableCell className={`text-right ${cellPad} ${textSize}`}>
                  {formatValue(ytdTotals.actual)}
                </TableCell>
                <TableCell className={`text-right ${cellPad} ${textSize}`}>
                  {formatValue(ytdTotals.budget)}
                </TableCell>
                <TableCell
                  className={`text-right ${cellPad} ${textSize}`}
                  style={{
                    color: getDeltaColor(
                      ytdTotals.budget !== null && ytdTotals.budget !== 0
                        ? ((ytdTotals.actual - ytdTotals.budget) / ytdTotals.budget) * 100
                        : null
                    ),
                  }}
                >
                  {ytdTotals.budget !== null && ytdTotals.budget !== 0
                    ? formatPercentage(((ytdTotals.actual - ytdTotals.budget) / ytdTotals.budget) * 100)
                    : '—'}
                </TableCell>
                <TableCell className={`text-right ${cellPad} ${textSize}`}>
                  {formatValue(ytdTotals.prior_year)}
                </TableCell>
                <TableCell
                  className={`text-right ${cellPad} ${textSize}`}
                  style={{
                    color: getDeltaColor(
                      ytdTotals.prior_year !== null && ytdTotals.prior_year !== 0
                        ? ((ytdTotals.actual - ytdTotals.prior_year) / ytdTotals.prior_year) * 100
                        : null
                    ),
                  }}
                >
                  {ytdTotals.prior_year !== null && ytdTotals.prior_year !== 0
                    ? formatPercentage(((ytdTotals.actual - ytdTotals.prior_year) / ytdTotals.prior_year) * 100)
                    : '—'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    )
  }

  // Full mode (original 8-column layout)
  return (
    <div className="mb-8 overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Mes</TableHead>
            <TableHead className="text-right">Actual</TableHead>
            <TableHead className="text-right">Presupuesto</TableHead>
            <TableHead className="text-right">Delta Ppto</TableHead>
            <TableHead className="text-right">% Ppto</TableHead>
            <TableHead className="text-right">Año Anterior</TableHead>
            <TableHead className="text-right">Delta YoY</TableHead>
            <TableHead className="text-right">% YoY</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((item) => {
            const budgetDelta = calculateDelta(item.actual, item.budget)
            const yoyDelta = calculateDelta(item.actual, item.prior_year)

            return (
              <TableRow key={item.month}>
                <TableCell className="font-medium">
                  {getSpanishMonthName(item.month)}
                </TableCell>
                <TableCell className="text-right">
                  {formatValue(item.actual)}
                </TableCell>
                <TableCell className="text-right">
                  {formatValue(item.budget)}
                </TableCell>
                <TableCell
                  className="text-right"
                  style={{ color: getDeltaColor(budgetDelta.absolute) }}
                >
                  {budgetDelta.absolute !== null ? formatValue(budgetDelta.absolute) : '—'}
                </TableCell>
                <TableCell
                  className="text-right"
                  style={{ color: getDeltaColor(budgetDelta.percent) }}
                >
                  {budgetDelta.percent !== null ? formatPercentage(budgetDelta.percent) : '—'}
                </TableCell>
                <TableCell className="text-right">
                  {formatValue(item.prior_year)}
                </TableCell>
                <TableCell
                  className="text-right"
                  style={{ color: getDeltaColor(yoyDelta.absolute) }}
                >
                  {yoyDelta.absolute !== null ? formatValue(yoyDelta.absolute) : '—'}
                </TableCell>
                <TableCell
                  className="text-right"
                  style={{ color: getDeltaColor(yoyDelta.percent) }}
                >
                  {yoyDelta.percent !== null ? formatPercentage(yoyDelta.percent) : '—'}
                </TableCell>
              </TableRow>
            )
          })}
          {ytdTotals && (
            <TableRow className="font-bold border-t-2">
              <TableCell>Total YTD</TableCell>
              <TableCell className="text-right">
                {formatValue(ytdTotals.actual)}
              </TableCell>
              <TableCell className="text-right">
                {formatValue(ytdTotals.budget)}
              </TableCell>
              <TableCell
                className="text-right"
                style={{
                  color: getDeltaColor(
                    ytdTotals.budget !== null
                      ? ytdTotals.actual - ytdTotals.budget
                      : null
                  ),
                }}
              >
                {ytdTotals.budget !== null
                  ? formatValue(ytdTotals.actual - ytdTotals.budget)
                  : '—'}
              </TableCell>
              <TableCell
                className="text-right"
                style={{
                  color: getDeltaColor(
                    ytdTotals.budget !== null && ytdTotals.budget !== 0
                      ? ((ytdTotals.actual - ytdTotals.budget) / ytdTotals.budget) * 100
                      : null
                  ),
                }}
              >
                {ytdTotals.budget !== null && ytdTotals.budget !== 0
                  ? formatPercentage(
                      ((ytdTotals.actual - ytdTotals.budget) / ytdTotals.budget) * 100
                    )
                  : '—'}
              </TableCell>
              <TableCell className="text-right">
                {formatValue(ytdTotals.prior_year)}
              </TableCell>
              <TableCell
                className="text-right"
                style={{
                  color: getDeltaColor(
                    ytdTotals.prior_year !== null
                      ? ytdTotals.actual - ytdTotals.prior_year
                      : null
                  ),
                }}
              >
                {ytdTotals.prior_year !== null
                  ? formatValue(ytdTotals.actual - ytdTotals.prior_year)
                  : '—'}
              </TableCell>
              <TableCell
                className="text-right"
                style={{
                  color: getDeltaColor(
                    ytdTotals.prior_year !== null && ytdTotals.prior_year !== 0
                      ? ((ytdTotals.actual - ytdTotals.prior_year) / ytdTotals.prior_year) * 100
                      : null
                  ),
                }}
              >
                {ytdTotals.prior_year !== null && ytdTotals.prior_year !== 0
                  ? formatPercentage(
                      ((ytdTotals.actual - ytdTotals.prior_year) / ytdTotals.prior_year) * 100
                    )
                  : '—'}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}
