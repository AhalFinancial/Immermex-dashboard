'use client'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { Card, CardContent } from '@/components/ui/card'
import type { LiquidityMetrics, LiquiditySeriesPoint } from '@/lib/cashflow/types'
import { CHART_COLORS } from '@/lib/charts/colors'
import { formatCurrency, getSpanishMonthAbbr } from '@/lib/charts/formatters'

interface LiquiditySectionProps {
  currentLiquidity: LiquidityMetrics
  liquiditySeries: LiquiditySeriesPoint[]
}

export function LiquiditySection({ currentLiquidity, liquiditySeries }: LiquiditySectionProps) {
  // Transform series data for full trend chart
  const trendData = liquiditySeries.map((point) => ({
    month: getSpanishMonthAbbr(point.month),
    razonCirculante: point.razonCirculante,
    pruebaAcida: point.pruebaAcida,
    capitalDeTrabajo: point.capitalDeTrabajo / 1_000_000, // Convert to millions for readability
  }))

  return (
    <div className="mb-12">
      <h2 className="text-xl font-bold mb-4">Metricas de Liquidez</h2>

      {/* Part A: 3 Liquidity Cards with Sparklines */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {/* Card 1: Razon Circulante */}
        <Card className="p-4">
          <CardContent className="p-0">
            <div className="text-xs text-muted-foreground mb-1">Razon Circulante</div>
            <div className="text-2xl font-bold mb-2">
              {currentLiquidity.razonCirculante.toFixed(2)}
            </div>
            <div aria-hidden="true">
              <ResponsiveContainer width={80} height={30}>
                <LineChart data={liquiditySeries}>
                  <Line
                    type="monotone"
                    dataKey="razonCirculante"
                    stroke={CHART_COLORS.actual}
                    strokeWidth={1.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Prueba Acida */}
        <Card className="p-4">
          <CardContent className="p-0">
            <div className="text-xs text-muted-foreground mb-1">Prueba Acida</div>
            <div className="text-2xl font-bold mb-2">
              {currentLiquidity.pruebaAcida.toFixed(2)}
            </div>
            <div aria-hidden="true">
              <ResponsiveContainer width={80} height={30}>
                <LineChart data={liquiditySeries}>
                  <Line
                    type="monotone"
                    dataKey="pruebaAcida"
                    stroke={CHART_COLORS.actual}
                    strokeWidth={1.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Capital de Trabajo */}
        <Card className="p-4">
          <CardContent className="p-0">
            <div className="text-xs text-muted-foreground mb-1">Capital de Trabajo</div>
            <div className="text-2xl font-bold mb-2">
              {formatCurrency(currentLiquidity.capitalDeTrabajo)}
            </div>
            <div className="text-xs text-muted-foreground mb-2">
              {(currentLiquidity.capitalDeTrabajoRatio * 100).toFixed(1)}% de Activos
            </div>
            <div aria-hidden="true">
              <ResponsiveContainer width={80} height={30}>
                <LineChart data={liquiditySeries}>
                  <Line
                    type="monotone"
                    dataKey="capitalDeTrabajo"
                    stroke={CHART_COLORS.actual}
                    strokeWidth={1.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Part B: Full 12-Month Trend Chart */}
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={trendData}>
          <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} />
          <XAxis
            dataKey="month"
            tick={{ fill: CHART_COLORS.axis }}
            tickLine={{ stroke: CHART_COLORS.axis }}
          />
          <YAxis
            yAxisId="left"
            label={{ value: 'Ratio', angle: -90, position: 'insideLeft' }}
            tick={{ fill: CHART_COLORS.axis }}
            tickLine={{ stroke: CHART_COLORS.axis }}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            label={{ value: 'Capital (M)', angle: 90, position: 'insideRight' }}
            tick={{ fill: CHART_COLORS.axis }}
            tickLine={{ stroke: CHART_COLORS.axis }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
            }}
            formatter={(value: any, name: any) => {
              if (name === 'Capital de Trabajo') {
                return `${formatCurrency((value as number) * 1_000_000)}`
              }
              return (value as number).toFixed(2)
            }}
          />
          <Legend wrapperStyle={{ paddingTop: '20px' }} iconType="line" />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="razonCirculante"
            name="Razon Circulante"
            stroke={CHART_COLORS.actual}
            strokeWidth={2}
            dot={{ r: 3 }}
          />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="pruebaAcida"
            name="Prueba Acida"
            stroke={CHART_COLORS.operating}
            strokeWidth={2}
            dot={{ r: 3 }}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="capitalDeTrabajo"
            name="Capital de Trabajo"
            stroke={CHART_COLORS.ebitda}
            strokeWidth={2}
            dot={{ r: 3 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
