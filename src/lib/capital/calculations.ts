/**
 * Capital Structure & Balance Sheet Calculations
 *
 * Pure calculation functions for balance sheet, solvency metrics, and P&L.
 * All functions use trial balance data from Supabase gl_trial_balance.
 */

import { sumAccountRange, sumSpecificAccounts, type TrialBalanceRow } from '@/lib/kpi/calculations'
import type { TrafficLight } from '@/lib/kpi/types'
import { CAPITAL_RANGES } from './account-ranges'
import type { BalanceSheetData, BalanceSheetLineItems, SolvencyMetrics, PLData } from './types'

/**
 * Computes balance sheet from trial balance snapshot.
 * BS values = trial balance saldo_final (no derivation needed).
 * Capital = Assets - Liabilities (accounting equation, includes P&L result).
 */
export function computeBalanceSheet(
  currentPeriodTB: TrialBalanceRow[],
  priorMonthTB: TrialBalanceRow[] | null,
  priorYearTB: TrialBalanceRow[] | null
): BalanceSheetData {
  function computeLineItems(tb: TrialBalanceRow[]): BalanceSheetLineItems {
    const activoCirculante = sumAccountRange(tb, '102', '119')
    const activoFijo = sumAccountRange(tb, '120', '199')
    const totalActivo = activoCirculante + activoFijo

    // Base ranges
    const pasivo200_209 = sumAccountRange(tb, '200', '209')
    const pasivo210_299 = sumAccountRange(tb, '210', '299')

    // Reclassifications per company convention (matches Excel estados financieros):
    // 204-001 and 204-009 are proveedores largo plazo (move from 200-209 to LP)
    const provLP204_001 = sumSpecificAccounts(tb, ['204-001-000'])
    const provLP204_009 = sumSpecificAccounts(tb, ['204-009-000'])
    // 210-005 is deuda financiera corto plazo (move from 210+ to CP)
    const deudaCP210_005 = sumSpecificAccounts(tb, ['210-005-000'])
    // 108-006 almacen fiscal inventory → mirrored as CP liability (208)
    // per company convention (bonded warehouse obligation = inventory value).
    // Only add mirror when 208-000-000 doesn't already exist in TB
    // (some months include 208 explicitly; adding mirror then would double-count).
    const has208 = sumSpecificAccounts(tb, ['208-000-000'])
    const almacenFiscalMirror = has208 !== 0 ? 0 : sumSpecificAccounts(tb, ['108-006-000'])

    const pasivoCortoplazo = pasivo200_209 - provLP204_001 - provLP204_009 + deudaCP210_005 + almacenFiscalMirror
    const pasivoLargoplazo = pasivo210_299 - deudaCP210_005 + provLP204_001 + provLP204_009
    const totalPasivo = pasivoCortoplazo + pasivoLargoplazo

    // Equity breakdown
    const capitalSocial = sumSpecificAccounts(tb, ['301-000-000', '304-000-000'])
    const perdidasAcumuladas = sumSpecificAccounts(tb, ['303-000-000'])

    // Resultado del ejercicio from P&L accounts (YTD cumulative)
    const ytdRevenue = Math.abs(sumAccountRange(tb, '400', '499'))
    const ytdCogs = sumAccountRange(tb, '500', '599')
    const ytdOpex = sumAccountRange(tb, '600', '699')
    // Financial: 701 (expenses) - 702 (income) = net financial cost
    // 702 accounts (utilidad cambiaria, intereses ganados) are stored as positive
    // but represent income (credits), so must be subtracted.
    const ytdFinancial = sumAccountRange(tb, '701', '701') - sumAccountRange(tb, '702', '702')
    const resultadoEjercicio = ytdRevenue - ytdCogs - ytdOpex - ytdFinancial

    const capital = capitalSocial + perdidasAcumuladas + resultadoEjercicio
    const totalPasivoCapital = totalPasivo + capital

    // Plug any residual TB imbalance into Otros Activos Circulantes
    // so that totalActivo === totalPasivoCapital exactly.
    const otrosActivosAjuste = totalPasivoCapital - totalActivo
    const adjActivoCirculante = activoCirculante + otrosActivosAjuste
    const adjTotalActivo = adjActivoCirculante + activoFijo

    return {
      activoCirculante: adjActivoCirculante, activoFijo, totalActivo: adjTotalActivo,
      pasivoCortoplazo, pasivoLargoplazo, totalPasivo,
      capital, totalPasivoCapital,
      capitalSocial, perdidasAcumuladas, resultadoEjercicio,
      otrosActivosAjuste,
    }
  }

  return {
    current: computeLineItems(currentPeriodTB),
    priorMonth: priorMonthTB ? computeLineItems(priorMonthTB) : null,
    priorYear: priorYearTB ? computeLineItems(priorYearTB) : null,
  }
}

/**
 * Computes monthly P&L delta for EBIT and interest expense.
 * TB is cumulative YTD. Monthly period = current - prior month.
 * For January: priorMonthTB is null, use YTD values directly.
 *
 * EBIT = Operating Income = Revenue - COGS - OpEx
 * For this company: EBIT = EBITDA (depreciation not separately tracked)
 * Interest Expense = positive values in financial result (700-799)
 *
 * @param currentMonthTB - Trial balance for target month
 * @param priorMonthTB - Trial balance for prior month (null for January)
 */
export function computeMonthlyPL(
  currentMonthTB: TrialBalanceRow[],
  priorMonthTB: TrialBalanceRow[] | null
): PLData {
  // YTD values
  const ytdRevenue = Math.abs(sumAccountRange(currentMonthTB, '400', '499'))
  const ytdCogs = sumAccountRange(currentMonthTB, '500', '599')
  const ytdOpex = sumAccountRange(currentMonthTB, '600', '699')
  // Financial: 701 (expenses) - 702 (income) = net financial cost
  const ytdFinancial = sumAccountRange(currentMonthTB, '701', '701') - sumAccountRange(currentMonthTB, '702', '702')

  // Prior month values (for delta)
  const priorRev = priorMonthTB ? Math.abs(sumAccountRange(priorMonthTB, '400', '499')) : 0
  const priorCogs = priorMonthTB ? sumAccountRange(priorMonthTB, '500', '599') : 0
  const priorOpex = priorMonthTB ? sumAccountRange(priorMonthTB, '600', '699') : 0
  const priorFin = priorMonthTB
    ? sumAccountRange(priorMonthTB, '701', '701') - sumAccountRange(priorMonthTB, '702', '702')
    : 0

  // Monthly period values
  const periodRevenue = ytdRevenue - priorRev
  const periodCogs = ytdCogs - priorCogs
  const periodOpex = ytdOpex - priorOpex
  const periodFinancial = ytdFinancial - priorFin

  // EBIT = Operating Income (before interest and taxes)
  const ebit = periodRevenue - periodCogs - periodOpex

  // EBITDA = EBIT (this company doesn't track D&A separately)
  const ebitda = ebit

  // Interest expense: positive financial result (debit balance)
  // When financial result > 0, it's an expense
  const interestExpense = periodFinancial > 0 ? periodFinancial : 0

  return { ebit, ebitda, interestExpense }
}

/**
 * Computes 5 solvency ratios from balance sheet and P&L data.
 *
 * Ratios:
 * 1. Razón de Endeudamiento (Debt Ratio) = Total Liabilities / Total Assets
 * 2. Apalancamiento (Leverage) = Total Liabilities / Capital
 * 3. Cobertura de Intereses (Interest Coverage) = EBIT / Interest Expense
 * 4. Deuda/EBITDA (Debt-to-EBITDA) = Total Liabilities / EBITDA
 * 5. Capital de Trabajo Neto (Net Working Capital) = Current Assets - Current Liabilities
 */
export function computeSolvencyMetrics(
  tb: TrialBalanceRow[],
  plData: PLData
): SolvencyMetrics {
  const currentAssets = sumAccountRange(tb, '102', '119')
  const fixedAssets = sumAccountRange(tb, '120', '199')
  const totalAssets = currentAssets + fixedAssets
  // Total liabilities includes almacen fiscal mirror (108-006 → 208)
  // Only add mirror when 208 doesn't already exist in TB
  const has208 = sumSpecificAccounts(tb, ['208-000-000'])
  const almacenFiscalMirror = has208 !== 0 ? 0 : sumSpecificAccounts(tb, ['108-006-000'])
  const totalLiabilities = sumAccountRange(tb, '200', '299') + almacenFiscalMirror
  const capital = totalAssets - totalLiabilities

  // Current liabilities with reclassifications (for working capital ratio)
  const base200_209 = sumAccountRange(tb, '200', '209')
  const provLP = sumSpecificAccounts(tb, ['204-001-000', '204-009-000'])
  const deudaCP = sumSpecificAccounts(tb, ['210-005-000'])
  const currentLiabilities = base200_209 - provLP + deudaCP + almacenFiscalMirror

  // Interest-bearing debt (deuda con costo financiero) = account 210
  const deudaConCosto = sumAccountRange(tb, '210', '210')

  return {
    // 1. Debt Ratio (lower is better)
    razonEndeudamiento: totalAssets > 0 ? totalLiabilities / totalAssets : 0,

    // 2. Leverage (lower is better, but 0 means no debt which may indicate underleveraged)
    apalancamiento: capital > 0 ? totalLiabilities / capital : 0,

    // 2b. Leverage with cost (interest-bearing debt only / equity)
    apalancamientoConCosto: capital > 0 ? deudaConCosto / capital : 0,

    // 3. Interest Coverage (higher is better, >2.5 is healthy)
    coberturaIntereses: plData.interestExpense > 0
      ? plData.ebit / plData.interestExpense
      : (plData.ebit > 0 ? 999 : 0), // No interest expense + positive EBIT = excellent coverage

    // 4. Debt-to-EBITDA (lower is better, <3 is healthy for manufacturing)
    deudaEBITDA: plData.ebitda > 0 ? totalLiabilities / plData.ebitda : 0,

    // 5. Net Working Capital (absolute and ratio)
    capitalTrabajoNeto: currentAssets - currentLiabilities,
    capitalTrabajoRatio: totalAssets > 0
      ? (currentAssets - currentLiabilities) / totalAssets
      : 0,
  }
}

/**
 * Gets traffic light color for solvency ratio value.
 *
 * Uses manufacturing-sector thresholds per D-10.
 *
 * @param key - Solvency metric key
 * @param value - Actual metric value
 * @returns TrafficLight ('green', 'yellow', 'red')
 */
export function getSolvencyTrafficLight(key: string, value: number): TrafficLight {
  switch (key) {
    case 'razonEndeudamiento':
      // Lower is better: <=0.5 green, 0.5-0.8 yellow, >0.8 red
      if (value <= 0.5) return 'green'
      if (value <= 0.8) return 'yellow'
      return 'red'

    case 'apalancamiento':
      // Lower is better: <=1.0 green, 1.0-2.0 yellow, >2.0 red
      if (value <= 1.0) return 'green'
      if (value <= 2.0) return 'yellow'
      return 'red'

    case 'apalancamientoConCosto':
      // Lower is better: <=0.5 green, 0.5-1.0 yellow, >1.0 red
      if (value <= 0.5) return 'green'
      if (value <= 1.0) return 'yellow'
      return 'red'

    case 'coberturaIntereses':
      // Higher is better: >=2.5 green, 1.5-2.5 yellow, <1.5 red
      if (value >= 2.5) return 'green'
      if (value >= 1.5) return 'yellow'
      return 'red'

    case 'deudaEBITDA':
      // Lower is better: <=3.0 green, 3.0-5.0 yellow, >5.0 red
      if (value <= 3.0) return 'green'
      if (value <= 5.0) return 'yellow'
      return 'red'

    case 'capitalTrabajoRatio':
      // Higher is better: >=0.2 green, 0.1-0.2 yellow, <0.1 red
      if (value >= 0.2) return 'green'
      if (value >= 0.1) return 'yellow'
      return 'red'

    case 'capitalTrabajoNeto':
      // Use ratio thresholds (absolute value not meaningful for thresholds)
      // This metric typically shows as MXN absolute value but uses ratio for traffic light
      return 'green' // Placeholder - actual implementation uses capitalTrabajoRatio

    default:
      return 'yellow'
  }
}
