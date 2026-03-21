import type { PlantInventoryRow, FiscalInventoryRow, FamiliaGroup, PlantProduct, FiscalProduct, FilterState } from './types'

// STAGNANT_THRESHOLD: items with ancho < 200mm are considered stagnant (per D-04)
const STAGNANT_THRESHOLD = 200

/** Convert KGS to TON (per D-09, consistent with Overview dashboard) */
export function kgsToTon(kgs: number): number {
  return kgs / 1000
}

/** Parse ancho string to number, returns NaN for null/empty/non-numeric */
function parseAncho(ancho: string | null): number {
  if (!ancho) return NaN
  return parseInt(ancho, 10)
}

/** Check if item is stagnant: ancho is numeric AND < 200 (per D-04, D-12) */
function isStagnant(ancho: string | null): boolean {
  const num = parseAncho(ancho)
  return !isNaN(num) && num < STAGNANT_THRESHOLD
}

/** Group plant inventory rows by familia. Sort by totalTON descending. */
export function groupPlantByFamilia(rows: PlantInventoryRow[]): FamiliaGroup<PlantProduct>[] {
  const groups = new Map<string, FamiliaGroup<PlantProduct>>()

  for (const row of rows) {
    const familiaKey = row.familia || 'Sin Familia'
    const tonValue = kgsToTon(row.existencia)
    const stagnant = isStagnant(row.ancho)

    if (!groups.has(familiaKey)) {
      groups.set(familiaKey, {
        familia: familiaKey,
        totalTON: 0,
        stagnantTON: 0,
        productCount: 0,
        products: [],
      })
    }

    const group = groups.get(familiaKey)!
    group.totalTON += tonValue
    group.stagnantTON += stagnant ? tonValue : 0
    group.productCount += 1
    group.products.push({
      codigo: row.codigo,
      producto: row.producto || '',
      ton: tonValue,
      ancho: row.ancho || 'N/A',
    })
  }

  return Array.from(groups.values()).sort((a, b) => b.totalTON - a.totalTON)
}

/** Group fiscal inventory rows by familia. Sort by totalTON descending. */
export function groupFiscalByFamilia(rows: FiscalInventoryRow[]): FamiliaGroup<FiscalProduct>[] {
  const groups = new Map<string, FamiliaGroup<FiscalProduct>>()

  for (const row of rows) {
    const familiaKey = row.familia || 'Sin Familia'
    const tonValue = kgsToTon(row.existencia)
    const stagnant = isStagnant(row.ancho)

    if (!groups.has(familiaKey)) {
      groups.set(familiaKey, {
        familia: familiaKey,
        totalTON: 0,
        stagnantTON: 0,
        productCount: 0,
        products: [],
      })
    }

    const group = groups.get(familiaKey)!
    group.totalTON += tonValue
    group.stagnantTON += stagnant ? tonValue : 0
    group.productCount += 1
    group.products.push({
      imi: row.imi,
      proveedor: row.proveedor || '',
      producto: row.material,
      ton: tonValue,
      ancho: row.ancho || 'N/A',
    })
  }

  return Array.from(groups.values()).sort((a, b) => b.totalTON - a.totalTON)
}

/** Calculate stagnant total in TON across an array of rows (plant or fiscal).
 *  Used for KPI calculation. Works on any row with existencia + ancho fields. */
export function calculateStagnantTotal(rows: Array<{ existencia: number; ancho: string | null }>): number {
  return rows.reduce((sum, row) => {
    return sum + (isStagnant(row.ancho) ? kgsToTon(row.existencia) : 0)
  }, 0)
}

/** Apply multi-criteria filters to plant inventory rows.
 *  Filters at product level; UI re-groups filtered results (per D-17). */
export function applyPlantFilters(rows: PlantInventoryRow[], filters: FilterState): PlantInventoryRow[] {
  return rows.filter(row => {
    // Free-text search on codigo or producto (per D-16)
    if (filters.search) {
      const s = filters.search.toLowerCase()
      const matchesCodigo = row.codigo.toLowerCase().includes(s)
      const matchesProducto = row.producto?.toLowerCase().includes(s) || false
      if (!matchesCodigo && !matchesProducto) return false
    }

    // Familia filter (per D-16)
    if (filters.familia && filters.familia !== 'all') {
      const rowFamilia = row.familia || 'Sin Familia'
      if (rowFamilia !== filters.familia) return false
    }

    // TON range filter (per D-16)
    const tonValue = kgsToTon(row.existencia)
    if (filters.tonMin && tonValue < parseFloat(filters.tonMin)) return false
    if (filters.tonMax && tonValue > parseFloat(filters.tonMax)) return false

    // Stagnant-only toggle (per D-18)
    if (filters.showStagnantOnly) {
      if (!isStagnant(row.ancho)) return false
    }

    return true
  })
}

/** Apply multi-criteria filters to fiscal inventory rows.
 *  Same logic as plant but searches on imi and material fields. */
export function applyFiscalFilters(rows: FiscalInventoryRow[], filters: FilterState): FiscalInventoryRow[] {
  return rows.filter(row => {
    // Free-text search on imi, material, or proveedor
    if (filters.search) {
      const s = filters.search.toLowerCase()
      const matchesImi = row.imi.toLowerCase().includes(s)
      const matchesMaterial = row.material.toLowerCase().includes(s)
      const matchesProveedor = row.proveedor?.toLowerCase().includes(s) || false
      if (!matchesImi && !matchesMaterial && !matchesProveedor) return false
    }

    // Familia filter
    if (filters.familia && filters.familia !== 'all') {
      const rowFamilia = row.familia || 'Sin Familia'
      if (rowFamilia !== filters.familia) return false
    }

    // TON range filter
    const tonValue = kgsToTon(row.existencia)
    if (filters.tonMin && tonValue < parseFloat(filters.tonMin)) return false
    if (filters.tonMax && tonValue > parseFloat(filters.tonMax)) return false

    // Stagnant-only toggle
    if (filters.showStagnantOnly) {
      if (!isStagnant(row.ancho)) return false
    }

    return true
  })
}

/** Extract unique familia names from both plant and fiscal rows (for filter dropdown). */
export function extractUniqueFamilias(
  plantRows: PlantInventoryRow[],
  fiscalRows: FiscalInventoryRow[]
): string[] {
  const familias = new Set<string>()
  for (const row of plantRows) {
    familias.add(row.familia || 'Sin Familia')
  }
  for (const row of fiscalRows) {
    familias.add(row.familia || 'Sin Familia')
  }
  return Array.from(familias).sort()
}
