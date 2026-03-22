'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Checkbox } from '@/components/ui/checkbox'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface MultiSelectFilterProps {
  label: string
  paramKey: string
  options: string[]
  disabledOptions?: string[]
}

export function MultiSelectFilter({
  label,
  paramKey,
  options,
  disabledOptions = [],
}: MultiSelectFilterProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  // Read selected state from URL params (comma-separated)
  const selectedParam = searchParams.get(paramKey)
  const selected = selectedParam ? selectedParam.split(',').filter(Boolean) : []

  const handleToggle = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    const currentSelected = params.get(paramKey)?.split(',').filter(Boolean) || []

    const newSelected = currentSelected.includes(value)
      ? currentSelected.filter(v => v !== value)
      : [...currentSelected, value]

    if (newSelected.length === 0) {
      params.delete(paramKey)
    } else {
      params.set(paramKey, newSelected.join(','))
    }

    router.push(`${pathname}?${params.toString()}`)
  }

  const displayText = selected.length === 0
    ? 'Todos'
    : `${selected.length} seleccionado(s)`

  return (
    <Popover>
      <PopoverTrigger className="inline-flex items-center justify-between min-w-[160px] rounded-lg border bg-card px-3 py-2 text-sm shadow-xs hover:bg-accent hover:text-accent-foreground cursor-pointer">
        <span className="text-sm">
          {label}: {displayText}
        </span>
        <ChevronDown className="ml-2 h-4 w-4" />
      </PopoverTrigger>
      <PopoverContent className="w-[250px] p-0" align="start">
        <div className="max-h-[300px] overflow-y-auto p-3 space-y-2">
          {options.map((option) => {
            const isDisabled = disabledOptions.includes(option)
            const isSelected = selected.includes(option)

            return (
              <div
                key={option}
                className={cn(
                  'flex items-center gap-2 p-2 rounded hover:bg-accent',
                  isDisabled && 'text-muted-foreground cursor-not-allowed opacity-50'
                )}
              >
                <Checkbox
                  id={`${paramKey}-${option}`}
                  checked={isSelected}
                  onCheckedChange={() => !isDisabled && handleToggle(option)}
                  disabled={isDisabled}
                />
                <label
                  htmlFor={`${paramKey}-${option}`}
                  className={cn(
                    'text-sm flex-1 cursor-pointer',
                    isDisabled && 'cursor-not-allowed'
                  )}
                >
                  {option}
                </label>
              </div>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}
