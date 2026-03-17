import { Card } from '@/components/ui/card'
import { formatCurrency, formatWeight, formatPercentage } from '@/lib/charts/formatters'

interface SalesKPISummaryProps {
  ventasTon: number
  ventasMxn: number
  grossMarginPct: number
  precioKg: number
  operatingMarginPct: number
  netMarginPct: number
}

export function SalesKPISummary({
  ventasTon,
  ventasMxn,
  grossMarginPct,
  precioKg,
  operatingMarginPct,
  netMarginPct,
}: SalesKPISummaryProps) {
  return (
    <div className="grid grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
      <Card className="p-4">
        <div className="text-xs text-muted-foreground mb-1">Ventas TON</div>
        <div className="text-xl font-bold">{formatWeight(ventasTon)}</div>
      </Card>
      <Card className="p-4">
        <div className="text-xs text-muted-foreground mb-1">Ventas MXN</div>
        <div className="text-xl font-bold">{formatCurrency(ventasMxn)}</div>
      </Card>
      <Card className="p-4">
        <div className="text-xs text-muted-foreground mb-1">Margen Bruto</div>
        <div className="text-xl font-bold">{formatPercentage(grossMarginPct)}</div>
      </Card>
      <Card className="p-4">
        <div className="text-xs text-muted-foreground mb-1">Precio/kg</div>
        <div className="text-xl font-bold">{formatCurrency(precioKg)}</div>
      </Card>
      <Card className="p-4">
        <div className="text-xs text-muted-foreground mb-1">Margen Operativo</div>
        <div className="text-xl font-bold">{formatPercentage(operatingMarginPct)}</div>
      </Card>
      <Card className="p-4">
        <div className="text-xs text-muted-foreground mb-1">Margen Neto</div>
        <div className="text-xl font-bold">{formatPercentage(netMarginPct)}</div>
      </Card>
    </div>
  )
}
