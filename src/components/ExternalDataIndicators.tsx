'use client'

import { useEffect, useState } from 'react'

interface ExternalData {
  fix_rate: number | null
  brent_price: number | null
  gas_price: number | null
  updated_at: string | null
}

export function ExternalDataIndicators() {
  const [data, setData] = useState<ExternalData | null>(null)

  useEffect(() => {
    async function fetchData() {
      try {
        const response = await fetch('/api/external-data')
        if (response.ok) {
          const result = await response.json()
          setData(result)
        }
      } catch (error) {
        // Silent failure - graceful degradation
        console.error('Failed to fetch external data:', error)
      }
    }

    fetchData()
  }, [])

  // Show nothing if data is not loaded or all values are null
  if (!data || (!data.fix_rate && !data.brent_price && !data.gas_price)) {
    return null
  }

  const formatCurrency = (value: number | null, decimals: number = 2) => {
    if (value === null) return null
    return new Intl.NumberFormat('es-MX', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }).format(value)
  }

  return (
    <div className="flex items-center gap-4 text-xs text-muted-foreground font-mono">
      {data.fix_rate && (
        <span>
          FIX: ${formatCurrency(data.fix_rate)}
        </span>
      )}
      {data.brent_price && (
        <>
          <span className="text-muted-foreground/50">•</span>
          <span>
            Brent: ${formatCurrency(data.brent_price)} USD/bbl
          </span>
        </>
      )}
      {data.gas_price && (
        <>
          <span className="text-muted-foreground/50">•</span>
          <span>
            Gas: ${formatCurrency(data.gas_price)} USD/MMBtu
          </span>
        </>
      )}
    </div>
  )
}
