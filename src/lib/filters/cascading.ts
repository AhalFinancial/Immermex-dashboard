// Cascading Filter Logic
// Compute available options based on current filter selections

import { useMemo } from 'react'
import type { EntityFilterState, CascadeOptions } from './types'

export function useCascadedOptions(filters: EntityFilterState, options: CascadeOptions) {
  const availableFamilias = useMemo(() => {
    if (filters.clients.length === 0) return options.allFamilias
    const clientSales = options.salesData.filter(s => filters.clients.includes(s.client))
    return [...new Set(clientSales.map(s => s.familia))]
  }, [filters.clients, options.allFamilias, options.salesData])

  const availableProducts = useMemo(() => {
    let products = options.allProducts
    if (filters.familias.length > 0) {
      products = products.filter(p => filters.familias.includes(p.familia))
    }
    if (filters.clients.length > 0) {
      const clientProducts = new Set(
        options.salesData
          .filter(s => filters.clients.includes(s.client))
          .map(s => s.product)
      )
      products = products.filter(p => clientProducts.has(p.code))
    }
    return products.map(p => p.code)
  }, [filters.familias, filters.clients, options.allProducts, options.salesData])

  const availableAnchos = useMemo(() => {
    if (filters.clients.length === 0 && filters.familias.length === 0) return options.allAnchos
    let salesSubset = options.salesData
    if (filters.clients.length > 0) {
      salesSubset = salesSubset.filter(s => filters.clients.includes(s.client))
    }
    if (filters.familias.length > 0) {
      salesSubset = salesSubset.filter(s => filters.familias.includes(s.familia))
    }
    return [...new Set(salesSubset.map(s => s.ancho))]
  }, [filters.clients, filters.familias, options.allAnchos, options.salesData])

  return { availableFamilias, availableProducts, availableAnchos }
}
