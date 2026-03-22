'use client'

import { DonutChart } from './DonutChart'
import { ExpandableTable } from './ExpandableTable'
import type { FamiliaGroup, FiscalProduct } from '@/lib/inventory/types'

interface FiscalInventorySectionProps {
  groups: FamiliaGroup<FiscalProduct>[]
}

export function FiscalInventorySection({ groups }: FiscalInventorySectionProps) {
  // Prepare donut data
  const donutData = groups.map((g) => ({
    name: g.familia,
    value: g.totalTON,
  }))

  return (
    <section>
      <h2 className="text-lg font-semibold mb-3">Inventario Fiscal</h2>
      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6">
        <div>
          <DonutChart data={donutData} />
        </div>
        <div>
          <ExpandableTable groups={groups} variant="fiscal" />
        </div>
      </div>
    </section>
  )
}
