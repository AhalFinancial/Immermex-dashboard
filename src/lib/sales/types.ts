// Sales & Profitability Analysis Type Definitions
// Types for time-series metrics, P&L calculations, and top N queries

/**
 * Monthly metric with comparisons to budget and prior year
 */
export interface MonthlyMetric {
  month: number
  month_name: string
  actual: number | null
  budget: number | null
  prior_year: number | null
}

/**
 * Time-series data for all sales and profitability metrics
 * Each property contains an array of monthly values with comparisons
 */
export interface SalesTimeSeriesData {
  ventas_ton: MonthlyMetric[]
  ventas_mxn: MonthlyMetric[]
  gross_profit: MonthlyMetric[]
  gross_margin_pct: MonthlyMetric[]
  precio_kg: MonthlyMetric[]
  precio_kg_rolling12: Array<{ month_name: string; actual: number | null; costo_kg: number | null; presupuesto: number | null; ppto_costo: number | null }>
  operating_margin: MonthlyMetric[]
  ebitda_margin: MonthlyMetric[]
  net_margin: MonthlyMetric[]
  financial_result: MonthlyMetric[]
}

/**
 * Complete P&L statement for a single month
 * Computed from monthly delta of cumulative YTD trial balance
 */
export interface MonthlyPL {
  month: number
  revenue: number
  cogs: number
  gross_profit: number
  gross_margin_pct: number
  opex: number
  operating_income: number
  operating_margin_pct: number
  ebitda: number
  ebitda_margin_pct: number
  financial_result: number
  net_income: number
  net_margin_pct: number
}

/**
 * Top client with YTD sales and YoY comparison
 */
export interface TopClient {
  client_name: string
  current_ton: number
  current_mxn: number
  prior_year_ton: number
  prior_year_mxn: number
  yoy_delta_ton_pct: number
  yoy_delta_mxn_pct: number
}

/**
 * Top familia with YTD volume and YoY comparison
 */
export interface TopFamilia {
  familia_name: string
  current_ton: number
  current_mxn: number
  prior_year_ton: number
  prior_year_mxn: number
  yoy_delta_ton_pct: number
  yoy_delta_mxn_pct: number
}

/**
 * Top product with YTD volume and YoY comparison
 */
export interface TopProduct {
  product_name: string
  current_ton: number
  current_mxn: number
  prior_year_ton: number
  prior_year_mxn: number
  yoy_delta_pct: number
}
