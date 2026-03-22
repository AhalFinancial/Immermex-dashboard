'use client'

import { useState, useMemo } from 'react'
import { InventoryKPIs } from './InventoryKPIs'
import { FilterBar } from './FilterBar'
import { PlantInventorySection } from './PlantInventorySection'
import { FiscalInventorySection } from './FiscalInventorySection'
import { InventoryComparisonBars } from './InventoryComparisonBars'
import type {
  PlantInventoryRow,
  FiscalInventoryRow,
  InventoryKPIData,
  FilterState,
} from '@/lib/inventory/types'
import { INITIAL_FILTERS } from '@/lib/inventory/types'
import {
  applyPlantFilters,
  applyFiscalFilters,
  groupPlantByFamilia,
  groupFiscalByFamilia,
  extractUniqueFamilias,
} from '@/lib/inventory/calculations'

interface InventoryClientProps {
  plantRows: PlantInventoryRow[]
  fiscalRows: FiscalInventoryRow[]
  kpis: InventoryKPIData
}

export function InventoryClient({ plantRows, fiscalRows, kpis }: InventoryClientProps) {
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS)

  // Extract available familias for filter dropdown
  const availableFamilias = useMemo(
    () => extractUniqueFamilias(plantRows, fiscalRows),
    [plantRows, fiscalRows]
  )

  // Apply filters and group data
  const filteredPlant = useMemo(
    () => applyPlantFilters(plantRows, filters),
    [plantRows, filters]
  )

  const filteredFiscal = useMemo(
    () => applyFiscalFilters(fiscalRows, filters),
    [fiscalRows, filters]
  )

  const plantGroups = useMemo(
    () => groupPlantByFamilia(filteredPlant),
    [filteredPlant]
  )

  const fiscalGroups = useMemo(
    () => groupFiscalByFamilia(filteredFiscal),
    [filteredFiscal]
  )

  return (
    <div className="space-y-8">
      {/* KPI strip */}
      <InventoryKPIs kpis={kpis} />

      {/* Comparison Bars (Real vs PY) */}
      <InventoryComparisonBars
        currentTotals={{
          plantTon: kpis.plantTON,
          fiscalTon: kpis.fiscalTON,
          totalTon: kpis.totalTON,
        }}
        priorYearTotals={
          kpis.priorYear
            ? {
                plantTon: kpis.priorYear.plantTON,
                fiscalTon: kpis.priorYear.fiscalTON,
                totalTon: kpis.priorYear.totalTON,
              }
            : null
        }
      />

      {/* Global filter bar */}
      <FilterBar
        filters={filters}
        onFilterChange={setFilters}
        availableFamilias={availableFamilias}
      />

      {/* Plant inventory section */}
      <PlantInventorySection groups={plantGroups} />

      {/* Fiscal inventory section */}
      <FiscalInventorySection groups={fiscalGroups} />
    </div>
  )
}
