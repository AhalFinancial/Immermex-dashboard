'use client'

// Upload history component with expandable rows, year grouping, and delete
// Shows all uploads sorted by period (newest first), grouped by year

import { useState } from 'react'
import { ChevronDown, ChevronRight, Trash2, Check, X, Clock, AlertTriangle } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { deleteBatch, type BatchRecord } from '../history/actions'
import { useRouter } from 'next/navigation'

interface UploadHistoryProps {
  batches: BatchRecord[]
}

/**
 * Upload history component with year grouping, expandable rows, and delete capability
 */
export function UploadHistory({ batches }: UploadHistoryProps) {
  const router = useRouter()
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set())
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [batchToDelete, setBatchToDelete] = useState<BatchRecord | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Group batches by year
  const batchesByYear = batches.reduce((acc, batch) => {
    const year = batch.batch_key.substring(0, 4)
    if (!acc[year]) {
      acc[year] = []
    }
    acc[year].push(batch)
    return acc
  }, {} as Record<string, BatchRecord[]>)

  // Sort years descending
  const years = Object.keys(batchesByYear).sort((a, b) => parseInt(b) - parseInt(a))

  const toggleRow = (batchId: number) => {
    const newExpanded = new Set(expandedRows)
    if (newExpanded.has(batchId)) {
      newExpanded.delete(batchId)
    } else {
      newExpanded.add(batchId)
    }
    setExpandedRows(newExpanded)
  }

  const openDeleteDialog = (batch: BatchRecord) => {
    setBatchToDelete(batch)
    setDeleteDialogOpen(true)
  }

  const closeDeleteDialog = () => {
    setDeleteDialogOpen(false)
    setBatchToDelete(null)
  }

  const handleDelete = async () => {
    if (!batchToDelete) return

    setDeleting(true)
    try {
      const result = await deleteBatch(batchToDelete.batch_id)

      if (result.success) {
        closeDeleteDialog()
        router.refresh()
      } else {
        alert(`Failed to delete: ${result.error}`)
      }
    } catch (error) {
      alert('An error occurred while deleting the batch')
    } finally {
      setDeleting(false)
    }
  }

  const formatPeriodDisplay = (batchKey: string): string => {
    const [year, month] = batchKey.split('-')
    const monthNames = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ]
    const monthName = monthNames[parseInt(month) - 1] || month
    return `${monthName} ${year}`
  }

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString)
    return date.toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <Check className="w-3 h-3" />
            Completado
          </span>
        )
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
            <X className="w-3 h-3" />
            Fallido
          </span>
        )
      case 'processing':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <Clock className="w-3 h-3" />
            Procesando
          </span>
        )
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
            {status}
          </span>
        )
    }
  }

  const getSheetLabel = (key: string): string => {
    const labels: Record<string, string> = {
      'Balanza': 'Balanza',
      'Ventas': 'Ventas',
      'Inv Planta': 'Inv Planta',
      'Inv Fiscal': 'Inv Fiscal',
      'balanza': 'Balanza',
      'ventas': 'Ventas',
      'inv_planta': 'Inv Planta',
      'inv_fiscal': 'Inv Fiscal'
    }
    return labels[key] || key
  }

  return (
    <>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="w-12 px-4 py-3"></th>
                <th className="text-left px-4 py-3 text-sm font-semibold text-gray-900">Periodo</th>
                <th className="text-left px-4 py-3 text-sm font-semibold text-gray-900">Fecha de Carga</th>
                <th className="text-left px-4 py-3 text-sm font-semibold text-gray-900">Versión</th>
                <th className="text-left px-4 py-3 text-sm font-semibold text-gray-900">Estado</th>
                <th className="w-24 px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {years.map((year) => (
                <YearGroup
                  key={year}
                  year={year}
                  batches={batchesByYear[year]}
                  expandedRows={expandedRows}
                  toggleRow={toggleRow}
                  formatPeriodDisplay={formatPeriodDisplay}
                  formatDate={formatDate}
                  getStatusBadge={getStatusBadge}
                  getSheetLabel={getSheetLabel}
                  openDeleteDialog={openDeleteDialog}
                />
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Delete confirmation dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              Eliminar datos de {batchToDelete ? formatPeriodDisplay(batchToDelete.batch_key) : ''}?
            </DialogTitle>
            <DialogDescription>
              Esta acción eliminará todos los datos cargados para este periodo (v{batchToDelete?.version}).
              No se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={closeDeleteDialog} disabled={deleting}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Eliminando...' : 'Eliminar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

/**
 * Year group component - renders batches for a specific year
 */
function YearGroup({
  year,
  batches,
  expandedRows,
  toggleRow,
  formatPeriodDisplay,
  formatDate,
  getStatusBadge,
  getSheetLabel,
  openDeleteDialog,
}: {
  year: string
  batches: BatchRecord[]
  expandedRows: Set<number>
  toggleRow: (id: number) => void
  formatPeriodDisplay: (key: string) => string
  formatDate: (date: string) => string
  getStatusBadge: (status: string) => React.ReactElement
  getSheetLabel: (key: string) => string
  openDeleteDialog: (batch: BatchRecord) => void
}) {
  return (
    <>
      {/* Year header */}
      <tr className="bg-gray-100">
        <td colSpan={6} className="px-4 py-2 font-semibold text-gray-700">
          {year}
        </td>
      </tr>

      {/* Batch rows */}
      {batches.map((batch) => {
        const isExpanded = expandedRows.has(batch.batch_id)
        const canDelete = batch.status === 'completed'

        return (
          <>
            {/* Main row */}
            <tr key={batch.batch_id} className="hover:bg-gray-50">
              <td className="px-4 py-3">
                <button
                  onClick={() => toggleRow(batch.batch_id)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </button>
              </td>
              <td className="px-4 py-3 text-sm font-medium text-gray-900">
                {formatPeriodDisplay(batch.batch_key)}
              </td>
              <td className="px-4 py-3 text-sm text-gray-600">
                {formatDate(batch.uploaded_at)}
              </td>
              <td className="px-4 py-3">
                <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-blue-100 text-blue-800">
                  v{batch.version}
                </span>
              </td>
              <td className="px-4 py-3">
                {getStatusBadge(batch.status)}
              </td>
              <td className="px-4 py-3 text-right">
                {canDelete && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openDeleteDialog(batch)}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </td>
            </tr>

            {/* Expanded detail row */}
            {isExpanded && (
              <tr className="bg-gray-50">
                <td colSpan={6} className="px-4 py-4">
                  <div className="ml-8 space-y-2">
                    <div className="text-sm text-gray-600">
                      <span className="font-medium">Archivo:</span> {batch.file_name || 'N/A'}
                    </div>

                    {batch.status === 'completed' && batch.row_counts && (
                      <div>
                        <div className="text-sm font-medium text-gray-700 mb-2">Filas cargadas por hoja:</div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                          {Object.entries(batch.row_counts).map(([sheet, count]) => (
                            <div key={sheet} className="bg-white rounded-md border border-gray-200 px-3 py-2">
                              <div className="text-xs text-gray-600">{getSheetLabel(sheet)}</div>
                              <div className="text-lg font-semibold text-gray-900">{count.toLocaleString()}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {batch.status === 'failed' && batch.error_message && (
                      <div className="bg-red-50 border border-red-200 rounded-md p-3">
                        <div className="text-sm font-medium text-red-800 mb-1">Error:</div>
                        <div className="text-sm text-red-700">{batch.error_message}</div>
                      </div>
                    )}

                    {batch.completed_at && (
                      <div className="text-xs text-gray-500">
                        Completado: {formatDate(batch.completed_at)}
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </>
        )
      })}
    </>
  )
}
