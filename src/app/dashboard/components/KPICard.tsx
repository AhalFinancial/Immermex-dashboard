'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CircleCheck, CircleAlert, CircleX, ArrowUp, ArrowDown, Minus } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { KPIResult } from '@/lib/kpi/types'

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
  const getDeltaColor = (delta: number | null): string => {
    if (delta === null) return 'text-muted-foreground'
    if (delta === 0) return 'text-muted-foreground'

    if (kpi.direction === 'lower-is-better') {
      // For lower-is-better: positive delta = bad (red), negative = good (green)
      return delta > 0 ? 'text-red-600' : 'text-green-600'
    } else if (kpi.direction === 'target-based') {
      // For target-based: far from zero = bad (red), near zero = good (green)
      return Math.abs(delta) > 10 ? 'text-red-600' : 'text-green-600'
    } else {
      // For higher-is-better: positive delta = good (green), negative = bad (red)
      return delta > 0 ? 'text-green-600' : 'text-red-600'
    }
  }

  // Format value based on unit
  const formatValue = (value: number): string => {
    const formatter = new Intl.NumberFormat('es-MX', {
      minimumFractionDigits: kpi.unit === 'ratio' ? 2 : 0,
      maximumFractionDigits: kpi.unit === 'ratio' ? 2 : 2,
    })

    switch (kpi.unit) {
      case 'weight':
        return `${formatter.format(value)} TON`
      case 'currency':
        return `$${formatter.format(value)}`
      case 'percentage':
        return `${formatter.format(value)}%`
      case 'ratio':
        return formatter.format(value)
      default:
        return formatter.format(value)
    }
  }

  // Render delta with icon and formatted percentage
  const renderDelta = (delta: number | null, label: string) => {
    if (delta === null) {
      return (
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <span>—</span>
          <span>{label}</span>
        </div>
      )
    }

    if (delta === 0) {
      return (
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <Minus className="h-3 w-3" />
          <span>0.0% {label}</span>
        </div>
      )
    }

    const Icon = delta > 0 ? ArrowUp : ArrowDown
    const deltaColor = getDeltaColor(delta)

    return (
      <div className={cn('flex items-center gap-1 text-sm', deltaColor)}>
        <Icon className="h-3 w-3" />
        <span>{Math.abs(delta).toFixed(1)}% {label}</span>
      </div>
    )
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{kpi.name}</CardTitle>
        <TrafficLightIcon className={cn('h-5 w-5', trafficLightColor)} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold mb-2">{formatValue(kpi.value)}</div>
        <div className="space-y-1">
          {renderDelta(kpi.budgetDelta, 'vs presupuesto')}
          {renderDelta(kpi.yoyDelta, 'vs año anterior')}
        </div>
      </CardContent>
    </Card>
  )
}
