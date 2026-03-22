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
  return (
    <section className="report-section">
      <h2 className="text-2xl font-bold mb-6">1. Resultados</h2>

      {/* Ventas TON - Compact Chart */}
      <div className="mb-6">
        <ComboChart
          title="Ventas en Toneladas"
          data={salesData.ventas_ton}
          yAxisLabel="TON"
          valueUnit="weight"
          view="mensual"
        />
      </div>

      {/* Ventas MXN - Compact Chart */}
      <div className="mb-6">
        <ComboChart
          title="Ventas en MXN"
          data={salesData.ventas_mxn}
          yAxisLabel="MXN"
          valueUnit="currency"
          view="mensual"
        />
      </div>

      {/* P&L Table */}
      <div className="mb-6">
        <PLTable data={plData} view="mensual" />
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
