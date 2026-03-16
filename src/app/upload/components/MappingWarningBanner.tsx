'use client'

// Warning banner for low-confidence account mappings
// Shows flagged account count with link to catalog review page

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { AlertTriangle } from 'lucide-react'
import Link from 'next/link'

interface MappingWarningBannerProps {
  flaggedCount: number
  totalAccounts: number
}

export function MappingWarningBanner({
  flaggedCount,
  totalAccounts
}: MappingWarningBannerProps) {
  if (flaggedCount === 0) {
    return null
  }

  return (
    <Alert variant="default" className="border-amber-200 bg-amber-50 text-amber-900">
      <AlertTriangle className="h-4 w-4 text-amber-600" />
      <AlertTitle className="text-amber-900">Cuentas con Baja Confianza</AlertTitle>
      <AlertDescription className="text-amber-800">
        {flaggedCount} cuentas mapeadas con baja confianza de {totalAccounts} totales - se recomienda revisar.
        {' '}
        <Link
          href="/catalog"
          className="underline font-medium text-amber-900 hover:text-amber-700 transition-colors"
        >
          Revisar en Catálogo →
        </Link>
      </AlertDescription>
    </Alert>
  )
}
