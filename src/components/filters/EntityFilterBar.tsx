'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { MultiSelectFilter } from '@/components/filters/MultiSelectFilter'
import { useCascadedOptions } from '@/lib/filters/cascading'
import type { CascadeOptions, EntityFilterState } from '@/lib/filters/types'

interface EntityFilterBarProps {
  cascadeOptions: CascadeOptions
}

export function EntityFilterBar({ cascadeOptions }: EntityFilterBarProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  // Read current filter state from URL params
  const filters: EntityFilterState = {
    clients: searchParams.get('client')?.split(',').filter(Boolean) || [],
    familias: searchParams.get('familia')?.split(',').filter(Boolean) || [],
    products: searchParams.get('product')?.split(',').filter(Boolean) || [],
    anchos: searchParams.get('ancho')?.split(',').filter(Boolean) || [],
  }

  // Compute cascaded options
  const { availableFamilias, availableProducts, availableAnchos } = useCascadedOptions(
    filters,
    cascadeOptions
  )

  // Compute disabled options (options not in available list)
  const disabledFamilias = cascadeOptions.allFamilias.filter(
    f => !availableFamilias.includes(f)
  )
  const disabledProducts = cascadeOptions.allProducts
    .map(p => p.code)
    .filter(code => !availableProducts.includes(code))
  const disabledAnchos = cascadeOptions.allAnchos.filter(
    a => !availableAnchos.includes(a)
  )

  const handleClearFilters = () => {
    const params = new URLSearchParams(searchParams.toString())
    params.delete('client')
    params.delete('familia')
    params.delete('product')
    params.delete('ancho')
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <div className="flex flex-wrap gap-3 items-center p-4 border rounded-lg bg-muted/20">
      <MultiSelectFilter
        label="Cliente"
        paramKey="client"
        options={cascadeOptions.allClients}
      />

      <MultiSelectFilter
        label="Familia"
        paramKey="familia"
        options={cascadeOptions.allFamilias}
        disabledOptions={disabledFamilias}
      />

      <MultiSelectFilter
        label="Producto"
        paramKey="product"
        options={cascadeOptions.allProducts.map(p => p.code)}
        disabledOptions={disabledProducts}
      />

      <MultiSelectFilter
        label="Ancho"
        paramKey="ancho"
        options={cascadeOptions.allAnchos}
        disabledOptions={disabledAnchos}
      />

      <Button variant="ghost" size="sm" onClick={handleClearFilters}>
        Limpiar filtros
      </Button>
    </div>
  )
}
