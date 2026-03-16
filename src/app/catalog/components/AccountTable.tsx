'use client'

import { useState, useMemo } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Database } from '@/../types/database.types'

type DimAccount = Database['public']['Functions']['get_account_catalog']['Returns'][0]

// Subcategory options for account types that have sub-headers
// Pasivo level 2 accounts can be classified as Corto Plazo or Largo Plazo
const SUBCATEGORY_OPTIONS: Record<string, Array<{ codigo: string; label: string }>> = {
  'Pasivo': [
    { codigo: '000-000-200', label: 'Sin clasificar' },
    { codigo: '000-000-201', label: 'Pasivo Corto Plazo' },
    { codigo: '000-000-202', label: 'Pasivo Largo Plazo' },
  ]
}

interface AccountTableProps {
  accounts: DimAccount[]
  allAccounts: DimAccount[]
  onEdit: (accountId: number, newType: string) => Promise<void>
  onSubcategoryChange: (accountId: number, parentCodigo: string) => Promise<void>
}

const ACCOUNT_TYPES = [
  'Activo',
  'Pasivo',
  'Capital',
  'Ingreso',
  'Costo',
  'Gasto',
  'Otro'
]

type SortField = 'cuenta_codigo' | 'nombre' | 'account_type' | 'level' | 'confidence'
type SortDirection = 'asc' | 'desc'

export default function AccountTable({ accounts, allAccounts, onEdit, onSubcategoryChange }: AccountTableProps) {
  const [editingId, setEditingId] = useState<number | null>(null)
  const [optimisticUpdates, setOptimisticUpdates] = useState<Map<number, string>>(new Map())
  const [sortField, setSortField] = useState<SortField>('cuenta_codigo')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [currentPage, setCurrentPage] = useState(1)
  const rowsPerPage = 50

  const handleEdit = async (accountId: number, newType: string | null) => {
    if (!newType) return

    // Optimistic update
    setOptimisticUpdates(prev => new Map(prev).set(accountId, newType))
    setEditingId(null)

    try {
      await onEdit(accountId, newType)
    } catch (err) {
      // Revert on error
      setOptimisticUpdates(prev => {
        const updated = new Map(prev)
        updated.delete(accountId)
        return updated
      })
      console.error('Failed to update account:', err)
    }
  }

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  const sortedAccounts = useMemo(() => {
    return [...accounts].sort((a, b) => {
      let aVal: any
      let bVal: any

      switch (sortField) {
        case 'cuenta_codigo':
          aVal = a.cuenta_codigo
          bVal = b.cuenta_codigo
          break
        case 'nombre':
          aVal = a.nombre
          bVal = b.nombre
          break
        case 'account_type':
          aVal = optimisticUpdates.get(a.account_id) || a.account_type || ''
          bVal = optimisticUpdates.get(b.account_id) || b.account_type || ''
          break
        case 'level':
          aVal = a.level
          bVal = b.level
          break
        case 'confidence':
          aVal = a.confidence
          bVal = b.confidence
          break
        default:
          return 0
      }

      if (typeof aVal === 'string') {
        return sortDirection === 'asc'
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal)
      } else {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal
      }
    })
  }, [accounts, sortField, sortDirection, optimisticUpdates])

  const paginatedAccounts = useMemo(() => {
    const startIdx = (currentPage - 1) * rowsPerPage
    return sortedAccounts.slice(startIdx, startIdx + rowsPerPage)
  }, [sortedAccounts, currentPage])

  const totalPages = Math.ceil(sortedAccounts.length / rowsPerPage)

  const getConfidenceBadge = (confidence: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive'> = {
      HIGH: 'default',
      MEDIUM: 'secondary',
      LOW: 'destructive'
    }
    return (
      <Badge variant={variants[confidence] || 'secondary'}>
        {confidence}
      </Badge>
    )
  }

  return (
    <div className="space-y-4">
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[150px]">
                <button
                  onClick={() => handleSort('cuenta_codigo')}
                  className="flex items-center gap-1 hover:text-foreground"
                >
                  Cuenta
                  <ArrowUpDown className="h-4 w-4" />
                </button>
              </TableHead>
              <TableHead>
                <button
                  onClick={() => handleSort('nombre')}
                  className="flex items-center gap-1 hover:text-foreground"
                >
                  Nombre
                  <ArrowUpDown className="h-4 w-4" />
                </button>
              </TableHead>
              <TableHead className="w-[140px]">
                <button
                  onClick={() => handleSort('account_type')}
                  className="flex items-center gap-1 hover:text-foreground"
                >
                  Tipo
                  <ArrowUpDown className="h-4 w-4" />
                </button>
              </TableHead>
              <TableHead className="w-[140px]">Subcategoría</TableHead>
              <TableHead className="w-[80px]">
                <button
                  onClick={() => handleSort('level')}
                  className="flex items-center gap-1 hover:text-foreground"
                >
                  Nivel
                  <ArrowUpDown className="h-4 w-4" />
                </button>
              </TableHead>
              <TableHead className="w-[100px]">
                <button
                  onClick={() => handleSort('confidence')}
                  className="flex items-center gap-1 hover:text-foreground"
                >
                  Confianza
                  <ArrowUpDown className="h-4 w-4" />
                </button>
              </TableHead>
              <TableHead className="w-[80px]">Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedAccounts.map((account) => {
              const isEditing = editingId === account.account_id
              const displayType = optimisticUpdates.get(account.account_id) || account.account_type || 'Sin Clasificar'

              return (
                <TableRow key={account.account_id}>
                  <TableCell className="font-mono text-sm">
                    {account.cuenta_codigo}
                  </TableCell>
                  <TableCell>{account.nombre}</TableCell>
                  <TableCell>
                    {isEditing ? (
                      <Select
                        value={displayType}
                        onValueChange={(value: string | null) => handleEdit(account.account_id, value)}
                        onOpenChange={(open: boolean) => !open && setEditingId(null)}
                      >
                        <SelectTrigger className="w-full h-8">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ACCOUNT_TYPES.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <button
                        onClick={() => setEditingId(account.account_id)}
                        className="text-sm px-2 py-1 rounded hover:bg-accent w-full text-left"
                      >
                        {displayType}
                      </button>
                    )}
                  </TableCell>
                  <TableCell>
                    {account.level === 2 && account.account_type && SUBCATEGORY_OPTIONS[account.account_type] ? (
                      <Select
                        value={account.parent_codigo || ''}
                        onValueChange={(value: string | null) => value && onSubcategoryChange(account.account_id, value)}
                      >
                        <SelectTrigger className="w-full h-8 text-xs">
                          <SelectValue placeholder="Asignar..." />
                        </SelectTrigger>
                        <SelectContent>
                          {SUBCATEGORY_OPTIONS[account.account_type]!.map((opt: { codigo: string; label: string }) => (
                            <SelectItem key={opt.codigo} value={opt.codigo}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        {account.parent_codigo ? allAccounts.find(a => a.cuenta_codigo === account.parent_codigo)?.nombre || account.parent_codigo : '—'}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>{account.level}</TableCell>
                  <TableCell>{getConfidenceBadge(account.confidence)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {account.needs_review && (
                        <span className="w-2 h-2 rounded-full bg-amber-500" title="Requiere revisión" />
                      )}
                      {account.user_corrected && (
                        <span className="text-green-600 text-xs">✓</span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      {/* Pagination controls */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          Mostrando {((currentPage - 1) * rowsPerPage) + 1}-{Math.min(currentPage * rowsPerPage, sortedAccounts.length)} de {sortedAccounts.length}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
          >
            <ChevronLeft className="h-4 w-4" />
            Anterior
          </Button>
          <div className="text-sm">
            Página {currentPage} de {totalPages}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
          >
            Siguiente
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
