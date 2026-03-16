'use client'

// Period confirmation dialog for upload
// Shows detected period, handles re-upload warnings with row count diff

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { AlertTriangle } from 'lucide-react'
import type { Period } from '@/lib/types/excel'

interface PeriodConfirmationProps {
  open: boolean
  period: Period
  isReupload: boolean
  existingData?: {
    version: number
    rowCounts: Record<string, number>
  }
  newRowCounts: Record<string, number>
  onConfirm: () => void
  onCancel: () => void
}

export function PeriodConfirmation({
  open,
  period,
  isReupload,
  existingData,
  newRowCounts,
  onConfirm,
  onCancel
}: PeriodConfirmationProps) {
  const sheetLabels: Record<string, string> = {
    balanza: 'Balanza',
    ventas: 'Ventas',
    inv_planta: 'Inv Planta',
    inv_fiscal: 'Inv Fiscal'
  }

  return (
    <Dialog open={open} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl">
            Confirm Upload Period
          </DialogTitle>
          <DialogDescription>
            {isReupload ? (
              <span className="text-destructive font-medium">
                This will replace existing data for this period
              </span>
            ) : (
              'Please confirm the detected period before loading data'
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Period Display */}
          <div className="flex items-center gap-3 p-4 bg-muted rounded-lg">
            <div className="flex-1">
              <p className="text-sm text-muted-foreground">Period</p>
              <p className="text-lg font-bold">{period.display}</p>
            </div>
            {isReupload && existingData && (
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Current Version</p>
                <p className="text-lg font-bold">v{existingData.version}</p>
              </div>
            )}
          </div>

          {/* Re-upload Warning */}
          {isReupload && existingData && (
            <div className="flex gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
              <div className="space-y-2 flex-1">
                <p className="text-sm font-medium text-destructive">
                  Warning: This will delete existing data
                </p>
                <p className="text-xs text-muted-foreground">
                  The current version (v{existingData.version}) will be replaced with a new version (v{existingData.version + 1}).
                  All data for {period.display} will be permanently deleted and replaced.
                </p>
              </div>
            </div>
          )}

          {/* Row Counts Comparison */}
          <div className="space-y-2">
            <p className="text-sm font-medium">
              {isReupload ? 'Row Count Comparison' : 'Rows to Load'}
            </p>
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted">
                  <tr>
                    <th className="text-left px-4 py-2 font-medium">Sheet</th>
                    {isReupload && existingData && (
                      <th className="text-right px-4 py-2 font-medium">Current</th>
                    )}
                    <th className="text-right px-4 py-2 font-medium">New</th>
                    {isReupload && existingData && (
                      <th className="text-right px-4 py-2 font-medium">Diff</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {Object.keys(sheetLabels).map((key) => {
                    const label = sheetLabels[key]
                    const newCount = newRowCounts[key] || 0
                    const oldCount = existingData?.rowCounts[key] || 0
                    const diff = newCount - oldCount

                    return (
                      <tr key={key}>
                        <td className="px-4 py-2">{label}</td>
                        {isReupload && existingData && (
                          <td className="text-right px-4 py-2 text-muted-foreground">
                            {oldCount.toLocaleString()}
                          </td>
                        )}
                        <td className="text-right px-4 py-2 font-medium">
                          {newCount.toLocaleString()}
                        </td>
                        {isReupload && existingData && (
                          <td className={`text-right px-4 py-2 font-medium ${
                            diff > 0 ? 'text-green-600' : diff < 0 ? 'text-red-600' : 'text-muted-foreground'
                          }`}>
                            {diff > 0 ? '+' : ''}{diff.toLocaleString()}
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            variant={isReupload ? 'destructive' : 'default'}
            onClick={onConfirm}
          >
            {isReupload ? 'Replace Existing Data' : 'Load Data'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
