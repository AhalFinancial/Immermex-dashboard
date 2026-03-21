'use client'

import {
  RadialBarChart,
  RadialBar,
  PolarGrid,
  ResponsiveContainer,
} from 'recharts'
import { Card, CardContent } from '@/components/ui/card'
import type { BreakEvenData } from '@/lib/cashflow/types'
import { CHART_COLORS } from '@/lib/charts/colors'
import { formatCurrency, formatNumber, formatPercentage } from '@/lib/charts/formatters'

interface BreakEvenSectionProps {
  breakEven: BreakEvenData
}

export function BreakEvenSection({ breakEven }: BreakEvenSectionProps) {
  // Gauge color based on whether above or below break-even
  const gaugeColor = breakEven.isAboveBreakEven
    ? CHART_COLORS.positive
    : CHART_COLORS.negative

  // Data for the radial gauge (use 1.5x break-even as max for context)
  const maxValue = breakEven.breakEvenMXN * 1.5
  const gaugeData = [
    {
      name: 'Revenue',
      value: breakEven.actualRevenue,
      fill: gaugeColor,
    },
  ]

  return (
    <div className="mb-12">
      <h2 className="text-xl font-bold mb-4">Punto de Equilibrio</h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Radial Gauge */}
        <div className="flex flex-col items-center justify-center">
          <ResponsiveContainer width="100%" height={300}>
            <RadialBarChart
              innerRadius="60%"
              outerRadius="90%"
              data={gaugeData}
              startAngle={180}
              endAngle={0}
            >
              <PolarGrid gridType="circle" />
              <RadialBar
                background={{ fill: '#f1f5f9' }}
                dataKey="value"
                cornerRadius={10}
              />
            </RadialBarChart>
          </ResponsiveContainer>
          <div className="text-center -mt-24">
            <div className="text-2xl font-bold">{formatCurrency(breakEven.actualRevenue)}</div>
            <div className="text-sm text-muted-foreground">
              PE: {formatCurrency(breakEven.breakEvenMXN)}
            </div>
          </div>
        </div>

        {/* Right: Metrics Cards */}
        <div className="space-y-3">
          <Card className="p-3">
            <CardContent className="p-0">
              <div className="text-xs text-muted-foreground">Punto de Equilibrio (MXN)</div>
              <div className="text-lg font-semibold">{formatCurrency(breakEven.breakEvenMXN)}</div>
            </CardContent>
          </Card>

          <Card className="p-3">
            <CardContent className="p-0">
              <div className="text-xs text-muted-foreground">Punto de Equilibrio (TON)</div>
              <div className="text-lg font-semibold">
                {formatNumber(breakEven.breakEvenTON)} TON
              </div>
            </CardContent>
          </Card>

          <Card className="p-3">
            <CardContent className="p-0">
              <div className="text-xs text-muted-foreground">Margen de Contribucion</div>
              <div className="text-lg font-semibold">
                {formatPercentage(breakEven.contributionMarginRatio * 100)}
              </div>
            </CardContent>
          </Card>

          <Card className="p-3">
            <CardContent className="p-0">
              <div className="text-xs text-muted-foreground">Costos Fijos</div>
              <div className="text-lg font-semibold">{formatCurrency(breakEven.fixedCosts)}</div>
            </CardContent>
          </Card>

          <Card className="p-3">
            <CardContent className="p-0">
              <div className="text-xs text-muted-foreground">Costos Variables</div>
              <div className="text-lg font-semibold">{formatCurrency(breakEven.variableCosts)}</div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
