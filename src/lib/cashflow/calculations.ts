// Cash Flow, Liquidity, and Break-Even Calculations
// Pure calculation functions for financial analysis

import { sumAccountRange, sumAccountRangeExcluding, sumSpecificAccounts, type TrialBalanceRow } from '@/lib/kpi/calculations'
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
  // P&L accounts are cumulative YTD and reset at year-start.
  // Compute P&L only from real months (>=1), excluding the month=0 Dec baseline.
  const realMonthTBs = trialBalances.filter((tb) => tb.month > 0)
  const plSeries = computeMonthlyPLSeries(realMonthTBs)
  const plByMonth = new Map(plSeries.map((pl) => [pl.month, pl]))

  return trialBalances.map((current, idx) => {
    const tb = current.tb
    // Balance sheet delta: use sequential prior (including month=0 Dec baseline)
    const priorTb = idx > 0 ? trialBalances[idx - 1].tb : null
    // P&L: use the year-only series (Jan prior = 0, not Dec prior year)
    const pl = plByMonth.get(current.month)

    // Helpers
    const delta = (start: string, end: string) => {
      if (!priorTb) return 0
      return sumAccountRange(tb, start, end) - sumAccountRange(priorTb, start, end)
    }
    const deltaExcl = (start: string, end: string, excl: string[]) => {
      if (!priorTb) return 0
      return sumAccountRangeExcluding(tb, start, end, excl) - sumAccountRangeExcluding(priorTb, start, end, excl)
    }
    const deltaAccts = (codes: string[]) => {
      if (!priorTb) return 0
      return sumSpecificAccounts(tb, codes) - sumSpecificAccounts(priorTb, codes)
    }

    // For month=0 sentinel (Dec baseline), no P&L available — use zero
    const netIncome = pl?.net_income ?? 0

    // === OPERATING ===
    const deltaAR = delta('103', '106')
    // Inventario excl transit (108-005, 108-007) and almacen fiscal (108-006)
    const deltaInventory = deltaExcl('108', '108', ['108-005', '108-006', '108-007'])
    // Proveedores: nacionales (200) + extranjeros (204, excl LP 204-001, 204-009)
    const deltaProveedores = delta('200', '200') + deltaExcl('204', '204', ['204-001', '204-009'])
    // Acreedores Diversos (201)
    const deltaAcreedores = delta('201', '201')
    // Net tax: asset (109+110) minus liability (202+203)
    const deltaFiscalNeto = delta('109', '110') - delta('202', '203')

    // === INVESTING ===
    const investingCashFlow = -delta('120', '131')

    // === FINANCING ===
    const financingCashFlow = delta('210', '210')
    const proveedoresLP = deltaAccts(['204-001-000', '204-009-000'])

    // Net cash flow = actual change in bank accounts (102) — ground truth
    const netCashFlow = delta('102', '102')

    // Operating before plug
    const operatingBeforePlug = netIncome
      - deltaAR - deltaInventory - deltaFiscalNeto
      + deltaProveedores + deltaAcreedores

    // Plug: "Otros Ajustes de CT" absorbs any residual so flows sum exactly
    const deltaOtherWC = netCashFlow - operatingBeforePlug - investingCashFlow - financingCashFlow - proveedoresLP

    const operatingCashFlow = operatingBeforePlug + deltaOtherWC

    return {
      month: current.month,
      netIncome: netIncome,
      wcAdjustments: {
        deltaAR,
        deltaInventory,
        deltaProveedores,
        deltaAcreedores,
        deltaFiscalNeto,
        deltaOtherWC,
      },
      operatingCashFlow,
      investingCashFlow,
      financingCashFlow,
      proveedoresLP,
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
  accountsReceivable: number  // from TB: sum accounts 103-106 (Clientes/CxC)
  inventory: number           // from TB: sum accounts 108-xxx (total inventory)
  invPlanta: number           // Planta inventory (108 excl 005,006,007)
  invTransito: number         // En transito (108-005 + 108-007)
  invAlmacenFiscal: number    // Almacen fiscal (108-006)
  accountsPayable: number     // from TB: proveedores nacionales (200) + extranjeros (204 excl LP)
  ytdRevenue: number          // YTD revenue (sum of months 1..N)
  ytdCOGS: number             // YTD COGS (sum of months 1..N)
  daysInPeriod: number        // Number of days in YTD period (e.g., 90 for Q1)
}): CashCycleData {
  const dailyRevenue = params.daysInPeriod > 0 ? params.ytdRevenue / params.daysInPeriod : 0
  const dailyCOGS = params.daysInPeriod > 0 ? params.ytdCOGS / params.daysInPeriod : 0

  const diasCxC = dailyRevenue > 0 ? params.accountsReceivable / dailyRevenue : 0
  const diasInventario = dailyCOGS > 0 ? params.inventory / dailyCOGS : 0
  const diasInvPlanta = dailyCOGS > 0 ? params.invPlanta / dailyCOGS : 0
  const diasInvTransito = dailyCOGS > 0 ? params.invTransito / dailyCOGS : 0
  const diasInvAlmacenFiscal = dailyCOGS > 0 ? params.invAlmacenFiscal / dailyCOGS : 0
  const diasCxP = dailyCOGS > 0 ? params.accountsPayable / dailyCOGS : 0
  const cicloEfectivo = diasCxC + diasInventario - diasCxP

  return {
    diasCxC,
    diasInventario,
    diasInvPlanta,
    diasInvTransito,
    diasInvAlmacenFiscal,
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

  // Helper to add a waterfall bar
  function addBar(label: string, value: number, skipIfZero = false) {
    if (skipIfZero && Math.abs(value) < 0.5) return
    bars.push({
      label,
      value,
      start: runningTotal,
      end: runningTotal + value,
      type: value >= 0 ? 'positive' : 'negative',
      range: value >= 0 ? [runningTotal, runningTotal + value] : [runningTotal + value, runningTotal],
    })
    runningTotal += value
  }

  // WC adjustments (asset increase = negative cash impact, liability increase = positive)
  addBar('Cuentas por Cobrar', -cashFlow.wcAdjustments.deltaAR)
  addBar('Inventario', -cashFlow.wcAdjustments.deltaInventory)
  addBar('Proveedores', cashFlow.wcAdjustments.deltaProveedores)
  addBar('Acreedores Div.', cashFlow.wcAdjustments.deltaAcreedores, true)
  addBar('Fiscal Neto', -cashFlow.wcAdjustments.deltaFiscalNeto, true)
  addBar('Otros Ajustes CT', cashFlow.wcAdjustments.deltaOtherWC, true)

  // Investing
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

  addBar('Deuda Financiera', cashFlow.financingCashFlow, true)
  addBar('Proveedores LP', cashFlow.proveedoresLP, true)

  // Final bar: Net Cash Flow (total, starts from 0)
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
