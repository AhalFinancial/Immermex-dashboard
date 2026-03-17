'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface ScenarioSelectorProps {
  current: string
}

export function ScenarioSelector({ current }: ScenarioSelectorProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const handleScenarioChange = (value: string | null) => {
    if (!value) return

    // Create new URLSearchParams preserving existing params
    const params = new URLSearchParams(searchParams.toString())
    params.set('scenario', value)

    // Navigate with updated scenario param (stay on current page)
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <div className="flex items-center gap-2">
      <label className="text-sm font-medium">Escenario:</label>
      <Select value={current} onValueChange={handleScenarioChange}>
        <SelectTrigger className="w-[150px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="Base">Base</SelectItem>
          <SelectItem value="Optimista">Optimista</SelectItem>
          <SelectItem value="Pesimista">Pesimista</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}
