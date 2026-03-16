'use client'

// Validation errors display component
// Groups errors by sheet with expandable sections showing row/column details

import { useState } from 'react'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertCircle, ChevronDown, ChevronRight } from 'lucide-react'
import type { SheetValidationError } from '@/lib/types/excel'

interface ValidationErrorsProps {
  errors: SheetValidationError[]
}

export function ValidationErrors({ errors }: ValidationErrorsProps) {
  // Group errors by sheet
  const errorsBySheet = errors.reduce((acc, error) => {
    const sheet = error.sheet
    if (!acc[sheet]) {
      acc[sheet] = []
    }
    acc[sheet].push(error)
    return acc
  }, {} as Record<string, SheetValidationError[]>)

  const [expandedSheets, setExpandedSheets] = useState<Record<string, boolean>>(
    // Auto-expand first sheet
    Object.keys(errorsBySheet).reduce((acc, sheet, idx) => {
      acc[sheet] = idx === 0
      return acc
    }, {} as Record<string, boolean>)
  )

  const toggleSheet = (sheet: string) => {
    setExpandedSheets(prev => ({
      ...prev,
      [sheet]: !prev[sheet]
    }))
  }

  return (
    <Card className="border-destructive bg-destructive/5">
      <CardHeader>
        <div className="flex items-start gap-4">
          <div className="p-2 rounded-full bg-destructive/10">
            <AlertCircle className="w-6 h-6 text-destructive" />
          </div>
          <div className="flex-1">
            <CardTitle className="text-destructive">
              Validation Failed
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {errors.length} error{errors.length !== 1 ? 's' : ''} found in {Object.keys(errorsBySheet).length} sheet{Object.keys(errorsBySheet).length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {Object.entries(errorsBySheet).map(([sheet, sheetErrors]) => {
          const isExpanded = expandedSheets[sheet]

          return (
            <div key={sheet} className="border rounded-lg overflow-hidden">
              {/* Sheet Header */}
              <button
                onClick={() => toggleSheet(sheet)}
                className="w-full flex items-center justify-between px-4 py-3 bg-muted hover:bg-muted/80 transition-colors text-left"
              >
                <div className="flex items-center gap-2">
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                  <span className="font-medium">{sheet}</span>
                  <span className="text-sm text-muted-foreground">
                    ({sheetErrors.length} error{sheetErrors.length !== 1 ? 's' : ''})
                  </span>
                </div>
              </button>

              {/* Error List */}
              {isExpanded && (
                <div className="divide-y bg-background">
                  {sheetErrors.map((error, idx) => (
                    <div key={idx} className="px-4 py-3 text-sm">
                      <div className="flex items-start gap-2">
                        <span className="text-destructive font-medium shrink-0">
                          Row {error.row}
                        </span>
                        <span className="text-muted-foreground shrink-0">
                          {error.column && `Column: ${error.column}`}
                        </span>
                      </div>
                      <p className="mt-1 text-muted-foreground">
                        {error.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </CardContent>

      <CardFooter>
        <p className="text-sm text-muted-foreground">
          Please fix these errors in your Excel file and try uploading again.
        </p>
      </CardFooter>
    </Card>
  )
}
