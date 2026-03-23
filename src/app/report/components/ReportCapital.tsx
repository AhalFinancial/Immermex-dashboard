import { BalanceSheetTable } from '@/app/capital/components/BalanceSheetTable'
import { CompositionBars } from '@/app/capital/components/CompositionBars'
import { LiabilitiesDetail } from '@/app/capital/components/LiabilitiesDetail'
import { SolvencyTrendSection } from '@/app/capital/components/SolvencyTrendSection'
import type { CapitalPageData } from '@/lib/capital/types'

interface ReportCapitalProps {
  capitalData: CapitalPageData
  year: number
  month: number
}

export function ReportCapital({ capitalData, year, month }: ReportCapitalProps) {
  return (
    <section className="report-section">
      <h2 className="text-2xl font-bold mb-6">3. Estructura de Capital</h2>

      {/* Balance Sheet Table */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-3">Balance General</h3>
        <BalanceSheetTable data={capitalData.balanceSheet} accounts={capitalData.allAccounts} year={year} month={month} />
      </div>

      {/* Composition Bars */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-3">Composicion de Activos y Pasivos</h3>
        <CompositionBars data={capitalData.balanceSheet} />
      </div>

      {/* Liabilities Detail */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-3">Detalle de Pasivos</h3>
        <LiabilitiesDetail accounts={capitalData.liabilityAccounts} />
      </div>

      {/* Solvency Trend Chart */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-3">Tendencia de Indicadores de Solvencia</h3>
        <SolvencyTrendSection series={capitalData.solvencySeries} />
      </div>
    </section>
  )
}
