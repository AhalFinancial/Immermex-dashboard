'use client'

import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ResponsiveContainer, LineChart, Line } from 'recharts'
import type { SolvencyMetrics, SolvencySeriesPoint } from '@/lib/capital/types'
import { getSolvencyTrafficLight } from '@/lib/capital/calculations'
import { CHART_COLORS } from '@/lib/charts/colors'
import { formatCurrency } from '@/lib/charts/formatters'

interface SolvencySummaryProps {
  metrics: SolvencyMetrics
  series: SolvencySeriesPoint[]
}

type TrafficLight = 'green' | 'yellow' | 'red'

function getTrafficLightStyle(light: TrafficLight): string {
  switch (light) {
    case 'green':
      return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100'
    case 'yellow':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100'
    case 'red':
      return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100'
  }
}

function getTrafficLightLabel(light: TrafficLight): string {
  switch (light) {
    case 'green':
      return 'Bueno'
    case 'yellow':
      return 'Moderado'
    case 'red':
      return 'Riesgo'
  }
}

export function SolvencySummary({ metrics, series }: SolvencySummaryProps) {
  const cards = [
    {
      key: 'razonEndeudamiento',
      label: 'Razón de Endeudamiento',
      value: metrics.razonEndeudamiento,
      format: (v: number) => v.toFixed(2),
    },
    {
      key: 'apalancamiento',
      label: 'Apalancamiento',
      value: metrics.apalancamiento,
      format: (v: number) => v.toFixed(2),
    },
    {
      key: 'apalancamientoConCosto',
      label: 'Apalancamiento con Costo',
      value: metrics.apalancamientoConCosto,
      format: (v: number) => v.toFixed(2),
    },
    {
      key: 'coberturaIntereses',
      label: 'Cobertura de Intereses',
      value: metrics.coberturaIntereses,
      format: (v: number) => v.toFixed(2),
    },
    {
      key: 'deudaEBITDA',
      label: 'Deuda/EBITDA',
      value: metrics.deudaEBITDA,
      format: (v: number) => v.toFixed(2),
    },
    {
      key: 'capitalTrabajoNeto',
      label: 'Capital de Trabajo Neto',
      value: metrics.capitalTrabajoNeto,
      format: (v: number) => formatCurrency(v),
      secondaryText: `${(metrics.capitalTrabajoRatio * 100).toFixed(1)}% de Activos`,
      dataKey: 'capitalTrabajoRatio', // Use ratio for traffic light
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {cards.map((card) => {
        const trafficLightKey = card.dataKey || card.key
        const trafficLight = getSolvencyTrafficLight(
          trafficLightKey,
          card.dataKey ? metrics.capitalTrabajoRatio : card.value
        )

        return (
          <Card key={card.key} className="p-4">
            <CardContent className="p-0">
              <div className="text-xs text-muted-foreground mb-1">{card.label}</div>
              <div className="text-2xl font-bold mb-2">{card.format(card.value)}</div>
              {card.secondaryText && (
                <div className="text-xs text-muted-foreground mb-2">{card.secondaryText}</div>
              )}
              <Badge className={getTrafficLightStyle(trafficLight)}>
                <span className="inline-block w-2 h-2 rounded-full mr-1.5 bg-current opacity-80" />
                {getTrafficLightLabel(trafficLight)}
              </Badge>
              {series.length > 0 && (
                <div aria-hidden="true" className="mt-3">
                  <ResponsiveContainer width={80} height={30}>
                    <LineChart data={series}>
                      <Line
                        type="monotone"
                        dataKey={card.key}
                        stroke={CHART_COLORS.actual}
                        strokeWidth={1.5}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
