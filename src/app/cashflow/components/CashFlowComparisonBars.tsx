'use client'

import type { CashFlowData } from '@/lib/cashflow/types'
import type { MonthlyMetric } from '@/lib/sales/types'
import { ComboChart } from '@/components/charts/ComboChart'
import { getSpanishMonthName } from '@/lib/charts/formatters'

interface CashFlowComparisonBarsProps {
  cashFlowSeries: CashFlowData[]
  priorYearCashFlowSeries: CashFlowData[]
  view: string
}

export function CashFlowComparisonBars({
  cashFlowSeries,
  priorYearCashFlowSeries,
  view,
}: CashFlowComparisonBarsProps) {
  // Convert CashFlowData[] to MonthlyMetric[] format
  const monthlyMetrics: MonthlyMetric[] = Array.from({ length: 12 }, (_, i) => {
    const month = i + 1
    const currentCF = cashFlowSeries.find((cf) => cf.month === month)
    const priorCF = priorYearCashFlowSeries.find((cf) => cf.month === month)

    return {
      month,
      month_name: getSpanishMonthName(month),
      actual: currentCF ? currentCF.netCashFlow : null,
      prior_year: priorCF ? priorCF.netCashFlow : null,
      budget: null, // Cash Flow has no budget per D-02
    }
  })

  return (
    <ComboChart
      title="Flujo de Efectivo: Real vs Ano Anterior"
      data={monthlyMetrics}
      yAxisLabel="Flujo Neto (MXN)"
      valueUnit="currency"
      view={view as 'mensual' | 'ytd'}
      showBudget={false}
    />
  )
}
