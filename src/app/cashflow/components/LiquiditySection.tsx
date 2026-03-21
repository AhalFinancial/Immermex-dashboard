'use client'

import type { LiquidityMetrics, LiquiditySeriesPoint } from '@/lib/cashflow/types'

interface LiquiditySectionProps {
  currentLiquidity: LiquidityMetrics
  liquiditySeries: LiquiditySeriesPoint[]
}

export function LiquiditySection({ currentLiquidity, liquiditySeries }: LiquiditySectionProps) {
  return (
    <div>
      <h2 className="text-xl font-bold mb-4">Metricas de Liquidez</h2>
      {/* Liquidity cards + trend chart implementation in Task 2 */}
    </div>
  )
}
