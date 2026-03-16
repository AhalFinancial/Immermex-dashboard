'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { TreePine, Table2 } from 'lucide-react'
import AccountTree from './components/AccountTree'
import AccountTable from './components/AccountTable'
import AccountFilters from './components/AccountFilters'
import { updateAccountMapping } from './actions'
import type { Database } from '@/../types/database.types'

type DimAccount = Database['public']['Functions']['get_account_catalog']['Returns'][0]

interface CatalogClientProps {
  accounts: DimAccount[]
  stats: {
    total: number
    flagged: number
    corrected: number
  }
}

export default function CatalogClient({ accounts, stats }: CatalogClientProps) {
  const router = useRouter()
  const [viewMode, setViewMode] = useState<'table' | 'tree'>('table')
  const [filters, setFilters] = useState({
    search: '',
    category: 'all',
    showFlaggedOnly: false
  })

  const filteredAccounts = useMemo(() => {
    return accounts.filter((account) => {
      // Search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase()
        if (
          !account.cuenta_codigo.toLowerCase().includes(searchLower) &&
          !account.nombre.toLowerCase().includes(searchLower)
        ) {
          return false
        }
      }

      // Category filter
      if (filters.category !== 'all' && account.account_type !== filters.category) {
        return false
      }

      // Flagged only filter
      if (filters.showFlaggedOnly && !account.needs_review) {
        return false
      }

      return true
    })
  }, [accounts, filters])

  const handleEdit = async (accountId: number, newType: string) => {
    const result = await updateAccountMapping({
      accountId,
      accountType: newType
    })

    if (result.success) {
      router.refresh()
    } else {
      console.error('Failed to update account:', result.error)
      throw new Error(result.error)
    }
  }

  const handleSubcategoryChange = async (accountId: number, parentCodigo: string) => {
    const account = accounts.find(a => a.account_id === accountId)
    if (!account) return

    const result = await updateAccountMapping({
      accountId,
      accountType: account.account_type || 'Otro',
      parentCodigo
    })

    if (result.success) {
      router.refresh()
    } else {
      console.error('Failed to update subcategory:', result.error)
      throw new Error(result.error)
    }
  }

  if (accounts.length === 0) {
    return (
      <div className="container mx-auto py-8">
        <h1 className="text-3xl font-bold mb-6">Catálogo de Cuentas</h1>
        <div className="text-center py-12 text-muted-foreground border rounded-lg">
          <p className="text-lg mb-2">No hay cuentas registradas</p>
          <p className="text-sm">
            Sube un archivo Excel en la página de carga para comenzar.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Catálogo de Cuentas</h1>

      {/* View toggle */}
      <div className="flex gap-2 mb-6">
        <Button
          variant={viewMode === 'tree' ? 'default' : 'outline'}
          onClick={() => setViewMode('tree')}
          size="default"
        >
          <TreePine className="h-4 w-4 mr-2" />
          Árbol
        </Button>
        <Button
          variant={viewMode === 'table' ? 'default' : 'outline'}
          onClick={() => setViewMode('table')}
          size="default"
        >
          <Table2 className="h-4 w-4 mr-2" />
          Tabla
        </Button>
      </div>

      {/* Filters */}
      <AccountFilters
        onFilterChange={setFilters}
        stats={stats}
        filters={filters}
      />

      {/* Conditional view */}
      {viewMode === 'tree' ? (
        <AccountTree accounts={filteredAccounts} onEdit={handleEdit} />
      ) : (
        <AccountTable
          accounts={filteredAccounts}
          allAccounts={accounts}
          onEdit={handleEdit}
          onSubcategoryChange={handleSubcategoryChange}
        />
      )}
    </div>
  )
}
