'use client'

import type { BreakEvenData } from '@/lib/cashflow/types'

interface BreakEvenSectionProps {
  breakEven: BreakEvenData
}

export function BreakEvenSection({ breakEven }: BreakEvenSectionProps) {
  return (
    <div>
      <h2 className="text-xl font-bold mb-4">Punto de Equilibrio</h2>
      {/* Break-even gauge implementation in Task 2 */}
    </div>
  )
}
