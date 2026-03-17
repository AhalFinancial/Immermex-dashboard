// Sales Profitability Calculations
// Monthly P&L computation from cumulative YTD trial balance

import { sumAccountRange, type TrialBalanceRow } from '@/lib/kpi/calculations'
import type { MonthlyPL } from './types'

/**
 * Computes monthly P&L figures from trial balances by calculating deltas between months.
 * Trial balance is cumulative YTD, so we subtract prior month to get single-month P&L.
 *
 * @param trialBalances - Array of {month, tb} pairs with TB for each month
 * @returns Array of MonthlyPL with single-month P&L figures
 *
 * NOTE: EBITDA uses Operating Income as proxy because depreciation is not tracked
 * separately in this chart of accounts.
 */
export function computeMonthlyPLSeries(
  trialBalances: Array<{ month: number; tb: TrialBalanceRow[] }>
): MonthlyPL[] {
  return trialBalances.map((current, idx) => {
    const tb = current.tb
    const priorTb = idx > 0 ? trialBalances[idx - 1].tb : null

    // Compute YTD values from current month TB
    const ytdRevenue = Math.abs(sumAccountRange(tb, '400', '499'))
    const ytdCogs = sumAccountRange(tb, '500', '599')
    const ytdOpex = sumAccountRange(tb, '600', '699')
    const ytdFinancial = sumAccountRange(tb, '700', '799')
    const ytdTax = sumAccountRange(tb, '800', '899')

    // Compute prior month YTD values (or 0 for first month)
    const priorRevenue = priorTb ? Math.abs(sumAccountRange(priorTb, '400', '499')) : 0
    const priorCogs = priorTb ? sumAccountRange(priorTb, '500', '599') : 0
    const priorOpex = priorTb ? sumAccountRange(priorTb, '600', '699') : 0
    const priorFinancial = priorTb ? sumAccountRange(priorTb, '700', '799') : 0
    const priorTax = priorTb ? sumAccountRange(priorTb, '800', '899') : 0

    // Single-month figures = current YTD - prior month YTD
    const revenue = ytdRevenue - priorRevenue
    const cogs = ytdCogs - priorCogs
    const opex = ytdOpex - priorOpex
    const financial_result = ytdFinancial - priorFinancial
    const tax = ytdTax - priorTax

    // Derived P&L metrics
    const gross_profit = revenue - cogs
    const operating_income = gross_profit - opex
    const ebitda = operating_income // Proxy: depreciation not tracked separately
    const net_income = operating_income + financial_result - tax

    // Percentage margins (guard against division by zero)
    const gross_margin_pct = revenue > 0 ? (gross_profit / revenue) * 100 : 0
    const operating_margin_pct = revenue > 0 ? (operating_income / revenue) * 100 : 0
    const ebitda_margin_pct = revenue > 0 ? (ebitda / revenue) * 100 : 0
    const net_margin_pct = revenue > 0 ? (net_income / revenue) * 100 : 0

    return {
      month: current.month,
      revenue,
      cogs,
      gross_profit,
      gross_margin_pct,
      opex,
      operating_income,
      operating_margin_pct,
      ebitda,
      ebitda_margin_pct,
      financial_result,
      net_income,
      net_margin_pct,
    }
  })
}
