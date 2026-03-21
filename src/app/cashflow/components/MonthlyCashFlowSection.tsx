'use client'

import type { CashFlowMonthlyMetric } from '@/lib/cashflow/types'

interface MonthlyCashFlowSectionProps {
  monthlyCashFlow: CashFlowMonthlyMetric[]
  priorYearMonthlyCashFlow: CashFlowMonthlyMetric[]
}

export function MonthlyCashFlowSection({ monthlyCashFlow, priorYearMonthlyCashFlow }: MonthlyCashFlowSectionProps) {
  return (
    <div>
      <h2 className="text-xl font-bold mb-4">Flujo de Efectivo Mensual</h2>
      {/* Monthly bars + table implementation in Task 2 */}
    </div>
  )
}
