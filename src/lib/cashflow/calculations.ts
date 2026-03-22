// Cash Flow, Liquidity, and Break-Even Calculations
// Pure calculation functions for financial analysis

import { sumAccountRange, type TrialBalanceRow } from '@/lib/kpi/calculations'
import { computeMonthlyPLSeries } from '@/lib/sales/calculations'
import { ACCOUNT_RANGES } from './account-ranges'
import type {
  CashFlowData,
  LiquidityMetrics,
  BreakEvenData,
  WaterfallBar,
  CashCycleData,
} from './types'

/**
 * Computes monthly cash flow using indirect method.
 * Derives operating/investing/financing activities from trial balance deltas.
 *
 * @param trialBalances - Array of {month, tb} pairs with TB for each month
 * @returns Array of CashFlowData with cash flow for each month
 *
 * NOTE: January (idx=0) returns zero WC adjustments (no prior month baseline)
 */
export function computeMonthlyCashFlow(
  trialBalances: Array<{ month: number; tb: TrialBalanceRow[] }>
): CashFlowData[] {
  // Get monthly P&L for net income calculation
  const plSeries = computeMonthlyPLSeries(trialBalances)

  return trialBalances.map((current, idx) => {
    const tb = current.tb
    const priorTb = idx > 0 ? trialBalances[idx - 1].tb : null
    const pl = plSeries[idx]

    // Working capital adjustments (compare current vs prior month)
    let deltaAR = 0
    let deltaInventory = 0
    let deltaAP = 0

    if (priorTb) {
      const currentAR = sumAccountRange(tb, ACCOUNT_RANGES.accounts_receivable.start, ACCOUNT_RANGES.accounts_receivable.end)
      const priorAR = sumAccountRange(priorTb, ACCOUNT_RANGES.accounts_receivable.start, ACCOUNT_RANGES.accounts_receivable.end)
      deltaAR = currentAR - priorAR

      const currentInv = sumAccountRange(tb, ACCOUNT_RANGES.inventory.start, ACCOUNT_RANGES.inventory.end)
      const priorInv = sumAccountRange(priorTb, ACCOUNT_RANGES.inventory.start, ACCOUNT_RANGES.inventory.end)
      deltaInventory = currentInv - priorInv

      const currentAP = sumAccountRange(tb, ACCOUNT_RANGES.accounts_payable.start, ACCOUNT_RANGES.accounts_payable.end)
      const priorAP = sumAccountRange(priorTb, ACCOUNT_RANGES.accounts_payable.start, ACCOUNT_RANGES.accounts_payable.end)
      deltaAP = currentAP - priorAP
    }

    // Operating cash flow = Net Income - AR increase - Inv increase + AP increase
    // (Asset increase = cash outflow, Liability increase = cash inflow)
    const operatingCashFlow = pl.net_income - deltaAR - deltaInventory + deltaAP

    // Investing cash flow = negative of fixed asset delta (capex = outflow)
    let investingCashFlow = 0
    if (priorTb) {
      const currentFA = sumAccountRange(tb, ACCOUNT_RANGES.fixed_assets.start, ACCOUNT_RANGES.fixed_assets.end)
      const priorFA = sumAccountRange(priorTb, ACCOUNT_RANGES.fixed_assets.start, ACCOUNT_RANGES.fixed_assets.end)
      investingCashFlow = -(currentFA - priorFA)
    }

    // Financing cash flow = debt delta (debt increase = financing inflow)
    let financingCashFlow = 0
    if (priorTb) {
      const currentDebt = sumAccountRange(tb, ACCOUNT_RANGES.debt.start, ACCOUNT_RANGES.debt.end)
      const priorDebt = sumAccountRange(priorTb, ACCOUNT_RANGES.debt.start, ACCOUNT_RANGES.debt.end)
      financingCashFlow = currentDebt - priorDebt
    }

    const netCashFlow = operatingCashFlow + investingCashFlow + financingCashFlow

    return {
      month: current.month,
      netIncome: pl.net_income,
      wcAdjustments: {
        deltaAR,
        deltaInventory,
        deltaAP,
      },
      operatingCashFlow,
      investingCashFlow,
      financingCashFlow,
      netCashFlow,
    }
  })
}

/**
 * Computes liquidity metrics from balance sheet.
 *
 * @param tb - Trial balance for a single month
 * @returns LiquidityMetrics with ratios and working capital
 */
export function computeLiquidityMetrics(tb: TrialBalanceRow[]): LiquidityMetrics {
  const currentAssets = sumAccountRange(tb, ACCOUNT_RANGES.current_assets.start, ACCOUNT_RANGES.current_assets.end)
  const currentLiabilities = sumAccountRange(tb, ACCOUNT_RANGES.current_liabilities.start, ACCOUNT_RANGES.current_liabilities.end)
  const inventory = sumAccountRange(tb, ACCOUNT_RANGES.inventory.start, ACCOUNT_RANGES.inventory.end)
  const totalAssets = sumAccountRange(tb, ACCOUNT_RANGES.total_assets.start, ACCOUNT_RANGES.total_assets.end)

  // Guard against division by zero
  const razonCirculante = currentLiabilities > 0 ? currentAssets / currentLiabilities : 0
  const pruebaAcida = currentLiabilities > 0 ? (currentAssets - inventory) / currentLiabilities : 0

  const capitalDeTrabajo = currentAssets - currentLiabilities
  const capitalDeTrabajoRatio = totalAssets > 0 ? capitalDeTrabajo / totalAssets : 0

  return {
    razonCirculante,
    pruebaAcida,
    capitalDeTrabajo,
    capitalDeTrabajoRatio,
  }
}

/**
 * Computes break-even analysis.
 * COGS = variable costs, OpEx = fixed costs (per D-09)
 *
 * @param plData - P&L data with revenue, cogs, opex
 * @param salesTON - Sales volume in metric tons
 * @returns BreakEvenData with BEP in MXN and TON
 */
export function computeBreakEven(
  plData: { revenue: number; cogs: number; opex: number },
  salesTON: number
): BreakEvenData {
  const { revenue, cogs, opex } = plData

  // Contribution margin = Revenue - Variable Costs (COGS)
  const contributionMargin = revenue - cogs
  const contributionMarginRatio = revenue > 0 ? contributionMargin / revenue : 0

  // Break-even MXN = Fixed Costs / Contribution Margin Ratio
  const breakEvenMXN = contributionMarginRatio > 0 ? opex / contributionMarginRatio : 0

  // Break-even TON = Fixed Costs / Contribution per TON
  let breakEvenTON = 0
  if (salesTON > 0 && contributionMarginRatio > 0) {
    const pricePerTON = revenue / salesTON
    const variableCostPerTON = cogs / salesTON
    const contributionPerTON = pricePerTON - variableCostPerTON
    breakEvenTON = contributionPerTON > 0 ? opex / contributionPerTON : 0
  }

  return {
    breakEvenMXN,
    breakEvenTON,
    actualRevenue: revenue,
    actualVolumeTON: salesTON,
    contributionMarginRatio,
    fixedCosts: opex,
    variableCosts: cogs,
    isAboveBreakEven: revenue >= breakEvenMXN,
  }
}

/**
 * Computes cash conversion cycle metrics.
 * Measures working capital efficiency (days tied up in AR/Inv vs AP).
 *
 * @param params - Balance sheet positions and YTD P&L totals
 * @returns CashCycleData with days in each component and net cycle
 */
export function computeCashCycle(params: {
  accountsReceivable: number  // from TB: sum accounts 105-xxx (Clientes/CxC)
  inventory: number           // from TB: sum accounts 115-xxx (Inventarios)
  accountsPayable: number     // from TB: sum accounts 201-xxx (Proveedores)
  ytdRevenue: number          // YTD revenue (sum of months 1..N)
  ytdCOGS: number             // YTD COGS (sum of months 1..N)
  daysInPeriod: number        // Number of days in YTD period (e.g., 90 for Q1)
}): CashCycleData {
  const dailyRevenue = params.daysInPeriod > 0 ? params.ytdRevenue / params.daysInPeriod : 0
  const dailyCOGS = params.daysInPeriod > 0 ? params.ytdCOGS / params.daysInPeriod : 0

  const diasCxC = dailyRevenue > 0 ? params.accountsReceivable / dailyRevenue : 0
  const diasInventario = dailyCOGS > 0 ? params.inventory / dailyCOGS : 0
  const diasCxP = dailyCOGS > 0 ? params.accountsPayable / dailyCOGS : 0
  const cicloEfectivo = diasCxC + diasInventario - diasCxP

  return {
    diasCxC,
    diasInventario,
    diasCxP,
    cicloEfectivo,
  }
}

/**
 * Transforms cash flow data into waterfall chart format.
 * Builds cumulative sequence with Spanish labels.
 *
 * @param cashFlow - CashFlowData for a single month
 * @returns Array of WaterfallBar with cumulative ranges for Recharts
 */
export function transformToWaterfall(cashFlow: CashFlowData): WaterfallBar[] {
  const bars: WaterfallBar[] = []
  let runningTotal = 0

  // Bar 1: Net Income (start from 0)
  const netIncomeBar: WaterfallBar = {
    label: 'Utilidad Neta',
    value: cashFlow.netIncome,
    start: 0,
    end: cashFlow.netIncome,
    type: 'positive',
    range: [0, cashFlow.netIncome],
  }
  bars.push(netIncomeBar)
  runningTotal = cashFlow.netIncome

  // Bar 2: Cuentas por Cobrar (AR increase = negative impact)
  const arImpact = -cashFlow.wcAdjustments.deltaAR
  const arBar: WaterfallBar = {
    label: 'Cuentas por Cobrar',
    value: arImpact,
    start: runningTotal,
    end: runningTotal + arImpact,
    type: arImpact >= 0 ? 'positive' : 'negative',
    range: arImpact >= 0 ? [runningTotal, runningTotal + arImpact] : [runningTotal + arImpact, runningTotal],
  }
  bars.push(arBar)
  runningTotal += arImpact

  // Bar 3: Inventario (inventory increase = negative impact)
  const invImpact = -cashFlow.wcAdjustments.deltaInventory
  const invBar: WaterfallBar = {
    label: 'Inventario',
    value: invImpact,
    start: runningTotal,
    end: runningTotal + invImpact,
    type: invImpact >= 0 ? 'positive' : 'negative',
    range: invImpact >= 0 ? [runningTotal, runningTotal + invImpact] : [runningTotal + invImpact, runningTotal],
  }
  bars.push(invBar)
  runningTotal += invImpact

  // Bar 4: Cuentas por Pagar (AP increase = positive impact)
  const apImpact = cashFlow.wcAdjustments.deltaAP
  const apBar: WaterfallBar = {
    label: 'Cuentas por Pagar',
    value: apImpact,
    start: runningTotal,
    end: runningTotal + apImpact,
    type: apImpact >= 0 ? 'positive' : 'negative',
    range: apImpact >= 0 ? [runningTotal, runningTotal + apImpact] : [runningTotal + apImpact, runningTotal],
  }
  bars.push(apBar)
  runningTotal += apImpact

  // Bar 5: Investing
  const investingBar: WaterfallBar = {
    label: 'Inversion',
    value: cashFlow.investingCashFlow,
    start: runningTotal,
    end: runningTotal + cashFlow.investingCashFlow,
    type: cashFlow.investingCashFlow >= 0 ? 'positive' : 'negative',
    range: cashFlow.investingCashFlow >= 0
      ? [runningTotal, runningTotal + cashFlow.investingCashFlow]
      : [runningTotal + cashFlow.investingCashFlow, runningTotal],
  }
  bars.push(investingBar)
  runningTotal += cashFlow.investingCashFlow

  // Bar 6: Financing
  const financingBar: WaterfallBar = {
    label: 'Financiamiento',
    value: cashFlow.financingCashFlow,
    start: runningTotal,
    end: runningTotal + cashFlow.financingCashFlow,
    type: cashFlow.financingCashFlow >= 0 ? 'positive' : 'negative',
    range: cashFlow.financingCashFlow >= 0
      ? [runningTotal, runningTotal + cashFlow.financingCashFlow]
      : [runningTotal + cashFlow.financingCashFlow, runningTotal],
  }
  bars.push(financingBar)
  runningTotal += cashFlow.financingCashFlow

  // Bar 7: Net Cash Flow (total, starts from 0)
  const netBar: WaterfallBar = {
    label: 'Flujo Neto de Efectivo',
    value: cashFlow.netCashFlow,
    start: 0,
    end: cashFlow.netCashFlow,
    type: 'total',
    range: cashFlow.netCashFlow >= 0 ? [0, cashFlow.netCashFlow] : [cashFlow.netCashFlow, 0],
  }
  bars.push(netBar)

  return bars
}
