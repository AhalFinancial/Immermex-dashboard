import type { TrialBalanceRow } from '@/lib/kpi/calculations'

/** Individual cash flow component with label for waterfall display */
export interface CashFlowComponent {
  label: string
  value: number
}

/** Complete cash flow data for a single month (indirect method) */
export interface CashFlowData {
  month: number
  // Operating activities
  netIncome: number
  wcAdjustments: {
    deltaAR: number              // CxC (103-106)
    deltaInventory: number       // Inventario (108, excl transit & almacen fiscal)
    deltaProveedores: number     // Proveedores nacionales (200) + extranjeros (204, excl LP)
    deltaAcreedores: number      // Acreedores Diversos (201)
    deltaFiscalNeto: number      // Net tax: assets (109+110) - liabilities (202+203)
    deltaOtherWC: number         // Plug: residual so Op+Inv+Fin = Net Cash Flow
  }
  operatingCashFlow: number
  // Investing activities
  investingCashFlow: number   // Fixed asset changes (120-131)
  // Financing activities
  financingCashFlow: number   // Deuda Financiera (210)
  proveedoresLP: number       // Proveedores LP (204-001, 204-009)
  // Totals
  netCashFlow: number         // Actual cash delta (from bank accounts 102)
}

/** Liquidity metrics from balance sheet (per D-05, D-06, D-07, D-08) */
export interface LiquidityMetrics {
  razonCirculante: number      // Current Assets / Current Liabilities
  pruebaAcida: number          // (Current Assets - Inventory) / Current Liabilities (per D-07)
  capitalDeTrabajo: number     // Current Assets - Current Liabilities (absolute MXN)
  capitalDeTrabajoRatio: number // Working Capital / Total Assets (per D-08)
}

/** Break-even analysis (per D-09, D-10, D-11) */
export interface BreakEvenData {
  breakEvenMXN: number            // Fixed Costs / Contribution Margin Ratio
  breakEvenTON: number            // Fixed Costs / Contribution per TON
  actualRevenue: number           // Current period revenue
  actualVolumeTON: number         // Current period sales in TON
  contributionMarginRatio: number // (Revenue - Variable Costs) / Revenue
  fixedCosts: number              // OpEx (600-699 per D-09)
  variableCosts: number           // COGS (500-599 per D-09)
  isAboveBreakEven: boolean       // revenue >= breakEvenMXN
}

/** Single bar in waterfall chart (per D-03A) */
export interface WaterfallBar {
  label: string
  value: number
  start: number
  end: number
  type: 'positive' | 'negative' | 'total'
  range: [number, number]  // [low, high] for Recharts Bar dataKey
}

/** Monthly cash flow metric for time series charts (per D-03B) */
export interface CashFlowMonthlyMetric {
  month: number
  month_name: string
  actual: number | null
  prior_year: number | null
}

/** 12-month rolling liquidity series for sparklines and trend chart */
export interface LiquiditySeriesPoint {
  month: number
  year: number
  label: string // e.g. "Ene 25"
  razonCirculante: number
  pruebaAcida: number
  capitalDeTrabajo: number
}

/** Cash conversion cycle metrics (per D-09) */
export interface CashCycleData {
  diasCxC: number        // Accounts Receivable / Daily Revenue
  diasInventario: number // Inventory / Daily COGS
  diasInvPlanta: number  // Planta inventory days (108 excl 005,006,007)
  diasInvTransito: number // En transito inventory days (108-005 + 108-007)
  diasInvAlmacenFiscal: number // Almacen fiscal inventory days (108-006)
  diasCxP: number        // Accounts Payable / Daily Purchases (COGS proxy)
  cicloEfectivo: number  // diasCxC + diasInventario - diasCxP
}

/** Complete data bundle for the /cashflow page */
export interface CashFlowPageData {
  // Current month cash flow (for waterfall)
  currentMonthCashFlow: CashFlowData | null
  // Monthly series (for bar chart + table)
  monthlyCashFlow: CashFlowMonthlyMetric[]
  priorYearMonthlyCashFlow: CashFlowMonthlyMetric[]
  // Detailed cash flow breakdown per month
  cashFlowSeries: CashFlowData[]
  priorYearCashFlowSeries: CashFlowData[]
  // Liquidity
  currentLiquidity: LiquidityMetrics
  liquiditySeries: LiquiditySeriesPoint[]
  // Break-even
  breakEven: BreakEvenData
  // Cash conversion cycle
  cashCycle: CashCycleData | null
}
