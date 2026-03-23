// Capital Structure & Balance Sheet Data Fetching
// Server-side data fetching with pagination for balance sheet and solvency analysis

import { createClient } from '@/lib/supabase/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { TrialBalanceRow } from '@/lib/kpi/calculations'
import type { CapitalPageData, BalanceSheetData, SolvencySeriesPoint, LiabilityAccount } from './types'
import { computeBalanceSheet, computeSolvencyMetrics, computeMonthlyPL } from './calculations'
import { getSpanishMonthAbbr } from '@/lib/charts/formatters'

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
 * Fetches period_ids for all 12 months in a given year.
 */
async function fetchPeriodIdsForYear(
  supabase: SupabaseClient,
  year: number
): Promise<Array<{ month: number; period_id: number }>> {
  const { data, error } = await supabase
    .from('dim_period')
    .select('period_id, month')
    .eq('year', year)
    .gte('month', 1)
    .lte('month', 12)
    .order('month', { ascending: true })

  if (error) throw error
  return (data || []) as Array<{ month: number; period_id: number }>
}

/**
 * Fetches all data needed for /capital page
 */
export async function fetchCapitalPageData(params: {
  year: number
  month: number
}): Promise<CapitalPageData> {
  const { year, month } = params
  const supabase = await createClient()

  // Fetch period_ids for current year and prior year (all 12 months)
  const [currentPeriods, priorPeriods] = await Promise.all([
    fetchPeriodIdsForYear(supabase, year),
    fetchPeriodIdsForYear(supabase, year - 1),
  ])

  // Find current period, prior month period, and prior year same period
  const currentPeriod = currentPeriods.find((p) => p.month === month)
  const priorMonthPeriod = month > 1
    ? currentPeriods.find((p) => p.month === month - 1)
    : priorPeriods.find((p) => p.month === 12)
  const priorYearPeriod = priorPeriods.find((p) => p.month === month)

  if (!currentPeriod) {
    throw new Error(`Period not found for ${year}-${month}`)
  }

  // Fetch trial balances in parallel
  const [currentTB, priorMonthTB, priorYearTB] = await Promise.all([
    fetchTrialBalancePaginated(supabase, currentPeriod.period_id),
    priorMonthPeriod
      ? fetchTrialBalancePaginated(supabase, priorMonthPeriod.period_id)
      : Promise.resolve(null),
    priorYearPeriod
      ? fetchTrialBalancePaginated(supabase, priorYearPeriod.period_id)
      : Promise.resolve(null),
  ])

  // Compute balance sheet
  const balanceSheet = computeBalanceSheet(currentTB, priorMonthTB, priorYearTB)

  // Compute P&L data (for EBIT and interest expense)
  const plData = computeMonthlyPL(currentTB, priorMonthTB)

  // Compute solvency metrics
  const solvencyMetrics = computeSolvencyMetrics(currentTB, plData)

  // Fetch 12-month rolling solvency series
  const solvencySeries: SolvencySeriesPoint[] = []
  for (let i = 11; i >= 0; i--) {
    const targetDate = new Date(year, month - 1 - i, 1)
    const targetYear = targetDate.getFullYear()
    const targetMonth = targetDate.getMonth() + 1

    // Find period for target month
    const targetPeriods = targetYear === year ? currentPeriods : priorPeriods
    const targetPeriod = targetPeriods.find((p) => p.month === targetMonth)
    if (!targetPeriod) continue

    // Fetch TB for target month and prior month (for P&L delta)
    const targetTB = await fetchTrialBalancePaginated(supabase, targetPeriod.period_id)

    // Find prior month period for P&L delta
    const targetPriorMonthPeriod = targetMonth > 1
      ? targetPeriods.find((p) => p.month === targetMonth - 1)
      : (targetYear > year - 1 ? priorPeriods.find((p) => p.month === 12) : null)

    const targetPriorMonthTB = targetPriorMonthPeriod
      ? await fetchTrialBalancePaginated(supabase, targetPriorMonthPeriod.period_id)
      : null

    // Compute P&L and solvency for this month
    const monthPlData = computeMonthlyPL(targetTB, targetPriorMonthTB)
    const monthSolvency = computeSolvencyMetrics(targetTB, monthPlData)

    solvencySeries.push({
      month: targetMonth,
      year: targetYear,
      label: `${getSpanishMonthAbbr(targetMonth)} ${targetYear}`,
      ...monthSolvency,
    })
  }

  // Fetch all balance sheet accounts (Activo, Pasivo, Capital) with current + prior year balances
  const liabilityAccounts: LiabilityAccount[] = []

  // Get unique account codes from current TB (all balance sheet accounts 100-399, exclude zero-balance)
  const accountCodes = new Set(
    currentTB
      .filter((row) => {
        const firstDigit = row.cuenta_codigo.charAt(0)
        return ['1', '2', '3'].includes(firstDigit) && row.saldo_final !== 0
      })
      .map((row) => row.cuenta_codigo)
  )

  // Fetch account names from dim_account
  const { data: accountData, error: accountError } = await supabase
    .from('dim_account')
    .select('cuenta_codigo, nombre, level')
    .in('cuenta_codigo', Array.from(accountCodes))

  if (accountError) throw accountError

  const accountDetails = new Map(
    (accountData || []).map((row: any) => [
      row.cuenta_codigo as string,
      { nombre: row.nombre as string, level: row.level as number }
    ])
  )

  // Build liabilities detail array (keep this for backward compatibility with existing component)
  const liabilityCodes = Array.from(accountCodes).filter(code => code.startsWith('2')).sort()
  for (const code of liabilityCodes) {
    const currentBalance = currentTB.find((row) => row.cuenta_codigo === code)?.saldo_final || 0
    const priorYearBalance = priorYearTB?.find((row) => row.cuenta_codigo === code)?.saldo_final || null

    liabilityAccounts.push({
      cuentaCodigo: code,
      cuentaNombre: accountDetails.get(code)?.nombre || 'Unknown',
      currentBalance,
      priorYearBalance,
    })
  }

  // Build all accounts detail (for detailed balance sheet view)
  const allAccounts = Array.from(accountCodes).sort().map(code => {
    const currentBalance = currentTB.find((row) => row.cuenta_codigo === code)?.saldo_final || 0
    const priorMonthBalance = priorMonthTB?.find((row) => row.cuenta_codigo === code)?.saldo_final ?? null
    const priorYearBalance = priorYearTB?.find((row) => row.cuenta_codigo === code)?.saldo_final || null
    const detail = accountDetails.get(code)

    return {
      cuentaCodigo: code,
      cuentaNombre: detail?.nombre || 'Unknown',
      level: detail?.level || 4,
      currentBalance,
      priorMonthBalance,
      priorYearBalance,
    }
  })

  return {
    balanceSheet,
    solvencyMetrics,
    solvencySeries,
    liabilityAccounts,
    allAccounts,
    plData,
  }
}
