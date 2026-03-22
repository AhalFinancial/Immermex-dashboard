// Sales Profitability Data Fetching
// Time-series queries with Supabase pagination, monthly P&L, and top N rankings

import { createClient } from '@/lib/supabase/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { TrialBalanceRow } from '@/lib/kpi/calculations'
import type { SalesTimeSeriesData, MonthlyPL, TopClient, TopFamilia } from './types'
import { computeMonthlyPLSeries } from './calculations'
import { getSpanishMonthName, getSpanishMonthAbbr } from '@/lib/charts/formatters'

const PAGE_SIZE = 1000

/**
 * Fetches all trial balance rows for a period using pagination.
 * CRITICAL: Supabase has a 1000-row default limit. Must paginate manually.
 */
async function fetchTrialBalancePaginated(
  supabase: SupabaseClient,
  periodId: number
): Promise<TrialBalanceRow[]> {
  let allRows: TrialBalanceRow[] = []
  let offset = 0
  let hasMore = true

  while (hasMore) {
    const { data, error } = await supabase
      .from('gl_trial_balance')
      .select('cuenta_codigo, saldo_final')
      .eq('period_id', periodId)
      .range(offset, offset + PAGE_SIZE - 1)
    if (error) throw error
    const rows = (data || []) as TrialBalanceRow[]
    allRows = allRows.concat(rows)
    hasMore = rows.length === PAGE_SIZE
    offset += PAGE_SIZE
  }

  return allRows
}

/**
 * Fetches sales_transactions rows using pagination.
 * CRITICAL: Full-year sales queries WILL exceed 1000 rows.
 */
async function fetchSalesRowsPaginated(
  supabase: SupabaseClient,
  filter: { ano: number; mes_min?: number; mes_max?: number }
): Promise<Array<{ cliente: string; codigo: string; nombre_producto: string | null; familia: string | null; kgs: number; mxn: number; mes: number }>> {
  let allRows: Array<{ cliente: string; codigo: string; nombre_producto: string | null; familia: string | null; kgs: number; mxn: number; mes: number }> = []
  let offset = 0
  let hasMore = true

  while (hasMore) {
    let query = supabase
      .from('sales_transactions')
      .select('cliente, codigo, nombre_producto, familia, kgs, mxn, mes')
      .eq('ano', filter.ano)
      .range(offset, offset + PAGE_SIZE - 1)

    if (filter.mes_min !== undefined) {
      query = query.gte('mes', filter.mes_min)
    }
    if (filter.mes_max !== undefined) {
      query = query.lte('mes', filter.mes_max)
    }

    const { data, error } = await query
    if (error) throw error
    const rows = (data || []) as Array<{ cliente: string; codigo: string; nombre_producto: string | null; familia: string | null; kgs: number; mxn: number; mes: number }>
    allRows = allRows.concat(rows)
    hasMore = rows.length === PAGE_SIZE
    offset += PAGE_SIZE
  }

  return allRows
}

/**
 * Aggregates sales rows by month.
 * @returns Record<month, {kgs, mxn}>
 */
function aggregateSalesByMonth(
  rows: Array<{ mes: number; kgs: number; mxn: number }>
): Record<number, { kgs: number; mxn: number }> {
  const result: Record<number, { kgs: number; mxn: number }> = {}
  for (const row of rows) {
    if (!result[row.mes]) {
      result[row.mes] = { kgs: 0, mxn: 0 }
    }
    result[row.mes].kgs += row.kgs || 0
    result[row.mes].mxn += row.mxn || 0
  }
  return result
}

/**
 * Fetches period_ids for Jan through given month in a given year.
 */
async function fetchPeriodIdsForYTD(
  supabase: SupabaseClient,
  year: number,
  month: number
): Promise<Array<{ month: number; period_id: number }>> {
  const { data, error } = await supabase
    .from('dim_period')
    .select('month, period_id')
    .eq('year', year)
    .gte('month', 1)
    .lte('month', month)
    .order('month', { ascending: true })

  if (error) throw error
  return (data || []) as Array<{ month: number; period_id: number }>
}

/**
 * Fetches time-series data for all 9 metrics: sales (ton/mxn), margins, unit price, financial result.
 * Returns MonthlyMetric[] arrays with actual, budget, and prior_year comparisons.
 *
 * @param params - {year, month, scenario}
 * @returns SalesTimeSeriesData with 9 metric arrays
 */
export async function fetchSalesTimeSeries(params: {
  year: number
  month: number
  scenario: string
}): Promise<SalesTimeSeriesData> {
  const { year, month, scenario } = params
  const supabase = await createClient()

  // Build months array [1, 2, ..., 12] — show all months, null for future
  const months = Array.from({ length: 12 }, (_, i) => i + 1)

  // Fetch period_ids for full year (all 12 months) for both current and prior year
  const [currentYearPeriods, priorYearPeriods] = await Promise.all([
    fetchPeriodIdsForYTD(supabase, year, 12),
    fetchPeriodIdsForYTD(supabase, year - 1, 12),
  ])

  // Parallel fetch all required data — prior year and budget for full 12 months
  const [
    currentSalesRows,
    priorSalesRows,
    currentYearBudgetData,
  ] = await Promise.all([
    // Current year sales (only months with data: 1..month)
    fetchSalesRowsPaginated(supabase, { ano: year, mes_min: 1, mes_max: month }),

    // Prior year sales (all 12 months — full year comparison)
    fetchSalesRowsPaginated(supabase, { ano: year - 1, mes_min: 1, mes_max: 12 }),

    // Budget metrics for current year (all 12 months)
    supabase
      .from('budget_metrics')
      .select('period_id, metric_name, metric_value')
      .in('period_id', currentYearPeriods.map((p) => p.period_id))
      .eq('scenario', scenario),
  ])

  if (currentYearBudgetData.error) throw currentYearBudgetData.error

  // Aggregate sales by month
  const currentSalesByMonth = aggregateSalesByMonth(currentSalesRows)
  const priorSalesByMonth = aggregateSalesByMonth(priorSalesRows)

  // Fetch trial balances: current year up to selected month, prior year all 12 months
  const currentTBs = await Promise.all(
    currentYearPeriods.filter((p) => p.month <= month).map(async (p) => ({
      month: p.month,
      tb: await fetchTrialBalancePaginated(supabase, p.period_id),
    }))
  )
  const priorTBs = await Promise.all(
    priorYearPeriods.map(async (p) => ({
      month: p.month,
      tb: await fetchTrialBalancePaginated(supabase, p.period_id),
    }))
  )

  // Compute monthly P&L series from TBs (delta between months)
  const currentPLSeries = computeMonthlyPLSeries(currentTBs)
  const priorPLSeries = computeMonthlyPLSeries(priorTBs)

  // Build budget map: period_id -> metric_name -> value
  const budgetByPeriod: Record<number, Record<string, number>> = {}
  const budgetRows = (currentYearBudgetData.data || []) as Array<{
    period_id: number
    metric_name: string
    metric_value: number
  }>
  for (const row of budgetRows) {
    if (!budgetByPeriod[row.period_id]) {
      budgetByPeriod[row.period_id] = {}
    }
    budgetByPeriod[row.period_id][row.metric_name] = row.metric_value
  }

  // Build MonthlyMetric[] for each of the 9 metrics
  // Helper: future months (beyond selected) return null for actual
  const isFuture = (m: number) => m > month

  const ventas_ton = months.map((m) => {
    const periodId = currentYearPeriods.find((p) => p.month === m)?.period_id
    const currentSales = currentSalesByMonth[m] || { kgs: 0, mxn: 0 }
    const priorSales = priorSalesByMonth[m] || { kgs: 0, mxn: 0 }
    const budgetTon = periodId ? budgetByPeriod[periodId]?.['toneladas_vendidas'] ?? null : null

    return {
      month: m,
      month_name: getSpanishMonthName(m),
      actual: isFuture(m) ? null : currentSales.kgs / 1000,
      budget: budgetTon,
      prior_year: priorSales.kgs / 1000,
    }
  })

  const ventas_mxn = months.map((m) => {
    const periodId = currentYearPeriods.find((p) => p.month === m)?.period_id
    const currentSales = currentSalesByMonth[m] || { kgs: 0, mxn: 0 }
    const priorSales = priorSalesByMonth[m] || { kgs: 0, mxn: 0 }
    const budgetMxn = periodId ? budgetByPeriod[periodId]?.['ventas_mxn'] ?? null : null

    return {
      month: m,
      month_name: getSpanishMonthName(m),
      actual: isFuture(m) ? null : currentSales.mxn,
      budget: budgetMxn,
      prior_year: priorSales.mxn,
    }
  })

  const gross_profit = months.map((m) => {
    const periodId = currentYearPeriods.find((p) => p.month === m)?.period_id
    const currentPL = currentPLSeries.find((pl) => pl.month === m)
    const priorPL = priorPLSeries.find((pl) => pl.month === m)
    const budgetGP = periodId ? budgetByPeriod[periodId]?.['utilidad_bruta'] ?? null : null

    return {
      month: m,
      month_name: getSpanishMonthName(m),
      actual: isFuture(m) ? null : (currentPL?.gross_profit ?? 0),
      budget: budgetGP,
      prior_year: priorPL?.gross_profit ?? null,
    }
  })

  const gross_margin_pct = months.map((m) => {
    const currentPL = currentPLSeries.find((pl) => pl.month === m)
    const priorPL = priorPLSeries.find((pl) => pl.month === m)

    return {
      month: m,
      month_name: getSpanishMonthName(m),
      actual: isFuture(m) ? null : (currentPL?.gross_margin_pct ?? 0),
      budget: null,
      prior_year: priorPL?.gross_margin_pct ?? null,
    }
  })

  const precio_kg = months.map((m) => {
    const periodId = currentYearPeriods.find((p) => p.month === m)?.period_id
    const currentSales = currentSalesByMonth[m] || { kgs: 0, mxn: 0 }
    const priorSales = priorSalesByMonth[m] || { kgs: 0, mxn: 0 }
    const currentPrecio = currentSales.kgs > 0 ? currentSales.mxn / currentSales.kgs : 0
    const priorPrecio = priorSales.kgs > 0 ? priorSales.mxn / priorSales.kgs : 0
    const budgetPrecio = periodId ? budgetByPeriod[periodId]?.['precio_material'] ?? null : null

    return {
      month: m,
      month_name: getSpanishMonthName(m),
      actual: isFuture(m) ? null : currentPrecio,
      budget: budgetPrecio,
      prior_year: priorPrecio > 0 ? priorPrecio : null,
    }
  })

  // Compute single budget precio (average across months that have it)
  let budgetPrecioSum = 0
  let budgetPrecioCount = 0
  for (const p of currentYearPeriods) {
    const val = budgetByPeriod[p.period_id]?.['precio_material']
    if (val != null) { budgetPrecioSum += val; budgetPrecioCount++ }
  }
  const budgetPrecioFlat = budgetPrecioCount > 0 ? budgetPrecioSum / budgetPrecioCount : null

  // Compute single budget costo (average across months that have it)
  let budgetCostoSum = 0
  let budgetCostoCount = 0
  for (const p of currentYearPeriods) {
    const val = budgetByPeriod[p.period_id]?.['costo_material']
    if (val != null) { budgetCostoSum += val; budgetCostoCount++ }
  }
  const budgetCostoFlat = budgetCostoCount > 0 ? budgetCostoSum / budgetCostoCount : null

  // Build rolling 12-month precio_kg: prior year (month+1..12) + current year (1..month)
  const precio_kg_rolling12: Array<{ month_name: string; actual: number | null; costo_kg: number | null; presupuesto: number | null; ppto_costo: number | null }> = []
  // Prior year months after current month
  for (let m = month + 1; m <= 12; m++) {
    const sales = priorSalesByMonth[m] || { kgs: 0, mxn: 0 }
    const precio = sales.kgs > 0 ? sales.mxn / sales.kgs : null
    const priorPL = priorPLSeries.find((pl) => pl.month === m)
    const costoKg = priorPL && sales.kgs > 0 ? priorPL.cogs / sales.kgs : null
    precio_kg_rolling12.push({
      month_name: `${getSpanishMonthAbbr(m)} ${String(year - 1).slice(2)}`,
      actual: precio,
      costo_kg: costoKg,
      presupuesto: budgetPrecioFlat,
      ppto_costo: budgetCostoFlat,
    })
  }
  // Current year months 1..month
  for (let m = 1; m <= month; m++) {
    const sales = currentSalesByMonth[m] || { kgs: 0, mxn: 0 }
    const precio = sales.kgs > 0 ? sales.mxn / sales.kgs : null
    const currentPL = currentPLSeries.find((pl) => pl.month === m)
    const costoKg = currentPL && sales.kgs > 0 ? currentPL.cogs / sales.kgs : null
    precio_kg_rolling12.push({
      month_name: `${getSpanishMonthAbbr(m)} ${String(year).slice(2)}`,
      actual: precio,
      costo_kg: costoKg,
      presupuesto: budgetPrecioFlat,
      ppto_costo: budgetCostoFlat,
    })
  }

  const operating_margin = months.map((m) => {
    const currentPL = currentPLSeries.find((pl) => pl.month === m)
    const priorPL = priorPLSeries.find((pl) => pl.month === m)

    return {
      month: m,
      month_name: getSpanishMonthName(m),
      actual: isFuture(m) ? null : (currentPL?.operating_margin_pct ?? 0),
      budget: null,
      prior_year: priorPL?.operating_margin_pct ?? null,
    }
  })

  const ebitda_margin = months.map((m) => {
    const currentPL = currentPLSeries.find((pl) => pl.month === m)
    const priorPL = priorPLSeries.find((pl) => pl.month === m)

    return {
      month: m,
      month_name: getSpanishMonthName(m),
      actual: isFuture(m) ? null : (currentPL?.ebitda_margin_pct ?? 0),
      budget: null,
      prior_year: priorPL?.ebitda_margin_pct ?? null,
    }
  })

  const net_margin = months.map((m) => {
    const currentPL = currentPLSeries.find((pl) => pl.month === m)
    const priorPL = priorPLSeries.find((pl) => pl.month === m)

    return {
      month: m,
      month_name: getSpanishMonthName(m),
      actual: isFuture(m) ? null : (currentPL?.net_margin_pct ?? 0),
      budget: null,
      prior_year: priorPL?.net_margin_pct ?? null,
    }
  })

  const financial_result = months.map((m) => {
    const currentPL = currentPLSeries.find((pl) => pl.month === m)
    const priorPL = priorPLSeries.find((pl) => pl.month === m)

    return {
      month: m,
      month_name: getSpanishMonthName(m),
      actual: isFuture(m) ? null : (currentPL?.financial_result ?? 0),
      budget: null,
      prior_year: priorPL?.financial_result ?? null,
    }
  })

  return {
    ventas_ton,
    ventas_mxn,
    gross_profit,
    gross_margin_pct,
    precio_kg,
    precio_kg_rolling12,
    operating_margin,
    ebitda_margin,
    net_margin,
    financial_result,
  }
}

/**
 * Fetches top 10 clients by revenue (MXN) for YTD period with YoY comparison.
 * @param params - {year, month}
 * @returns TopClient[] sorted by current_mxn descending
 */
export async function fetchTopClients(params: {
  year: number
  month: number
}): Promise<TopClient[]> {
  const { year, month } = params
  const supabase = await createClient()

  // Fetch current year sales (all months 1..month) — paginated
  const currentRows = await fetchSalesRowsPaginated(supabase, {
    ano: year,
    mes_min: 1,
    mes_max: month,
  })

  // Aggregate by cliente
  const clientMap: Record<string, { kgs: number; mxn: number }> = {}
  for (const row of currentRows) {
    const client = row.cliente || 'Unknown'
    if (!clientMap[client]) {
      clientMap[client] = { kgs: 0, mxn: 0 }
    }
    clientMap[client].kgs += row.kgs || 0
    clientMap[client].mxn += row.mxn || 0
  }

  // Sort by mxn descending, take top 10
  const topClients = Object.entries(clientMap)
    .map(([client, totals]) => ({ client, ...totals }))
    .sort((a, b) => b.mxn - a.mxn)
    .slice(0, 10)

  // Fetch prior year sales for same months — paginated
  const priorRows = await fetchSalesRowsPaginated(supabase, {
    ano: year - 1,
    mes_min: 1,
    mes_max: month,
  })

  // Aggregate prior year by cliente
  const priorClientMap: Record<string, { kgs: number; mxn: number }> = {}
  for (const row of priorRows) {
    const client = row.cliente || 'Unknown'
    if (!priorClientMap[client]) {
      priorClientMap[client] = { kgs: 0, mxn: 0 }
    }
    priorClientMap[client].kgs += row.kgs || 0
    priorClientMap[client].mxn += row.mxn || 0
  }

  // Build TopClient[] with YoY deltas
  return topClients.map((current) => {
    const prior = priorClientMap[current.client] || { kgs: 0, mxn: 0 }
    const yoy_delta_ton_pct =
      prior.kgs > 0 ? ((current.kgs - prior.kgs) / prior.kgs) * 100 : 0
    const yoy_delta_mxn_pct =
      prior.mxn > 0 ? ((current.mxn - prior.mxn) / prior.mxn) * 100 : 0

    return {
      client_name: current.client,
      current_ton: current.kgs / 1000, // Convert KGS to TON
      current_mxn: current.mxn,
      prior_year_ton: prior.kgs / 1000,
      prior_year_mxn: prior.mxn,
      yoy_delta_ton_pct,
      yoy_delta_mxn_pct,
    }
  })
}

/**
 * Fetches top 10 familias by volume (TON) for YTD period with YoY comparison.
 * @param params - {year, month}
 * @returns TopFamilia[] sorted by current_ton descending
 */
export async function fetchTopFamilias(params: {
  year: number
  month: number
}): Promise<TopFamilia[]> {
  const { year, month } = params
  const supabase = await createClient()

  // Fetch current year sales (all months 1..month) — paginated
  const currentRows = await fetchSalesRowsPaginated(supabase, {
    ano: year,
    mes_min: 1,
    mes_max: month,
  })

  // Fetch familia descriptions from dim_family
  const { data: familiaData } = await supabase
    .from('dim_family')
    .select('familia_codigo, descripcion')
  const familiaNames: Record<string, string> = {}
  for (const f of (familiaData || []) as Array<{ familia_codigo: string; descripcion: string | null }>) {
    familiaNames[f.familia_codigo] = f.descripcion || f.familia_codigo
  }

  // Aggregate by familia
  const familiaMap: Record<string, { name: string; kgs: number; mxn: number }> = {}
  for (const row of currentRows) {
    const familiaCode = row.familia || 'Sin Familia'
    const name = familiaNames[familiaCode] || familiaCode
    if (!familiaMap[familiaCode]) {
      familiaMap[familiaCode] = { name, kgs: 0, mxn: 0 }
    }
    familiaMap[familiaCode].kgs += row.kgs || 0
    familiaMap[familiaCode].mxn += row.mxn || 0
  }

  // Sort by mxn descending, take top 10
  const topFamilias = Object.entries(familiaMap)
    .map(([code, { name, kgs, mxn }]) => ({ code, name, kgs, mxn }))
    .sort((a, b) => b.mxn - a.mxn)
    .slice(0, 10)

  // Fetch prior year sales for same months — paginated
  const priorRows = await fetchSalesRowsPaginated(supabase, {
    ano: year - 1,
    mes_min: 1,
    mes_max: month,
  })

  // Aggregate prior year by familia
  const priorFamiliaMap: Record<string, { kgs: number; mxn: number }> = {}
  for (const row of priorRows) {
    const familiaCode = row.familia || 'Sin Familia'
    if (!priorFamiliaMap[familiaCode]) {
      priorFamiliaMap[familiaCode] = { kgs: 0, mxn: 0 }
    }
    priorFamiliaMap[familiaCode].kgs += row.kgs || 0
    priorFamiliaMap[familiaCode].mxn += row.mxn || 0
  }

  // Build TopFamilia[] with YoY deltas
  return topFamilias.map((current) => {
    const prior = priorFamiliaMap[current.code] || { kgs: 0, mxn: 0 }
    const yoy_delta_ton_pct =
      prior.kgs > 0 ? ((current.kgs - prior.kgs) / prior.kgs) * 100 : 0
    const yoy_delta_mxn_pct =
      prior.mxn > 0 ? ((current.mxn - prior.mxn) / prior.mxn) * 100 : 0

    return {
      familia_name: current.name,
      current_ton: current.kgs / 1000,
      current_mxn: current.mxn,
      prior_year_ton: prior.kgs / 1000,
      prior_year_mxn: prior.mxn,
      yoy_delta_ton_pct,
      yoy_delta_mxn_pct,
    }
  })
}
