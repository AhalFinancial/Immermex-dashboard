// Traffic Light Threshold Configuration
// Defines green/yellow/red ranges for all 8 KPIs with manufacturing-sector defaults

import type { KPIKey, KPIConfig, TrafficLight } from './types'

export const KPI_CONFIGS: Record<KPIKey, KPIConfig> = {
  ventas_ton: {
    key: 'ventas_ton',
    name: 'Ventas TON',
    unit: 'weight',
    direction: 'higher-is-better',
    thresholds: {
      green: { min: 95 }, // >=95% of budget
      yellow: { min: 85, max: 95 }, // 85-95% of budget
      red: { max: 85 }, // <85% of budget
    },
  },
  ventas_mxn: {
    key: 'ventas_mxn',
    name: 'Ventas MXN',
    unit: 'currency',
    direction: 'higher-is-better',
    thresholds: {
      green: { min: 95 },
      yellow: { min: 85, max: 95 },
      red: { max: 85 },
    },
  },
  utilidad_bruta: {
    key: 'utilidad_bruta',
    name: 'Utilidad Bruta',
    unit: 'currency',
    direction: 'higher-is-better',
    thresholds: {
      green: { min: 90 }, // >=90% of budget
      yellow: { min: 75, max: 90 }, // 75-90% of budget
      red: { max: 75 }, // <75% of budget
    },
  },
  margen_bruto_pct: {
    key: 'margen_bruto_pct',
    name: 'Margen Bruto %',
    unit: 'percentage',
    direction: 'higher-is-better',
    thresholds: {
      green: { min: 25 }, // >=25% (manufacturing benchmark)
      yellow: { min: 20, max: 25 }, // 20-25%
      red: { max: 20 }, // <20%
    },
  },
  precio_promedio_kg: {
    key: 'precio_promedio_kg',
    name: 'Precio Promedio/kg',
    unit: 'currency',
    direction: 'higher-is-better',
    thresholds: {
      green: { min: 98 }, // >=98% of budget price
      yellow: { min: 95, max: 98 }, // 95-98% of budget price
      red: { max: 95 }, // <95% of budget price
    },
  },
  liquidez: {
    key: 'liquidez',
    name: 'Liquidez',
    unit: 'ratio',
    direction: 'higher-is-better',
    thresholds: {
      green: { min: 1.5 }, // >=1.5 (comfortable cushion)
      yellow: { min: 1.0, max: 1.5 }, // 1.0-1.5 (adequate but tight)
      red: { max: 1.0 }, // <1.0 (liquidity crisis)
    },
  },
  razon_endeudamiento: {
    key: 'razon_endeudamiento',
    name: 'Razón de Endeudamiento',
    unit: 'ratio',
    direction: 'lower-is-better',
    thresholds: {
      green: { max: 0.5 }, // <=0.5 (low leverage)
      yellow: { min: 0.5, max: 0.8 }, // 0.5-0.8 (moderate leverage)
      red: { min: 0.8 }, // >0.8 (high leverage, risky)
    },
  },
  inventario_total: {
    key: 'inventario_total',
    name: 'Inventario Total',
    unit: 'weight',
    direction: 'target-based',
    thresholds: {
      green: { min: 90, max: 110 }, // 90-110% of budget (on target)
      yellow: { min: 75, max: 130 }, // 75-90% or 110-130% (moderate variance)
      red: {}, // <75% or >130% (handled by logic below)
    },
  },
}

export const KPI_ORDER: KPIKey[] = [
  'ventas_ton',
  'ventas_mxn',
  'utilidad_bruta',
  'margen_bruto_pct',
  'precio_promedio_kg',
  'liquidez',
  'razon_endeudamiento',
  'inventario_total',
]

/**
 * Evaluates traffic light status for a KPI based on actual vs budget
 *
 * For budget-relative KPIs (ventas_ton, ventas_mxn, utilidad_bruta, precio_promedio_kg, inventario_total),
 * thresholds represent % of budget achieved.
 *
 * For absolute KPIs (margen_bruto_pct, liquidez, razon_endeudamiento),
 * thresholds are raw value ranges (no budget needed).
 */
export function getTrafficLight(
  kpiKey: KPIKey,
  actual: number,
  budget: number | null
): TrafficLight {
  const config = KPI_CONFIGS[kpiKey]
  if (!config) return 'yellow' // Default for unknown KPI

  // For absolute threshold KPIs, use actual value directly
  const isAbsoluteKPI = ['margen_bruto_pct', 'liquidez', 'razon_endeudamiento'].includes(kpiKey)

  let value: number

  if (isAbsoluteKPI) {
    // Use actual value as-is for absolute KPIs
    value = actual
  } else {
    // For budget-relative KPIs, calculate achievement percentage
    if (budget === null || budget === 0) {
      // If no budget, default to yellow (cannot determine)
      return 'yellow'
    }

    // Calculate percentage of budget achieved
    const achievement = (actual / budget) * 100
    value = achievement
  }

  // For lower-is-better KPIs, we need to invert the logic
  // A lower actual value is better, but we still evaluate against thresholds normally
  if (config.direction === 'lower-is-better') {
    // Check red threshold first (higher values are worse)
    if (config.thresholds.red.min !== undefined && value >= config.thresholds.red.min) return 'red'
    if (config.thresholds.red.max !== undefined && value <= config.thresholds.red.max) return 'red'

    // Check green threshold
    if (config.thresholds.green.max !== undefined && value <= config.thresholds.green.max) return 'green'
    if (config.thresholds.green.min !== undefined && value >= config.thresholds.green.min) return 'green'

    // Yellow is the middle ground
    return 'yellow'
  }

  // For target-based (inventario_total): both above and below budget are bad
  if (config.direction === 'target-based') {
    // Green range: within target bounds
    if (
      config.thresholds.green.min !== undefined &&
      config.thresholds.green.max !== undefined &&
      value >= config.thresholds.green.min &&
      value <= config.thresholds.green.max
    ) {
      return 'green'
    }

    // Yellow range: moderate variance
    if (
      config.thresholds.yellow.min !== undefined &&
      config.thresholds.yellow.max !== undefined &&
      value >= config.thresholds.yellow.min &&
      value <= config.thresholds.yellow.max
    ) {
      return 'yellow'
    }

    // Red: outside acceptable ranges
    return 'red'
  }

  // For higher-is-better KPIs (default case)
  // Check green threshold
  if (config.thresholds.green.min !== undefined && value >= config.thresholds.green.min) return 'green'
  if (config.thresholds.green.max !== undefined && value <= config.thresholds.green.max) return 'green'

  // Check red threshold
  if (config.thresholds.red.min !== undefined && value >= config.thresholds.red.min) return 'red'
  if (config.thresholds.red.max !== undefined && value <= config.thresholds.red.max) return 'red'

  // Yellow is the middle ground
  return 'yellow'
}
