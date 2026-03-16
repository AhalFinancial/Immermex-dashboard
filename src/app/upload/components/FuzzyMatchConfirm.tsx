'use client'

// Fuzzy match confirmation dialog for customer deduplication
// Shows potential duplicates and allows user to merge or create new

import { useState } from 'react'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { AlertCircle } from 'lucide-react'

export interface FuzzyMatch {
  newName: string
  existingId: number
  existingName: string
  similarity: number
}

interface FuzzyMatchConfirmProps {
  fuzzyMatches: FuzzyMatch[]
  onConfirm: (merges: Array<{ newName: string; existingId: number }>) => void
  onCancel: () => void
}

export function FuzzyMatchConfirm({
  fuzzyMatches,
  onConfirm,
  onCancel
}: FuzzyMatchConfirmProps) {
  // Track user decisions: newName -> 'new' | existingId
  const [decisions, setDecisions] = useState<Map<string, 'new' | number>>(
    new Map(fuzzyMatches.map(m => [m.newName, 'new']))
  )

  if (fuzzyMatches.length === 0) {
    return null
  }

  const handleAutoMerge = () => {
    const newDecisions = new Map(decisions)

    fuzzyMatches.forEach(match => {
      if (match.similarity >= 0.90) {
        newDecisions.set(match.newName, match.existingId)
      }
    })

    setDecisions(newDecisions)
  }

  const handleConfirm = () => {
    // Build merge list: only customers where user chose to merge (not 'new')
    const merges: Array<{ newName: string; existingId: number }> = []

    decisions.forEach((decision, newName) => {
      if (decision !== 'new' && typeof decision === 'number') {
        merges.push({ newName, existingId: decision })
      }
    })

    onConfirm(merges)
  }

  const highSimilarityCount = fuzzyMatches.filter(m => m.similarity >= 0.90).length

  return (
    <Card className="border-amber-200 bg-amber-50/50">
      <CardHeader>
        <div className="flex items-start gap-4">
          <div className="p-2 rounded-full bg-amber-100">
            <AlertCircle className="w-6 h-6 text-amber-600" />
          </div>
          <div className="flex-1">
            <CardTitle className="text-amber-900">
              Posibles Clientes Duplicados
            </CardTitle>
            <p className="text-sm text-amber-700 mt-1">
              Se encontraron {fuzzyMatches.length} clientes con nombres similares a registros existentes.
              Confirma si deseas fusionarlos o crear nuevos registros.
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="space-y-4">
          {highSimilarityCount > 0 && (
            <div className="flex justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={handleAutoMerge}
              >
                Auto-fusionar todos &gt;90% ({highSimilarityCount})
              </Button>
            </div>
          )}

          <div className="space-y-3">
            {fuzzyMatches.map((match) => {
              const decision = decisions.get(match.newName) || 'new'
              const isMerge = decision !== 'new'

              return (
                <div
                  key={match.newName}
                  className="border rounded-lg p-4 bg-white space-y-3"
                >
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Nombre Nuevo</p>
                      <p className="font-medium text-sm">{match.newName}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Coincidencia Existente</p>
                      <p className="text-sm text-muted-foreground">{match.existingName}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs text-muted-foreground mr-2">Similitud:</span>
                      <span className={
                        match.similarity >= 0.95 ? 'text-green-600 font-semibold text-sm' :
                        match.similarity >= 0.90 ? 'text-amber-600 font-medium text-sm' :
                        'text-muted-foreground text-sm'
                      }>
                        {(match.similarity * 100).toFixed(0)}%
                      </span>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant={isMerge ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => {
                          const newDecisions = new Map(decisions)
                          newDecisions.set(match.newName, match.existingId)
                          setDecisions(newDecisions)
                        }}
                      >
                        Fusionar
                      </Button>
                      <Button
                        variant={!isMerge ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => {
                          const newDecisions = new Map(decisions)
                          newDecisions.set(match.newName, 'new')
                          setDecisions(newDecisions)
                        }}
                      >
                        Crear Nuevo
                      </Button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </CardContent>

      <CardFooter className="flex gap-3 justify-end">
        <Button variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button onClick={handleConfirm}>
          Confirmar Selecciones
        </Button>
      </CardFooter>
    </Card>
  )
}
