'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'

interface ViewToggleProps {
  current: string
}

export function ViewToggle({ current }: ViewToggleProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const handleChange = (view: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('view', view)
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <div className="flex items-center gap-1 rounded-md border p-0.5">
      <button
        onClick={() => handleChange('mensual')}
        className={`px-3 py-1 text-sm rounded-sm transition-colors ${
          current === 'mensual'
            ? 'bg-primary text-primary-foreground'
            : 'hover:bg-muted'
        }`}
      >
        Mensual
      </button>
      <button
        onClick={() => handleChange('ytd')}
        className={`px-3 py-1 text-sm rounded-sm transition-colors ${
          current === 'ytd'
            ? 'bg-primary text-primary-foreground'
            : 'hover:bg-muted'
        }`}
      >
        YTD
      </button>
    </div>
  )
}
