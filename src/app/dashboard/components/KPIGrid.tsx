import type { KPIResult } from '@/lib/kpi/types'
import { KPICard } from './KPICard'

interface KPIGridProps {
  kpis: KPIResult[]
}

export function KPIGrid({ kpis }: KPIGridProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {kpis.map((kpi) => (
        <KPICard key={kpi.key} kpi={kpi} />
      ))}
    </div>
  )
}
