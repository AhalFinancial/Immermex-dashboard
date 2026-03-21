/**
 * Capital Structure & Balance Sheet Calculations
 *
 * Pure calculation functions for balance sheet, solvency metrics, and P&L.
 * All functions use trial balance data from Supabase gl_trial_balance.
 */

import { sumAccountRange, type TrialBalanceRow } from '@/lib/kpi/calculations'
import type { TrafficLight } from '@/lib/kpi/types'
import { CAPITAL_RANGES } from './account-ranges'
import type { BalanceSheetData, SolvencyMetrics, PLData } from './types'

/**
 * Computes balance sheet from trial balance snapshot.
 * BS values = trial balance saldo_final (no derivation needed).
 *
 * @param currentPeriodTB - Trial balance for selected period
 * @param priorYearTB - Trial balance for same period prior year (for YoY comparison)
 * @returns BalanceSheetData with current and prior year values
 */
export function computeBalanceSheet(
  currentPeriodTB: TrialBalanceRow[],
  priorYearTB: TrialBalanceRow[] | null
): BalanceSheetData {
  // ACTIVO (100-199)
  const activoCirculante = sumAccountRange(currentPeriodTB, '102', '119')
  const activoFijo = sumAccountRange(currentPeriodTB, '120', '199')
  const totalActivo = activoCirculante + activoFijo

  // PASIVO (200-299)
  // Per D-05: 200-209 = Corto Plazo, 210-299 = Largo Plazo
  const pasivoCortoplazo = sumAccountRange(currentPeriodTB, '200', '209')
  const pasivoLargoplazo = sumAccountRange(currentPeriodTB, '210', '299')
  const totalPasivo = pasivoCortoplazo + pasivoLargoplazo

  // CAPITAL (300-399)
  const capital = sumAccountRange(currentPeriodTB, '300', '399')

  const totalPasivoCapital = totalPasivo + capital

  // Prior year (same logic)
  const priorYear = priorYearTB ? {
    activoCirculante: sumAccountRange(priorYearTB, '102', '119'),
    activoFijo: sumAccountRange(priorYearTB, '120', '199'),
    totalActivo: sumAccountRange(priorYearTB, '102', '119') + sumAccountRange(priorYearTB, '120', '199'),
    pasivoCortoplazo: sumAccountRange(priorYearTB, '200', '209'),
    pasivoLargoplazo: sumAccountRange(priorYearTB, '210', '299'),
    totalPasivo: sumAccountRange(priorYearTB, '200', '299'),
    capital: sumAccountRange(priorYearTB, '300', '399'),
    totalPasivoCapital: sumAccountRange(priorYearTB, '200', '299') + sumAccountRange(priorYearTB, '300', '399'),
  } : null

  return {
    current: {
      activoCirculante,
      activoFijo,
      totalActivo,
      pasivoCortoplazo,
      pasivoLargoplazo,
      totalPasivo,
      capital,
      totalPasivoCapital,
    },
    priorYear,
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
  const ytdFinancial = sumAccountRange(currentMonthTB, '700', '799')

  // Prior month values (for delta)
  const priorRev = priorMonthTB ? Math.abs(sumAccountRange(priorMonthTB, '400', '499')) : 0
  const priorCogs = priorMonthTB ? sumAccountRange(priorMonthTB, '500', '599') : 0
  const priorOpex = priorMonthTB ? sumAccountRange(priorMonthTB, '600', '699') : 0
  const priorFin = priorMonthTB ? sumAccountRange(priorMonthTB, '700', '799') : 0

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
  const totalLiabilities = sumAccountRange(tb, '200', '299')
  const totalAssets = sumAccountRange(tb, '100', '199')
  const capital = sumAccountRange(tb, '300', '399')
  const currentAssets = sumAccountRange(tb, '102', '119') // Activo Circulante (excludes fixed assets)
  const currentLiabilities = sumAccountRange(tb, '200', '209') // Corto plazo per D-05

  return {
    // 1. Debt Ratio (lower is better)
    razonEndeudamiento: totalAssets > 0 ? totalLiabilities / totalAssets : 0,

    // 2. Leverage (lower is better, but 0 means no debt which may indicate underleveraged)
    apalancamiento: capital > 0 ? totalLiabilities / capital : 0,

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
