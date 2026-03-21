'use client'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { LiabilityAccount } from '@/lib/capital/types'
import { formatCurrency } from '@/lib/charts/formatters'

interface LiabilitiesDetailProps {
  accounts: LiabilityAccount[]
}

/** Summary/total accounts have short codes (3 digits or less) */
function isSummaryAccount(code: string): boolean {
  return code.replace(/-/g, '').length <= 3
}

export function LiabilitiesDetail({ accounts }: LiabilitiesDetailProps) {
  if (accounts.length === 0) {
    return (
      <div className="border rounded-lg p-6 text-center text-muted-foreground">
        No se encontraron cuentas de pasivo
      </div>
    )
  }

  return (
    <div className="overflow-x-auto border rounded-lg">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-xs">Cuenta</TableHead>
            <TableHead className="text-xs">Nombre</TableHead>
            <TableHead className="text-xs text-right">Periodo Actual</TableHead>
            <TableHead className="text-xs text-right">Año Anterior</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {accounts.map((account) => {
            const isSummary = isSummaryAccount(account.cuentaCodigo)
            return (
              <TableRow
                key={account.cuentaCodigo}
                className={isSummary ? 'bg-slate-100 dark:bg-slate-800 font-medium' : ''}
              >
                <TableCell className="text-xs font-mono">{account.cuentaCodigo}</TableCell>
                <TableCell className="text-xs">{account.cuentaNombre}</TableCell>
                <TableCell
                  className={`text-xs text-right tabular-nums ${
                    account.currentBalance < 0 ? 'text-red-600' : ''
                  }`}
                >
                  {formatCurrency(account.currentBalance)}
                </TableCell>
                <TableCell
                  className={`text-xs text-right tabular-nums ${
                    account.priorYearBalance !== null && account.priorYearBalance < 0
                      ? 'text-red-600'
                      : ''
                  }`}
                >
                  {account.priorYearBalance !== null
                    ? formatCurrency(account.priorYearBalance)
                    : '-'}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
