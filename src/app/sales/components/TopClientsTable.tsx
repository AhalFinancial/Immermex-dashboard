import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { TopClient } from '@/lib/sales/types'
import { CHART_COLORS } from '@/lib/charts/colors'
import { formatWeight, formatCurrency, formatPercentage } from '@/lib/charts/formatters'

interface TopClientsTableProps {
  clients: TopClient[]
}

export function TopClientsTable({ clients }: TopClientsTableProps) {
  if (clients.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Sin datos de clientes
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
            <TableHead>Cliente</TableHead>
            <TableHead className="text-right">Ventas TON</TableHead>
            <TableHead className="text-right">Ventas MXN</TableHead>
            <TableHead className="text-right">TON Año Ant.</TableHead>
            <TableHead className="text-right">MXN Año Ant.</TableHead>
            <TableHead className="text-right">Delta TON %</TableHead>
            <TableHead className="text-right">Delta MXN %</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {clients.map((client, index) => (
            <TableRow key={index}>
              <TableCell className="font-medium">{index + 1}</TableCell>
              <TableCell>{client.client_name}</TableCell>
              <TableCell className="text-right">
                {formatWeight(client.current_ton)}
              </TableCell>
              <TableCell className="text-right">
                {formatCurrency(client.current_mxn)}
              </TableCell>
              <TableCell className="text-right">
                {formatWeight(client.prior_year_ton)}
              </TableCell>
              <TableCell className="text-right">
                {formatCurrency(client.prior_year_mxn)}
              </TableCell>
              <TableCell
                className="text-right"
                style={{ color: getDeltaColor(client.yoy_delta_ton_pct) }}
              >
                {formatPercentage(client.yoy_delta_ton_pct)}
              </TableCell>
              <TableCell
                className="text-right"
                style={{ color: getDeltaColor(client.yoy_delta_mxn_pct) }}
              >
                {formatPercentage(client.yoy_delta_mxn_pct)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
