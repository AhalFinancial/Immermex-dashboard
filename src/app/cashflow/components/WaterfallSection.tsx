'use client'

import type { CashFlowData } from '@/lib/cashflow/types'

interface WaterfallSectionProps {
  cashFlow: CashFlowData | null
}

export function WaterfallSection({ cashFlow }: WaterfallSectionProps) {
  return (
    <div>
      <h2 className="text-xl font-bold mb-4">Flujo de Efectivo del Mes</h2>
      {/* Waterfall chart implementation in Task 2 */}
    </div>
  )
}
