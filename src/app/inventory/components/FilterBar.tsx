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
import type { FilterState } from '@/lib/inventory/types'

interface FilterBarProps {
  filters: FilterState
  onFilterChange: (filters: FilterState) => void
  availableFamilias: string[]
}

export function FilterBar({ filters, onFilterChange, availableFamilias }: FilterBarProps) {
  const handleSearchChange = (value: string) => {
    onFilterChange({ ...filters, search: value })
  }

  const handleFamiliaChange = (value: string | null) => {
    onFilterChange({ ...filters, familia: value || 'all' })
  }

  const handleTonMinChange = (value: string) => {
    onFilterChange({ ...filters, tonMin: value })
  }

  const handleTonMaxChange = (value: string) => {
    onFilterChange({ ...filters, tonMax: value })
  }

  const handleStagnantToggle = () => {
    onFilterChange({ ...filters, showStagnantOnly: !filters.showStagnantOnly })
  }

  return (
    <div className="flex flex-wrap gap-3 items-center p-4 border rounded-lg bg-muted/20">
      {/* Search input */}
      <div className="relative flex-1 min-w-[200px]">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por código o producto..."
          value={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Familia filter */}
      <Select value={filters.familia} onValueChange={handleFamiliaChange}>
        <SelectTrigger className="w-[180px]">
          <Filter className="h-4 w-4 mr-2" />
          <SelectValue placeholder="Familia" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todas</SelectItem>
          {availableFamilias.map((familia) => (
            <SelectItem key={familia} value={familia}>
              {familia}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* TON min */}
      <Input
        type="number"
        placeholder="TON mín"
        value={filters.tonMin}
        onChange={(e) => handleTonMinChange(e.target.value)}
        className="w-[120px]"
      />

      {/* TON max */}
      <Input
        type="number"
        placeholder="TON máx"
        value={filters.tonMax}
        onChange={(e) => handleTonMaxChange(e.target.value)}
        className="w-[120px]"
      />

      {/* Stagnant toggle */}
      <Button
        variant={filters.showStagnantOnly ? 'default' : 'outline'}
        onClick={handleStagnantToggle}
        size="default"
      >
        Solo estancado (&lt; 200mm)
      </Button>
    </div>
  )
}
