'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import {
  Select,
  SelectContent,
  SelectItem,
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

    // Create new URLSearchParams preserving existing params
    const params = new URLSearchParams(searchParams.toString())
    params.set('period', value)

    // Navigate with updated period param (stay on current page)
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <div className="flex items-center gap-2">
      <label className="text-sm font-medium">Periodo:</label>
      <Select value={current} onValueChange={handlePeriodChange}>
        <SelectTrigger className="w-[150px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {periods.map((period) => (
            <SelectItem
              key={period.period_id}
              value={`${period.year}-${period.month}`}
            >
              {period.period_name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
