// Capital Structure & Balance Sheet Types

export interface BalanceSheetLineItems {
  activoCirculante: number
  activoFijo: number
  totalActivo: number
  pasivoCortoplazo: number
  pasivoLargoplazo: number
  totalPasivo: number
  capital: number
  totalPasivoCapital: number
  // Equity breakdown
  capitalSocial: number
  perdidasAcumuladas: number
  resultadoEjercicio: number // Computed from P&L accounts (Rev - COGS - OpEx - Fin)
  otrosActivosAjuste: number // Plug to balance A = P + C (absorbed by Otros Activos Circulantes)
}

export interface BalanceSheetData {
  current: BalanceSheetLineItems
  priorMonth: BalanceSheetLineItems | null
  priorYear: BalanceSheetLineItems | null
}

export interface PLData {
  ebit: number
  ebitda: number
  interestExpense: number
}

export interface SolvencyMetrics {
  razonEndeudamiento: number    // Liab/Assets (lower-is-better, green <=0.5)
  apalancamiento: number        // Liab/Capital (lower-is-better, green <=1.0)
  apalancamientoConCosto: number // InterestBearingDebt/Capital (210-xxx / equity)
  coberturaIntereses: number    // EBIT/Interest (higher-is-better, green >=2.5)
  deudaEBITDA: number           // Liab/EBITDA (lower-is-better, green <=3.0)
  capitalTrabajoNeto: number    // CurrentAssets - CurrentLiab (absolute MXN)
  capitalTrabajoRatio: number   // NWC/TotalAssets (higher-is-better, green >=0.2)
}

export type SolvencyKey = keyof SolvencyMetrics

export interface SolvencySeriesPoint {
  month: number
  year: number
  label: string
  razonEndeudamiento: number
  apalancamiento: number
  apalancamientoConCosto: number
  coberturaIntereses: number
  deudaEBITDA: number
  capitalTrabajoNeto: number
  capitalTrabajoRatio: number
}

export interface LiabilityAccount {
  cuentaCodigo: string
  cuentaNombre: string
  currentBalance: number
  priorYearBalance: number | null
}

export interface AccountDetail {
  cuentaCodigo: string
  cuentaNombre: string
  level: number
  currentBalance: number
  priorMonthBalance: number | null
  priorYearBalance: number | null
}

export interface CapitalPageData {
  balanceSheet: BalanceSheetData
  solvencyMetrics: SolvencyMetrics
  solvencySeries: SolvencySeriesPoint[]
  liabilityAccounts: LiabilityAccount[]
  allAccounts: AccountDetail[]
  plData: PLData
}
