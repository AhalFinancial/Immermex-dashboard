'use client'

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Rectangle,
} from 'recharts'
import type { CashCycleData } from '@/lib/cashflow/types'
import type { WaterfallBar } from '@/lib/cashflow/types'
import { formatNumber } from '@/lib/charts/formatters'
import { CHART_COLORS } from '@/lib/charts/colors'

interface CashCycleWaterfallProps {
  data: CashCycleData
}

export function CashCycleWaterfall({ data }: CashCycleWaterfallProps) {
  // Build waterfall data manually
  const waterfallData: WaterfallBar[] = []
  let runningTotal = 0

  // Bar 1: Dias CxC (positive, starts at 0)
  waterfallData.push({
    label: 'Dias CxC',
    value: data.diasCxC,
    start: 0,
    end: data.diasCxC,
    type: 'positive',
    range: [0, data.diasCxC],
  })
  runningTotal = data.diasCxC

  // Inventory breakdown bars
  const invBars = [
    { label: 'Inv. Planta', value: data.diasInvPlanta },
    { label: 'Inv. Transito', value: data.diasInvTransito },
    { label: 'Inv. Alm. Fiscal', value: data.diasInvAlmacenFiscal },
  ]

  for (const bar of invBars) {
    if (Math.abs(bar.value) < 0.1) continue
    waterfallData.push({
      label: bar.label,
      value: bar.value,
      start: runningTotal,
      end: runningTotal + bar.value,
      type: 'positive',
      range: [runningTotal, runningTotal + bar.value],
    })
    runningTotal += bar.value
  }

  // Bar: Dias CxP (negative, subtracts from running total)
  waterfallData.push({
    label: 'Dias CxP',
    value: -data.diasCxP,
    start: runningTotal,
    end: runningTotal - data.diasCxP,
    type: 'negative',
    range: [runningTotal - data.diasCxP, runningTotal],
  })
  runningTotal -= data.diasCxP

  // Bar: Ciclo de Efectivo (total bar, starts from 0)
  waterfallData.push({
    label: 'Ciclo de Efectivo',
    value: data.cicloEfectivo,
    start: 0,
    end: data.cicloEfectivo,
    type: 'total',
    range: data.cicloEfectivo >= 0 ? [0, data.cicloEfectivo] : [data.cicloEfectivo, 0],
  })

  // Custom shape renderer for waterfall bars
  const WaterfallBarShape = (props: any) => {
    const { x, y, width, height, payload } = props

    let barColor: string = CHART_COLORS.actual
    if (payload.type === 'positive') {
      barColor = CHART_COLORS.actual
    } else if (payload.type === 'negative') {
      barColor = CHART_COLORS.budget
    } else if (payload.type === 'total') {
      barColor = CHART_COLORS.operating
    }

    return (
      <Rectangle
        x={x}
        y={y}
        width={width}
        height={height}
        fill={barColor}
        radius={[4, 4, 0, 0]}
      />
    )
  }

  return (
    <div className="mb-12">
      <h2 className="text-xl font-bold mb-4">Ciclo de Conversion de Efectivo</h2>

      <ResponsiveContainer width="100%" height={400}>
        <BarChart data={waterfallData}>
          <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} />
          <XAxis
            dataKey="label"
            tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
            tickLine={{ stroke: CHART_COLORS.axis }}
          />
          <YAxis
            tick={{ fill: CHART_COLORS.axis }}
            tickLine={{ stroke: CHART_COLORS.axis }}
            tickFormatter={(value) => `${formatNumber(value)} dias`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
            }}
            formatter={(value: any, name: any, props: any) => {
              const bar = props.payload
              return [
                <>
                  <div>{formatNumber(Math.abs(bar.value))} dias</div>
                  <div className="text-xs text-muted-foreground">
                    Total acumulado: {formatNumber(bar.end)} dias
                  </div>
                </>,
                bar.label
              ]
            }}
          />
          <Bar
            dataKey="range"
            shape={<WaterfallBarShape />}
          />
        </BarChart>
      </ResponsiveContainer>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
        <div className="p-3 border rounded">
          <div className="text-xs text-muted-foreground">Dias CxC</div>
          <div className="text-sm font-semibold">{formatNumber(data.diasCxC)} dias</div>
        </div>
        <div className="p-3 border rounded">
          <div className="text-xs text-muted-foreground">Dias Inventario</div>
          <div className="text-sm font-semibold">{formatNumber(data.diasInventario)} dias</div>
          <div className="text-[10px] text-muted-foreground mt-1 space-y-0.5">
            <div>Planta: {formatNumber(data.diasInvPlanta)} d</div>
            <div>Transito: {formatNumber(data.diasInvTransito)} d</div>
            <div>Alm. Fiscal: {formatNumber(data.diasInvAlmacenFiscal)} d</div>
          </div>
        </div>
        <div className="p-3 border rounded">
          <div className="text-xs text-muted-foreground">Dias CxP</div>
          <div className="text-sm font-semibold">{formatNumber(data.diasCxP)} dias</div>
        </div>
        <div className="p-3 border rounded">
          <div className="text-xs text-muted-foreground">Ciclo de Efectivo</div>
          <div className="text-sm font-semibold">{formatNumber(data.cicloEfectivo)} dias</div>
        </div>
      </div>
    </div>
  )
}
