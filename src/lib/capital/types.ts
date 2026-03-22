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
}

export interface BalanceSheetData {
  current: BalanceSheetLineItems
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
