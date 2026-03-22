import { CashFlowStatement } from '@/app/cashflow/components/CashFlowStatement'
import { CashCycleWaterfall } from '@/app/cashflow/components/CashCycleWaterfall'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency, formatPercentage, formatNumber } from '@/lib/charts/formatters'
import type { CashFlowPageData } from '@/lib/cashflow/types'

interface ReportFlujoProps {
  cashFlowData: CashFlowPageData
  year: number
}

export function ReportFlujo({ cashFlowData, year }: ReportFlujoProps) {
  const { currentLiquidity, cashCycle } = cashFlowData

  return (
    <section className="report-section">
      <h2 className="text-2xl font-bold mb-6">2. Flujo de Efectivo</h2>

      {/* Liquidity Indicators - Simple Cards (no sparklines for print) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Razon Circulante</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{currentLiquidity.razonCirculante.toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Prueba Acida</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{currentLiquidity.pruebaAcida.toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Capital de Trabajo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(currentLiquidity.capitalDeTrabajo)}</div>
            <div className="text-xs text-muted-foreground">
              {formatPercentage(currentLiquidity.capitalDeTrabajoRatio)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Ciclo de Efectivo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {cashCycle ? formatNumber(cashCycle.cicloEfectivo) : '--'}
            </div>
            <div className="text-xs text-muted-foreground">dias</div>
          </CardContent>
        </Card>
      </div>

      {/* Cash Flow Statement Table */}
      {cashFlowData.cashFlowSeries.length > 0 && (
        <div className="mb-6">
          <CashFlowStatement cashFlows={cashFlowData.cashFlowSeries} year={year} />
        </div>
      )}

      {/* Cash Conversion Cycle Waterfall */}
      {cashCycle && (
        <div className="mb-6">
          <CashCycleWaterfall data={cashCycle} />
        </div>
      )}
    </section>
  )
}
