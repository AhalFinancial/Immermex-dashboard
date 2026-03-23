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
  priorMonthTrialBalance: TrialBalanceRow[] | null // For monthly P&L delta
  salesAggregates: SalesAggregates
  inventoryPlant: number // in KGS
  inventoryFiscal: number // in KGS
  budgetMap: Record<string, number> | null
  priorYearData: {
    trialBalance: TrialBalanceRow[]
    priorMonthTrialBalance: TrialBalanceRow[] | null
    salesAggregates: SalesAggregates
    inventoryPlant: number
    inventoryFiscal: number
  } | null
}

/**
 * Sums saldo_final for accounts where the first segment (before first '-')
 * falls within start..end range inclusive.
 *
 * Account codes are 3-segment format: AAA-BBB-CCC
 * Only sums accounts that have NO children in the dataset to avoid double-counting.
 * A parent account's code is a prefix of its children (e.g., 501-001-000 is parent of 501-001-001).
 */
/**
 * Sums trial balance accounts in a range using level-2 parents (XXX-000-000)
 * as the source of truth. In this COA, level-2 parents always hold the correct
 * total for their segment. Children are partial breakdowns that may not sum to
 * the parent, so we use the parent balance directly.
 *
 * For segments without a level-2 parent (e.g., 501 has no 501-000-000),
 * falls back to summing individual accounts with level-3 parent dedup.
 */
export function sumAccountRange(
  data: TrialBalanceRow[],
  startPrefix: string,
  endPrefix: string
): number {
  const inRange = data.filter((row) => {
    const firstSegment = row.cuenta_codigo.split('-')[0]
    return firstSegment >= startPrefix && firstSegment <= endPrefix
  })

  // Group by first segment
  const segments = new Map<string, TrialBalanceRow[]>()
  for (const row of inRange) {
    const seg = row.cuenta_codigo.split('-')[0]
    if (!segments.has(seg)) segments.set(seg, [])
    segments.get(seg)!.push(row)
  }

  // Collect per-segment totals (using level-2 parent when available)
  const segTotals = new Map<string, number>()
  for (const [seg, rows] of segments) {
    const parent = rows.find((r) => r.cuenta_codigo === `${seg}-000-000`)
    segTotals.set(seg, parent ? parent.saldo_final : sumWithLevel3Dedup(rows))
  }

  // Cross-segment parent dedup: X00 (e.g., 500) may be parent of X01..X99 (501..599)
  // If X00-000-000 balance ≈ sum of X01..X99 segment totals, exclude the children segments
  const excludeSegs = new Set<string>()
  for (const [seg] of segTotals) {
    if (!seg.endsWith('00')) continue // only "hundred" segments (400, 500, 600, 700, etc.)
    const prefix = seg.charAt(0)
    const base = parseInt(seg)
    let childSum = 0
    let hasChild = false
    for (const [childSeg, childTotal] of segTotals) {
      if (childSeg === seg) continue
      if (childSeg.charAt(0) !== prefix) continue
      const childNum = parseInt(childSeg)
      if (childNum > base && childNum < base + 100) {
        childSum += childTotal; hasChild = true
      }
    }
    if (!hasChild) continue
    const parentVal = segTotals.get(seg)!
    const diff = Math.abs(parentVal - childSum)
    const thresh = Math.max(Math.abs(parentVal), Math.abs(childSum)) * 0.02
    if (diff <= Math.max(thresh, 10)) {
      // X00 is summary of X01..X99 — keep children (more granular), exclude parent
      excludeSegs.add(seg)
    }
  }

  let total = 0
  for (const [seg, val] of segTotals) {
    if (!excludeSegs.has(seg)) total += val
  }
  return total
}

/**
 * Sums rows deduplicating level-3 parents (AAA-BBB-000) against their children.
 * Always prefers the parent value when children exist — the parent is the
 * authoritative accounting total. Adjustments may be posted at the parent level
 * without flowing to detail children, so children can under-count.
 */
function sumWithLevel3Dedup(rows: TrialBalanceRow[]): number {
  const byCode = new Map(rows.map((r) => [r.cuenta_codigo, r.saldo_final]))
  const exclude = new Set<string>()

  for (const row of rows) {
    const [a, b, c] = row.cuenta_codigo.split('-')
    if (c !== '000') continue // only check level-3 parents
    let hasChild = false
    for (const [code] of byCode) {
      const p = code.split('-')
      if (p[0] === a && p[1] === b && p[2] !== '000') {
        hasChild = true; break
      }
    }
    if (!hasChild) continue
    // Parent exists with children — exclude children, keep parent (authoritative total)
    for (const [code] of byCode) {
      const p = code.split('-')
      if (p[0] === a && p[1] === b && p[2] !== '000') {
        exclude.add(code)
      }
    }
  }

  return rows.filter((r) => !exclude.has(r.cuenta_codigo))
    .reduce((s, r) => s + r.saldo_final, 0)
}

/** Sum saldo_final for specific account codes (exact match) */
export function sumSpecificAccounts(
  data: TrialBalanceRow[],
  codes: string[]
): number {
  const codeSet = new Set(codes)
  return data
    .filter((row) => codeSet.has(row.cuenta_codigo))
    .reduce((sum, row) => sum + row.saldo_final, 0)
}

/**
 * Sum an account range but EXCLUDE specific sub-account prefixes.
 * excludePrefixes matches against the first two segments (e.g. '108-005', '108-006').
 */
export function sumAccountRangeExcluding(
  data: TrialBalanceRow[],
  startPrefix: string,
  endPrefix: string,
  excludePrefixes: string[]
): number {
  const filtered = data.filter((row) => {
    const firstSegment = row.cuenta_codigo.split('-')[0]
    if (firstSegment < startPrefix || firstSegment > endPrefix) return false
    for (const prefix of excludePrefixes) {
      if (row.cuenta_codigo.startsWith(prefix)) return false
    }
    return true
  })
  // For filtered sets, use the same segment-based approach
  return sumAccountRange(filtered, startPrefix, endPrefix)
}

/**
 * Helper: compute unit economics (precio/kg, costo/kg, utilidad/kg)
 * Uses monthly P&L (TB delta) when priorMonthTB is provided.
 * Precio/kg from sales_transactions (actual transaction prices).
 * Costo/kg derived as precio/kg minus utilidad/kg to ensure consistency.
 */
function computeUnitEconomics(
  trialBalance: TrialBalanceRow[],
  salesAggregates: SalesAggregates,
  priorMonthTB: TrialBalanceRow[] | null
): { precioKg: number; costoKg: number; utilidadKg: number } {
  if (salesAggregates.total_kgs <= 0) {
    return { precioKg: 0, costoKg: 0, utilidadKg: 0 }
  }
  const precioKg = salesAggregates.total_mxn / salesAggregates.total_kgs

  // Compute period revenue/COGS (monthly delta if prior month available)
  const ytdRevenue = Math.abs(sumAccountRange(trialBalance, '400', '499'))
  const ytdCogs = sumAccountRange(trialBalance, '500', '599')
  const priorRev = priorMonthTB ? Math.abs(sumAccountRange(priorMonthTB, '400', '499')) : 0
  const priorCogs = priorMonthTB ? sumAccountRange(priorMonthTB, '500', '599') : 0
  const periodUtilidadBruta = (ytdRevenue - priorRev) - (ytdCogs - priorCogs)

  const utilidadKg = periodUtilidadBruta / salesAggregates.total_kgs
  const costoKg = precioKg - utilidadKg
  return { precioKg, costoKg, utilidadKg }
}

/**
 * Calculates all KPIs from raw data sources
 * Returns KPIResult[] in KPI_ORDER for consistent rendering
 */
export function calculateAllKPIs(params: CalculateAllKPIsParams): KPIResult[] {
  const { trialBalance, priorMonthTrialBalance, salesAggregates, inventoryPlant, inventoryFiscal, budgetMap, priorYearData } = params

  // Compute monthly P&L figures
  // TB is cumulative YTD. For monthly: subtract prior month's TB to get single-month P&L.
  // For YTD mode (or Jan): priorMonthTrialBalance is null, so TB values are used directly.
  const ytdRevenue = Math.abs(sumAccountRange(trialBalance, '400', '499'))
  const ytdCogs = sumAccountRange(trialBalance, '500', '599')
  const priorMonthRevenue = priorMonthTrialBalance
    ? Math.abs(sumAccountRange(priorMonthTrialBalance, '400', '499'))
    : 0
  const priorMonthCogs = priorMonthTrialBalance
    ? sumAccountRange(priorMonthTrialBalance, '500', '599')
    : 0
  const periodRevenue = ytdRevenue - priorMonthRevenue
  const periodCogs = ytdCogs - priorMonthCogs
  const periodUtilidadBruta = periodRevenue - periodCogs

  // Compute unit economics for current and prior year
  const ue = computeUnitEconomics(trialBalance, salesAggregates, priorMonthTrialBalance)
  const priorUe = priorYearData
    ? computeUnitEconomics(priorYearData.trialBalance, priorYearData.salesAggregates, priorYearData.priorMonthTrialBalance)
    : null

  // Calculate each KPI
  const kpiValues: Record<KPIKey, number> = {
    // 1. Ventas TON - convert from KGS to TON
    ventas_ton: salesAggregates.total_kgs / 1000,

    // 2. Ventas MXN
    ventas_mxn: salesAggregates.total_mxn,

    // 3. Utilidad Bruta (single-month or YTD depending on view)
    utilidad_bruta: periodUtilidadBruta,

    // 4. Margen Bruto %
    margen_bruto_pct: periodRevenue > 0 ? (periodUtilidadBruta / periodRevenue) * 100 : 0,

    // 5. Unit Economics — main value is utilidad/kg
    unit_economics: ue.utilidadKg,

    // 6. Liquidez = Current Assets / Current Liabilities
    // This company uses 102-131 for assets, 200 for all liabilities (sub-segmented via 2nd segment)
    liquidez: (() => {
      const currentAssets = sumAccountRange(trialBalance, '102', '131')
      const currentLiabilities = sumAccountRange(trialBalance, '200', '200')
      return currentLiabilities > 0 ? currentAssets / currentLiabilities : 0
    })(),

    // 7. Razón de Endeudamiento = Total Liabilities / Total Assets
    razon_endeudamiento: (() => {
      const totalLiabilities = sumAccountRange(trialBalance, '200', '299')
      const totalAssets = sumAccountRange(trialBalance, '100', '199')
      return totalAssets > 0 ? totalLiabilities / totalAssets : 0
    })(),

    // 8. Inventario Total in TON (convert from KGS)
    inventario_total: (inventoryPlant + inventoryFiscal) / 1000,
  }

  // Calculate prior year values if available (using same monthly delta logic)
  const priorYearValues: Record<KPIKey, number | null> = priorYearData
    ? (() => {
        const pyYtdRev = Math.abs(sumAccountRange(priorYearData.trialBalance, '400', '499'))
        const pyYtdCogs = sumAccountRange(priorYearData.trialBalance, '500', '599')
        const pyPriorRev = priorYearData.priorMonthTrialBalance
          ? Math.abs(sumAccountRange(priorYearData.priorMonthTrialBalance, '400', '499')) : 0
        const pyPriorCogs = priorYearData.priorMonthTrialBalance
          ? sumAccountRange(priorYearData.priorMonthTrialBalance, '500', '599') : 0
        const pyPeriodRev = pyYtdRev - pyPriorRev
        const pyPeriodCogs = pyYtdCogs - pyPriorCogs
        const pyPeriodUtilidad = pyPeriodRev - pyPeriodCogs
        return {
        ventas_ton: priorYearData.salesAggregates.total_kgs / 1000,
        ventas_mxn: priorYearData.salesAggregates.total_mxn,
        utilidad_bruta: pyPeriodUtilidad,
        margen_bruto_pct: pyPeriodRev > 0 ? (pyPeriodUtilidad / pyPeriodRev) * 100 : 0,
        unit_economics: priorUe!.utilidadKg,
        liquidez: (() => {
          const currentAssets = sumAccountRange(priorYearData.trialBalance, '102', '131')
          const currentLiabilities = sumAccountRange(priorYearData.trialBalance, '200', '200')
          return currentLiabilities > 0 ? currentAssets / currentLiabilities : 0
        })(),
        razon_endeudamiento: (() => {
          const totalLiabilities = sumAccountRange(priorYearData.trialBalance, '200', '299')
          const totalAssets = sumAccountRange(priorYearData.trialBalance, '100', '199')
          return totalAssets > 0 ? totalLiabilities / totalAssets : 0
        })(),
        inventario_total: (priorYearData.inventoryPlant + priorYearData.inventoryFiscal) / 1000,
      }
      })()
    : {
        ventas_ton: null,
        ventas_mxn: null,
        utilidad_bruta: null,
        margen_bruto_pct: null,
        unit_economics: null,
        liquidez: null,
        razon_endeudamiento: null,
        inventario_total: null,
      }

  // Map KPI keys to budget metric names
  const BUDGET_KEY_MAP: Record<KPIKey, string> = {
    ventas_ton: 'toneladas_vendidas',
    ventas_mxn: 'ventas_mxn',
    utilidad_bruta: 'utilidad_bruta',
    margen_bruto_pct: 'margen_bruto',
    unit_economics: 'precio_material',
    liquidez: 'liquidez',
    razon_endeudamiento: 'razon_endeudamiento',
    inventario_total: 'inventario_total',
  }

  // Build KPIResult[] in KPI_ORDER
  return KPI_ORDER.map((kpiKey) => {
    const config = KPI_CONFIGS[kpiKey]
    const actualValue = kpiValues[kpiKey]
    const budgetKey = BUDGET_KEY_MAP[kpiKey]
    const budgetValue = budgetMap?.[budgetKey] ?? budgetMap?.[kpiKey] ?? null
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

    const result: KPIResult = {
      key: kpiKey,
      name: config.name,
      value: actualValue,
      unit: config.unit,
      trafficLight,
      budgetDelta,
      yoyDelta,
      direction: config.direction,
    }

    // Add sub-values for unit_economics card
    if (kpiKey === 'unit_economics') {
      const yoyPrecio = priorUe && priorUe.precioKg !== 0
        ? ((ue.precioKg - priorUe.precioKg) / Math.abs(priorUe.precioKg)) * 100 : null
      const yoyCosto = priorUe && priorUe.costoKg !== 0
        ? ((ue.costoKg - priorUe.costoKg) / Math.abs(priorUe.costoKg)) * 100 : null
      const yoyUtilidad = priorUe && priorUe.utilidadKg !== 0
        ? ((ue.utilidadKg - priorUe.utilidadKg) / Math.abs(priorUe.utilidadKg)) * 100 : null

      // Budget comparisons for unit economics
      const budgetPrecio = budgetMap?.['precio_material'] ?? null
      const budgetCosto = budgetMap?.['costo_material'] ?? null
      const budgetUtilidadKg = budgetPrecio !== null && budgetCosto !== null
        ? budgetPrecio - budgetCosto : null

      const deltaPrecio = budgetPrecio !== null && budgetPrecio !== 0
        ? ((ue.precioKg - budgetPrecio) / Math.abs(budgetPrecio)) * 100 : null
      const deltaCosto = budgetCosto !== null && budgetCosto !== 0
        ? ((ue.costoKg - budgetCosto) / Math.abs(budgetCosto)) * 100 : null
      const deltaUtilidad = budgetUtilidadKg !== null && budgetUtilidadKg !== 0
        ? ((ue.utilidadKg - budgetUtilidadKg) / Math.abs(budgetUtilidadKg)) * 100 : null

      result.subValues = [
        { label: 'Precio/kg', value: ue.precioKg, unit: 'currency', yoyDelta: yoyPrecio, budgetDelta: deltaPrecio },
        { label: 'Costo/kg', value: ue.costoKg, unit: 'currency', yoyDelta: yoyCosto, budgetDelta: deltaCosto },
        { label: 'Utilidad/kg', value: ue.utilidadKg, unit: 'currency', yoyDelta: yoyUtilidad, budgetDelta: deltaUtilidad },
      ]
    }

    // Add sub-values for inventory card (planta vs fiscal in TON)
    if (kpiKey === 'inventario_total') {
      const priorPlantTon = priorYearData ? priorYearData.inventoryPlant / 1000 : null
      const priorFiscalTon = priorYearData ? priorYearData.inventoryFiscal / 1000 : null
      const plantTon = inventoryPlant / 1000
      const fiscalTon = inventoryFiscal / 1000

      result.subValues = [
        {
          label: 'Planta',
          value: plantTon,
          unit: 'weight',
          yoyDelta: priorPlantTon && priorPlantTon !== 0
            ? ((plantTon - priorPlantTon) / Math.abs(priorPlantTon)) * 100 : null,
          budgetDelta: null,
        },
        {
          label: 'Fiscal',
          value: fiscalTon,
          unit: 'weight',
          yoyDelta: priorFiscalTon && priorFiscalTon !== 0
            ? ((fiscalTon - priorFiscalTon) / Math.abs(priorFiscalTon)) * 100 : null,
          budgetDelta: null,
        },
      ]
    }

    return result
  })
}
