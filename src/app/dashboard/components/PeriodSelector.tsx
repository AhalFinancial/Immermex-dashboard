'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface PeriodSelectorProps {
  periods: Array<{
    period_id: number
    period_name: string
    year: number
    month: number
  }>
  current: string
}

export function PeriodSelector({ periods, current }: PeriodSelectorProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const handlePeriodChange = (value: string | null) => {
    if (!value) return
    const params = new URLSearchParams(searchParams.toString())
    params.set('period', value)
    router.push(`${pathname}?${params.toString()}`)
  }

  // Group periods by year for easier navigation
  const byYear = new Map<number, typeof periods>()
  for (const p of periods) {
    if (!byYear.has(p.year)) byYear.set(p.year, [])
    byYear.get(p.year)!.push(p)
  }

  return (
    <div className="flex items-center gap-2">
      <label className="text-sm font-medium text-muted-foreground">Periodo:</label>
      <Select value={current} onValueChange={handlePeriodChange}>
        <SelectTrigger className="w-[180px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {[...byYear.entries()].map(([year, yearPeriods]) => (
            <SelectGroup key={year}>
              <SelectLabel className="text-xs font-bold text-muted-foreground">{year}</SelectLabel>
              {yearPeriods.map((period) => (
                <SelectItem
                  key={period.period_id}
                  value={`${period.year}-${period.month}`}
                >
                  {period.period_name}
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
