'use client'

// Client Heatmap: Ancho x Familia intensity grid (table-based)

import { useMemo } from 'react'
import { formatWeight } from '@/lib/charts/formatters'

interface ClientHeatmapProps {
  data: Array<{ ancho: string; familia: string; tons: number }>
  clientName: string
  maxValue: number
}

export function ClientHeatmap({ data, clientName, maxValue }: ClientHeatmapProps) {
  // Build heatmap matrix: rows = familias, columns = anchos
  const { familias, anchos, matrix } = useMemo(() => {
    const familiasSet = new Set<string>()
    const anchosSet = new Set<string>()

    for (const item of data) {
      familiasSet.add(item.familia)
      anchosSet.add(item.ancho)
    }

    const familias = Array.from(familiasSet).sort()
    const anchos = Array.from(anchosSet).sort()

    // Build matrix: familia -> ancho -> tons
    const matrix: Record<string, Record<string, number>> = {}
    for (const familia of familias) {
      matrix[familia] = {}
      for (const ancho of anchos) {
        const entry = data.find((d) => d.familia === familia && d.ancho === ancho)
        matrix[familia][ancho] = entry ? entry.tons : 0
      }
    }

    return { familias, anchos, matrix }
  }, [data])

  // Compute intensity color based on tons/maxValue
  const getIntensityColor = (tons: number): string => {
    if (tons === 0) return 'rgba(59, 130, 246, 0.05)' // heatmap_0
    const intensity = Math.min(tons / maxValue, 1.0)
    return `rgba(59, 130, 246, ${intensity})`
  }

  // Compute text color based on background intensity (dark text on light, light text on dark)
  const getTextColor = (tons: number): string => {
    if (tons === 0) return '#64748b' // slate-500 (muted)
    const intensity = Math.min(tons / maxValue, 1.0)
    return intensity > 0.5 ? '#ffffff' : '#1e293b' // white on dark, dark on light
  }

  if (familias.length === 0 || anchos.length === 0) {
    return (
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">Mapa de Calor: {clientName}</h3>
        <p className="text-sm text-muted-foreground">No hay datos disponibles para este cliente.</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <h3 className="text-lg font-semibold">Mapa de Calor: {clientName}</h3>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className="border border-slate-300 bg-slate-100 px-3 py-2 text-left text-xs font-semibold">
                Familia / Ancho
              </th>
              {anchos.map((ancho) => (
                <th
                  key={ancho}
                  className="border border-slate-300 bg-slate-100 px-3 py-2 text-center text-xs font-semibold"
                >
                  {ancho}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {familias.map((familia) => (
              <tr key={familia}>
                <td className="border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-medium">
                  {familia}
                </td>
                {anchos.map((ancho) => {
                  const tons = matrix[familia][ancho]
                  return (
                    <td
                      key={`${familia}-${ancho}`}
                      className="border border-slate-300 px-3 py-2 text-center text-sm"
                      style={{
                        backgroundColor: getIntensityColor(tons),
                        color: getTextColor(tons),
                      }}
                      title={`Familia: ${familia}\nAncho: ${ancho}\nVendido: ${formatWeight(tons)}`}
                    >
                      {tons > 0 ? formatWeight(tons) : '—'}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        Intensidad de color representa volumen de ventas. Pasa el cursor sobre una celda para ver detalles.
      </p>
    </div>
  )
}
