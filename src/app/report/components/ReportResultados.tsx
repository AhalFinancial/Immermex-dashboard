'use client'

import { useState } from 'react'
import { ComboChart } from '@/components/charts/ComboChart'
import { TrendSection } from '@/app/sales/components/TrendSection'
import { PLTable } from '@/app/profitability/components/PLTable'
import type { SalesTimeSeriesData } from '@/lib/sales/types'
import type { MonthlyPL } from '@/lib/sales/types'

interface ReportResultadosProps {
  salesData: SalesTimeSeriesData
  plData: {
    actual: MonthlyPL | null
    budget: MonthlyPL | null
    priorYear: MonthlyPL | null
  }
}

export function ReportResultados({ salesData, plData }: ReportResultadosProps) {
  const [view, setView] = useState<'mensual' | 'ytd'>('mensual')

  return (
    <section className="report-section">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">1. Resultados</h2>

        {/* Local YTD/Month toggle */}
        <div className="flex items-center gap-2 no-print">
          <button
            onClick={() => setView('mensual')}
            className={`px-3 py-1 text-sm rounded ${
              view === 'mensual'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            Mensual
          </button>
          <button
            onClick={() => setView('ytd')}
            className={`px-3 py-1 text-sm rounded ${
              view === 'ytd'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            YTD
          </button>
        </div>
      </div>

      {/* Ventas TON - Compact Chart */}
      <div className="mb-6">
        <ComboChart
          title="Ventas en Toneladas"
          data={salesData.ventas_ton}
          yAxisLabel="TON"
          valueUnit="weight"
          view={view}
        />
      </div>

      {/* Ventas MXN - Compact Chart */}
      <div className="mb-6">
        <ComboChart
          title="Ventas en MXN"
          data={salesData.ventas_mxn}
          yAxisLabel="MXN"
          valueUnit="currency"
          view={view}
        />
      </div>

      {/* P&L Table */}
      <div className="mb-6">
        <PLTable data={plData} view={view} />
      </div>

      {/* Precio/kg Trend */}
      <div className="mb-6">
        <TrendSection
          title="Precio Promedio por Kilogramo"
          data={salesData.precio_kg}
          yAxisLabel="MXN/kg"
          valueUnit="currency"
        />
      </div>
    </section>
  )
}
