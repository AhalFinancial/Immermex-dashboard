// KPI Type Definitions
// Shared types for all KPI modules

export type KPIKey =
  | 'ventas_ton'
  | 'ventas_mxn'
  | 'utilidad_bruta'
  | 'margen_bruto_pct'
  | 'precio_promedio_kg'
  | 'liquidez'
  | 'razon_endeudamiento'
  | 'inventario_total'

export type ThresholdDirection = 'higher-is-better' | 'lower-is-better' | 'target-based'

export type TrafficLight = 'green' | 'yellow' | 'red'

export type KPIUnit = 'weight' | 'currency' | 'percentage' | 'ratio'

export interface KPIResult {
  key: KPIKey
  name: string
  value: number
  unit: KPIUnit
  trafficLight: TrafficLight
  budgetDelta: number | null
  yoyDelta: number | null
  direction: ThresholdDirection
}

export interface KPIConfig {
  key: KPIKey
  name: string
  unit: KPIUnit
  direction: ThresholdDirection
  thresholds: {
    green: { min?: number; max?: number }
    yellow: { min?: number; max?: number }
    red: { min?: number; max?: number }
  }
}
