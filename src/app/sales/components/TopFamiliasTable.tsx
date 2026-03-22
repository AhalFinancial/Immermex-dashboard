import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { TopFamilia } from '@/lib/sales/types'
import { CHART_COLORS } from '@/lib/charts/colors'
import { formatWeight, formatCurrency, formatPercentage } from '@/lib/charts/formatters'

interface TopFamiliasTableProps {
  familias: TopFamilia[]
}

export function TopFamiliasTable({ familias }: TopFamiliasTableProps) {
  if (familias.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Sin datos de familias
      </div>
    )
  }

  const getDeltaColor = (value: number) => {
    return value >= 0 ? CHART_COLORS.positive : CHART_COLORS.negative
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">#</TableHead>
            <TableHead>Familia</TableHead>
            <TableHead className="text-right">Ventas TON</TableHead>
            <TableHead className="text-right">Ventas MXN</TableHead>
            <TableHead className="text-right">TON Año Ant.</TableHead>
            <TableHead className="text-right">MXN Año Ant.</TableHead>
            <TableHead className="text-right">Delta TON %</TableHead>
            <TableHead className="text-right">Delta MXN %</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {familias.map((familia, index) => (
            <TableRow key={index}>
              <TableCell className="font-medium">{index + 1}</TableCell>
              <TableCell>{familia.familia_name}</TableCell>
              <TableCell className="text-right">
                {formatWeight(familia.current_ton)}
              </TableCell>
              <TableCell className="text-right">
                {formatCurrency(familia.current_mxn)}
              </TableCell>
              <TableCell className="text-right">
                {formatWeight(familia.prior_year_ton)}
              </TableCell>
              <TableCell className="text-right">
                {formatCurrency(familia.prior_year_mxn)}
              </TableCell>
              <TableCell
                className="text-right"
                style={{ color: getDeltaColor(familia.yoy_delta_ton_pct) }}
              >
                {formatPercentage(familia.yoy_delta_ton_pct)}
              </TableCell>
              <TableCell
                className="text-right"
                style={{ color: getDeltaColor(familia.yoy_delta_mxn_pct) }}
              >
                {formatPercentage(familia.yoy_delta_mxn_pct)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
