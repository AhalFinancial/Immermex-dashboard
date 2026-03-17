'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CircleCheck, CircleAlert, CircleX, ArrowUp, ArrowDown, Minus } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { KPIResult, KPISubValue, KPIUnit } from '@/lib/kpi/types'

interface KPICardProps {
  kpi: KPIResult
}

export function KPICard({ kpi }: KPICardProps) {
  // Traffic light icon mapping
  const TrafficLightIcon = {
    green: CircleCheck,
    yellow: CircleAlert,
    red: CircleX,
  }[kpi.trafficLight]

  // Traffic light color
  const trafficLightColor = {
    green: 'text-green-600',
    yellow: 'text-yellow-500',
    red: 'text-red-600',
  }[kpi.trafficLight]

  // Delta color logic respecting KPI direction
  const getDeltaColor = (delta: number | null, direction: string): string => {
    if (delta === null || delta === 0) return 'text-muted-foreground'
    if (direction === 'lower-is-better') {
      return delta > 0 ? 'text-red-600' : 'text-green-600'
    } else if (direction === 'target-based') {
      return Math.abs(delta) > 10 ? 'text-red-600' : 'text-green-600'
    }
    return delta > 0 ? 'text-green-600' : 'text-red-600'
  }

  // Format value based on unit — no decimals for currency
  const formatValue = (value: number, unit: KPIUnit, compact = false): string => {
    if (unit === 'currency') {
      if (compact) {
        return `$${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 }).format(value)}`
      }
      return `$${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 }).format(value)}`
    }
    if (unit === 'weight') {
      return `${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 }).format(value)} TON`
    }
    if (unit === 'percentage') {
      return `${new Intl.NumberFormat('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value)}%`
    }
    if (unit === 'ratio') {
      return new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)
    }
    return new Intl.NumberFormat('es-MX').format(value)
  }

  // Render delta with icon and formatted percentage
  const renderDelta = (delta: number | null, label: string, direction = kpi.direction) => {
    if (delta === null) {
      return (
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <span>—</span>
          <span>{label}</span>
        </div>
      )
    }

    if (delta === 0) {
      return (
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Minus className="h-3 w-3" />
          <span>0.0% {label}</span>
        </div>
      )
    }

    const Icon = delta > 0 ? ArrowUp : ArrowDown
    const deltaColor = getDeltaColor(delta, direction)

    return (
      <div className={cn('flex items-center gap-1 text-xs', deltaColor)}>
        <Icon className="h-3 w-3" />
        <span>{Math.abs(delta).toFixed(1)}% {label}</span>
      </div>
    )
  }

  // Unit Economics card — special layout with 3 sub-values
  if (kpi.key === 'unit_economics' && kpi.subValues) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">{kpi.name}</CardTitle>
          <TrafficLightIcon className={cn('h-5 w-5', trafficLightColor)} />
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {kpi.subValues.map((sv) => (
              <div key={sv.label} className="space-y-0.5" >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm text-muted-foreground">{sv.label}</span>
                    <span className="ml-2 text-sm font-semibold">
                      {formatValue(sv.value, sv.unit, true)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {renderDelta(sv.budgetDelta, 'ppto', sv.label.includes('Costo') ? 'lower-is-better' : 'higher-is-better')}
                  {renderDelta(sv.yoyDelta, 'YoY', sv.label.includes('Costo') ? 'lower-is-better' : 'higher-is-better')}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  // Inventory card — show total + planta/fiscal breakdown
  if (kpi.key === 'inventario_total' && kpi.subValues) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">{kpi.name}</CardTitle>
          <TrafficLightIcon className={cn('h-5 w-5', trafficLightColor)} />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold mb-2">{formatValue(kpi.value, kpi.unit)}</div>
          <div className="space-y-1 mb-2">
            {kpi.subValues.map((sv) => (
              <div key={sv.label} className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{sv.label}</span>
                <span className="font-medium">{formatValue(sv.value, sv.unit)}</span>
              </div>
            ))}
          </div>
          <div className="space-y-1">
            {renderDelta(kpi.budgetDelta, 'vs presupuesto')}
            {renderDelta(kpi.yoyDelta, 'vs año anterior')}
          </div>
        </CardContent>
      </Card>
    )
  }

  // Default card
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{kpi.name}</CardTitle>
        <TrafficLightIcon className={cn('h-5 w-5', trafficLightColor)} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold mb-2">{formatValue(kpi.value, kpi.unit)}</div>
        <div className="space-y-1">
          {renderDelta(kpi.budgetDelta, 'vs presupuesto')}
          {renderDelta(kpi.yoyDelta, 'vs año anterior')}
        </div>
      </CardContent>
    </Card>
  )
}
