'use client'

import { useState } from 'react'
import { ComboChart } from '@/components/charts/ComboChart'
import { TrendSection } from '@/app/sales/components/TrendSection'
import { PLTable } from '@/app/profitability/components/PLTable'
import type { SalesTimeSeriesData } from '@/lib/sales/types'
import type { MonthlyPL, MonthlyMetric } from '@/lib/sales/types'

interface ReportResultadosProps {
  salesData: SalesTimeSeriesData
  actualPLSeries: MonthlyPL[]
  priorYearPLSeries: MonthlyPL[]
  year: number
  currentMonth: number
}

/**
 * Computes 12-month rolling average for actual values.
 * Shows rolling average trend to smooth out month-to-month volatility.
 */
function compute12MonthRolling(data: MonthlyMetric[]): MonthlyMetric[] {
  return data.map((item, idx) => {
    // Compute rolling average using last 12 months (or available months if less than 12)
    const windowStart = Math.max(0, idx - 11)
    const window = data.slice(windowStart, idx + 1).filter(m => m.actual !== null)
    const avg = window.length > 0
      ? window.reduce((sum, m) => sum + (m.actual || 0), 0) / window.length
      : null

    return {
      ...item,
      actual: avg,
    }
  })
}

export function ReportResultados({ salesData, actualPLSeries, priorYearPLSeries, year, currentMonth }: ReportResultadosProps) {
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
        <PLTable actualSeries={actualPLSeries} budgetSeries={[]} priorYearSeries={priorYearPLSeries} year={year} currentMonth={currentMonth} />
      </div>

      {/* Precio/kg Trend with 12-month rolling average */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-3">Precio Promedio por Kilogramo - Tendencia 12 Meses</h3>
        <TrendSection
          title=""
          data={compute12MonthRolling(salesData.precio_kg)}
          yAxisLabel="MXN/kg"
          valueUnit="currency"
        />
      </div>
    </section>
  )
}
