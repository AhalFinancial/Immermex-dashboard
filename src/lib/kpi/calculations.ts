// KPI Calculation Functions
// Pure calculation functions for all 8 financial KPIs

import type { KPIKey, KPIResult } from './types'
import { getTrafficLight, KPI_CONFIGS, KPI_ORDER } from './thresholds'

export interface TrialBalanceRow {
  cuenta_codigo: string
  saldo_final: number
}

export interface SalesAggregates {
  total_kgs: number
  total_mxn: number
}

export interface CalculateAllKPIsParams {
  trialBalance: TrialBalanceRow[]
  salesAggregates: SalesAggregates
  inventoryTotal: number // in KGS
  budgetMap: Record<string, number> | null
  priorYearData: {
    trialBalance: TrialBalanceRow[]
    salesAggregates: SalesAggregates
    inventoryTotal: number
  } | null
}

/**
 * Sums saldo_final for accounts where the first segment (before first '-')
 * falls within start..end range inclusive
 *
 * Account codes are 3-segment format: AAA-BBB-CCC
 * This function uses the first segment (AAA) for range filtering
 */
export function sumAccountRange(
  data: TrialBalanceRow[],
  startPrefix: string,
  endPrefix: string
): number {
  return data
    .filter((row) => {
      const firstSegment = row.cuenta_codigo.split('-')[0]
      return firstSegment >= startPrefix && firstSegment <= endPrefix
    })
    .reduce((sum, row) => sum + row.saldo_final, 0)
}

/**
 * Calculates all 8 KPIs from raw data sources
 * Returns KPIResult[] in KPI_ORDER for consistent rendering
 */
export function calculateAllKPIs(params: CalculateAllKPIsParams): KPIResult[] {
  const { trialBalance, salesAggregates, inventoryTotal, budgetMap, priorYearData } = params

  // Calculate each KPI
  const kpiValues: Record<KPIKey, number> = {
    // 1. Ventas TON - convert from KGS to TON
    ventas_ton: salesAggregates.total_kgs / 1000,

    // 2. Ventas MXN
    ventas_mxn: salesAggregates.total_mxn,

    // 3. Utilidad Bruta = Revenue (400-499) - COGS (500-599)
    // Revenue accounts are credit-nature, so saldo_final is typically negative - use Math.abs()
    utilidad_bruta: (() => {
      const revenue = Math.abs(sumAccountRange(trialBalance, '400', '499'))
      const cogs = sumAccountRange(trialBalance, '500', '599')
      return revenue - cogs
    })(),

    // 4. Margen Bruto % = (Utilidad Bruta / Revenue) * 100
    margen_bruto_pct: (() => {
      const revenue = Math.abs(sumAccountRange(trialBalance, '400', '499'))
      const utilidadBruta = revenue - sumAccountRange(trialBalance, '500', '599')
      return revenue > 0 ? (utilidadBruta / revenue) * 100 : 0
    })(),

    // 5. Precio Promedio/kg = Total MXN / Total KGS
    precio_promedio_kg:
      salesAggregates.total_kgs > 0 ? salesAggregates.total_mxn / salesAggregates.total_kgs : 0,

    // 6. Liquidez = Current Assets (102-119) / Current Liabilities (201-210)
    liquidez: (() => {
      const currentAssets = sumAccountRange(trialBalance, '102', '119')
      const currentLiabilities = sumAccountRange(trialBalance, '201', '210')
      return currentLiabilities > 0 ? currentAssets / currentLiabilities : 0
    })(),

    // 7. Razón de Endeudamiento = Total Liabilities (200-299) / Total Assets (100-199)
    razon_endeudamiento: (() => {
      const totalLiabilities = sumAccountRange(trialBalance, '200', '299')
      const totalAssets = sumAccountRange(trialBalance, '100', '199')
      return totalAssets > 0 ? totalLiabilities / totalAssets : 0
    })(),

    // 8. Inventario Total - passed in as parameter (sum of plant + fiscal in KGS)
    inventario_total: inventoryTotal,
  }

  // Calculate prior year values if available
  const priorYearValues: Record<KPIKey, number | null> = priorYearData
    ? {
        ventas_ton: priorYearData.salesAggregates.total_kgs / 1000,
        ventas_mxn: priorYearData.salesAggregates.total_mxn,
        utilidad_bruta: (() => {
          const revenue = Math.abs(sumAccountRange(priorYearData.trialBalance, '400', '499'))
          const cogs = sumAccountRange(priorYearData.trialBalance, '500', '599')
          return revenue - cogs
        })(),
        margen_bruto_pct: (() => {
          const revenue = Math.abs(sumAccountRange(priorYearData.trialBalance, '400', '499'))
          const utilidadBruta = revenue - sumAccountRange(priorYearData.trialBalance, '500', '599')
          return revenue > 0 ? (utilidadBruta / revenue) * 100 : 0
        })(),
        precio_promedio_kg:
          priorYearData.salesAggregates.total_kgs > 0
            ? priorYearData.salesAggregates.total_mxn / priorYearData.salesAggregates.total_kgs
            : 0,
        liquidez: (() => {
          const currentAssets = sumAccountRange(priorYearData.trialBalance, '102', '119')
          const currentLiabilities = sumAccountRange(priorYearData.trialBalance, '201', '210')
          return currentLiabilities > 0 ? currentAssets / currentLiabilities : 0
        })(),
        razon_endeudamiento: (() => {
          const totalLiabilities = sumAccountRange(priorYearData.trialBalance, '200', '299')
          const totalAssets = sumAccountRange(priorYearData.trialBalance, '100', '199')
          return totalAssets > 0 ? totalLiabilities / totalAssets : 0
        })(),
        inventario_total: priorYearData.inventoryTotal,
      }
    : {
        ventas_ton: null,
        ventas_mxn: null,
        utilidad_bruta: null,
        margen_bruto_pct: null,
        precio_promedio_kg: null,
        liquidez: null,
        razon_endeudamiento: null,
        inventario_total: null,
      }

  // Build KPIResult[] in KPI_ORDER
  return KPI_ORDER.map((kpiKey) => {
    const config = KPI_CONFIGS[kpiKey]
    const actualValue = kpiValues[kpiKey]
    const budgetValue = budgetMap?.[kpiKey] ?? null
    const priorYearValue = priorYearValues[kpiKey]

    // Calculate budget delta as percentage
    const budgetDelta =
      budgetValue !== null && budgetValue !== 0
        ? ((actualValue - budgetValue) / Math.abs(budgetValue)) * 100
        : null

    // Calculate YoY delta as percentage
    const yoyDelta =
      priorYearValue !== null && priorYearValue !== 0
        ? ((actualValue - priorYearValue) / Math.abs(priorYearValue)) * 100
        : null

    // Get traffic light status
    const trafficLight = getTrafficLight(kpiKey, actualValue, budgetValue)

    return {
      key: kpiKey,
      name: config.name,
      value: actualValue,
      unit: config.unit,
      trafficLight,
      budgetDelta,
      yoyDelta,
      direction: config.direction,
    }
  })
}
