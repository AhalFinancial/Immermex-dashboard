// Narrative Insight Generator
// Rule-based Spanish commentary generation for yellow/red KPIs

import type { KPIResult, KPIKey } from './types'

// Spanish KPI name translations
const KPI_TRANSLATIONS: Record<KPIKey, string> = {
  ventas_ton: 'Las ventas en toneladas',
  ventas_mxn: 'Las ventas en pesos',
  utilidad_bruta: 'La utilidad bruta',
  margen_bruto_pct: 'El margen bruto',
  precio_promedio_kg: 'El precio promedio por kilogramo',
  liquidez: 'La razón de liquidez',
  razon_endeudamiento: 'La razón de endeudamiento',
  inventario_total: 'El inventario total',
}

/**
 * Generates narrative insights for non-green KPIs
 * Returns empty array if all KPIs are green (silence = good news)
 */
export function generateInsights(kpis: KPIResult[]): string[] {
  const insights: string[] = []

  // Filter to only yellow/red KPIs (exception-based reporting)
  const problematicKPIs = kpis.filter((kpi) => kpi.trafficLight !== 'green')

  // Sort by severity: red first, then yellow
  const sortedKPIs = problematicKPIs.sort((a, b) => {
    if (a.trafficLight === 'red' && b.trafficLight !== 'red') return -1
    if (a.trafficLight !== 'red' && b.trafficLight === 'red') return 1
    return 0
  })

  for (const kpi of sortedKPIs) {
    const metricName = KPI_TRANSLATIONS[kpi.key]

    // Budget variance insight (if delta >= 5%)
    if (kpi.budgetDelta !== null && Math.abs(kpi.budgetDelta) >= 5) {
      const percentage = Math.abs(kpi.budgetDelta).toFixed(0)

      // Direction-aware language
      const isIncreaseBad =
        kpi.direction === 'lower-is-better' || kpi.direction === 'target-based'

      let verb: string
      if (kpi.budgetDelta > 0) {
        // Positive delta
        verb = isIncreaseBad ? 'aumentaron' : 'aumentaron'
      } else {
        // Negative delta
        verb = 'disminuyeron'
      }

      insights.push(`${metricName} ${verb} ${percentage}% respecto al presupuesto.`)
    }

    // Special insight for utilidad_bruta: show achievement percentage
    if (kpi.key === 'utilidad_bruta' && kpi.budgetDelta !== null) {
      const budgetValue = kpi.value / (1 + kpi.budgetDelta / 100)
      const achievement = ((kpi.value / budgetValue) * 100).toFixed(0)
      insights.push(`La utilidad bruta alcanzó el ${achievement}% de la meta.`)
    }

    // Year-over-year trend insight (if delta >= 10%)
    if (kpi.yoyDelta !== null && Math.abs(kpi.yoyDelta) >= 10) {
      const percentage = Math.abs(kpi.yoyDelta).toFixed(0)

      // Direction-aware language
      const isIncreaseBad =
        kpi.direction === 'lower-is-better' || kpi.direction === 'target-based'

      let verb: string
      if (kpi.yoyDelta > 0) {
        // Positive YoY delta
        verb = isIncreaseBad ? 'aumentaron' : 'crecieron'
      } else {
        // Negative YoY delta
        verb = 'cayeron'
      }

      insights.push(`${metricName} ${verb} ${percentage}% vs. el año anterior.`)
    }
  }

  // Return empty array if no insights (all green = silence)
  return insights
}
