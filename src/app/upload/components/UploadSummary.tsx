'use client'

// Post-upload success summary card
// Shows period, version, and row counts with link to upload history

import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CheckCircle2, ExternalLink } from 'lucide-react'

interface UploadSummaryProps {
  period: string  // Display format (e.g., "Enero 2026")
  version: number
  rowCounts: Record<string, number>
  onViewHistory: () => void
}

export function UploadSummary({
  period,
  version,
  rowCounts,
  onViewHistory
}: UploadSummaryProps) {
  const sheetLabels: Record<string, string> = {
    balanza: 'Balanza',
    ventas: 'Ventas',
    inv_planta: 'Inv Planta',
    inv_fiscal: 'Inv Fiscal'
  }

  const totalRows = Object.values(rowCounts).reduce((sum, count) => sum + count, 0)

  return (
    <Card className="border-green-200 bg-green-50/50">
      <CardHeader>
        <div className="flex items-start gap-4">
          <div className="p-2 rounded-full bg-green-100">
            <CheckCircle2 className="w-6 h-6 text-green-600" />
          </div>
          <div className="flex-1">
            <CardTitle className="text-green-900">
              Upload Successful
            </CardTitle>
            <p className="text-sm text-green-700 mt-1">
              {period} <span className="font-mono">v{version}</span>
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="space-y-3">
          <p className="text-sm font-medium text-green-900">
            Rows Loaded: {totalRows.toLocaleString()}
          </p>

          <div className="space-y-2">
            {Object.keys(sheetLabels).map((key) => {
              const label = sheetLabels[key]
              const count = rowCounts[key] || 0

              return (
                <div key={key} className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">{label}</span>
                  <span className="font-medium">{count.toLocaleString()}</span>
                </div>
              )
            })}
          </div>
        </div>
      </CardContent>

      <CardFooter>
        <Button
          variant="outline"
          size="sm"
          onClick={onViewHistory}
          className="w-full gap-2"
        >
          View Upload History
          <ExternalLink className="w-4 h-4" />
        </Button>
      </CardFooter>
    </Card>
  )
}
