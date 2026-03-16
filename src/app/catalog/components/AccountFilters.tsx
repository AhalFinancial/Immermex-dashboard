'use client'

import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Search, Filter } from 'lucide-react'

interface AccountFiltersProps {
  onFilterChange: (filters: {
    search: string
    category: string
    showFlaggedOnly: boolean
  }) => void
  stats: {
    total: number
    flagged: number
    corrected: number
  }
  filters: {
    search: string
    category: string
    showFlaggedOnly: boolean
  }
}

const ACCOUNT_CATEGORIES = [
  { value: 'all', label: 'Todos' },
  { value: 'Activo', label: 'Activo' },
  { value: 'Pasivo', label: 'Pasivo' },
  { value: 'Capital', label: 'Capital' },
  { value: 'Ingreso', label: 'Ingreso' },
  { value: 'Costo', label: 'Costo' },
  { value: 'Gasto', label: 'Gasto' },
  { value: 'Otro', label: 'Otro' }
]

export default function AccountFilters({
  onFilterChange,
  stats,
  filters
}: AccountFiltersProps) {
  const handleSearchChange = (value: string) => {
    onFilterChange({ ...filters, search: value })
  }

  const handleCategoryChange = (value: string | null) => {
    onFilterChange({ ...filters, category: value || 'all' })
  }

  const handleFlaggedToggle = () => {
    onFilterChange({ ...filters, showFlaggedOnly: !filters.showFlaggedOnly })
  }

  return (
    <div className="space-y-4 mb-6">
      <div className="flex flex-wrap gap-3 items-center">
        {/* Search input */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por código o nombre..."
            value={filters.search}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleSearchChange(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Category filter */}
        <Select value={filters.category} onValueChange={handleCategoryChange}>
          <SelectTrigger className="w-[180px]">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Categoría" />
          </SelectTrigger>
          <SelectContent>
            {ACCOUNT_CATEGORIES.map((cat) => (
              <SelectItem key={cat.value} value={cat.value}>
                {cat.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Flagged only toggle */}
        <Button
          variant={filters.showFlaggedOnly ? 'default' : 'outline'}
          onClick={handleFlaggedToggle}
          size="default"
        >
          Solo con revisión pendiente
          {filters.showFlaggedOnly && stats.flagged > 0 && (
            <span className="ml-2 bg-background text-foreground rounded-full px-2 py-0.5 text-xs">
              {stats.flagged}
            </span>
          )}
        </Button>
      </div>

      {/* Stats display */}
      <div className="flex gap-6 text-sm text-muted-foreground">
        <span>
          <strong className="text-foreground">{stats.total}</strong> Total
        </span>
        <span>
          <strong className="text-amber-600">{stats.flagged}</strong> Pendientes
        </span>
        <span>
          <strong className="text-green-600">{stats.corrected}</strong> Corregidos
        </span>
      </div>
    </div>
  )
}
