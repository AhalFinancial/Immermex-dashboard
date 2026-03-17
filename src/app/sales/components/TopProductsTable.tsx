import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { TopProduct } from '@/lib/sales/types'
import { CHART_COLORS } from '@/lib/charts/colors'
import { formatWeight, formatPercentage } from '@/lib/charts/formatters'

interface TopProductsTableProps {
  products: TopProduct[]
}

export function TopProductsTable({ products }: TopProductsTableProps) {
  if (products.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Sin datos de productos
      </div>
    )
  }

  // Determine delta color
  const getDeltaColor = (value: number) => {
    return value >= 0 ? CHART_COLORS.positive : CHART_COLORS.negative
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">#</TableHead>
            <TableHead>Producto</TableHead>
            <TableHead className="text-right">Volumen TON</TableHead>
            <TableHead className="text-right">TON Año Ant.</TableHead>
            <TableHead className="text-right">Delta %</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product, index) => (
            <TableRow key={index}>
              <TableCell className="font-medium">{index + 1}</TableCell>
              <TableCell>{product.product_name}</TableCell>
              <TableCell className="text-right">
                {formatWeight(product.current_ton)}
              </TableCell>
              <TableCell className="text-right">
                {formatWeight(product.prior_year_ton)}
              </TableCell>
              <TableCell
                className="text-right"
                style={{ color: getDeltaColor(product.yoy_delta_pct) }}
              >
                {formatPercentage(product.yoy_delta_pct)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
