import { describe, it, expect } from 'vitest'
import { computeBalanceSheet, computeSolvencyMetrics, computeMonthlyPL, getSolvencyTrafficLight } from '@/lib/capital/calculations'
import { mockCurrentTB, mockPriorYearTB, mockPriorMonthTB } from './fixtures'

describe('computeBalanceSheet', () => {
  it('should return correct line items from mockCurrentTB', () => {
    const result = computeBalanceSheet(mockCurrentTB, null, mockPriorYearTB)

    // Expected values per fixtures comments:
    // activoCirculante = 500000 + 300000 + 200000 = 1000000
    expect(result.current.activoCirculante).toBe(1000000)

    // activoFijo = 800000 + 200000 = 1000000
    expect(result.current.activoFijo).toBe(1000000)

    // pasivoCortoplazo = 200000 + 100000 + 50000 = 350000
    expect(result.current.pasivoCortoplazo).toBe(350000)

    // pasivoLargoplazo = 300000 + 150000 = 450000
    expect(result.current.pasivoLargoplazo).toBe(450000)

    // capitalSocial = 500000 + 500000 = 1000000
    expect(result.current.capitalSocial).toBe(1000000)
    // perdidasAcumuladas = -150000
    expect(result.current.perdidasAcumuladas).toBe(-150000)
    // resultadoEjercicio = 2000000 - 1200000 - 400000 - 50000 = 350000
    expect(result.current.resultadoEjercicio).toBe(350000)
    // capital = 1000000 + (-150000) + 350000 = 1200000
    expect(result.current.capital).toBe(1200000)
  })

  it('should return priorYear as null when priorYearTB is null', () => {
    const result = computeBalanceSheet(mockCurrentTB, null, null)

    expect(result.priorYear).toBeNull()
  })

  it('should balance: totalPasivoCapital equals totalActivo', () => {
    const result = computeBalanceSheet(mockCurrentTB, null, mockPriorYearTB)

    // totalActivo = 2000000
    expect(result.current.totalActivo).toBe(2000000)

    // totalPasivoCapital = 800000 + 1200000 = 2000000
    expect(result.current.totalPasivoCapital).toBe(2000000)

    // Accounting equation must balance
    expect(result.current.totalPasivoCapital).toBe(result.current.totalActivo)
  })
})

describe('computeMonthlyPL', () => {
  it('should return ebit = 100000 for delta between mockCurrentTB and mockPriorMonthTB', () => {
    const result = computeMonthlyPL(mockCurrentTB, mockPriorMonthTB)

    // Expected per fixtures comments:
    // periodRevenue = 500000, periodCogs = 300000, periodOpex = 100000
    // ebit = 500000 - 300000 - 100000 = 100000
    expect(result.ebit).toBe(100000)
  })

  it('should return interestExpense = 20000 when financial result > 0', () => {
    const result = computeMonthlyPL(mockCurrentTB, mockPriorMonthTB)

    // periodFinancial = 50000 - 30000 = 20000
    // When financial > 0, it's an expense
    expect(result.interestExpense).toBe(20000)
  })

  it('should use YTD values directly when priorMonthTB is null (January case)', () => {
    const result = computeMonthlyPL(mockCurrentTB, null)

    // January: YTD = single month
    // ebit = |revenue| - cogs - opex = 2000000 - 1200000 - 400000 = 400000
    expect(result.ebit).toBe(400000)

    // interestExpense = financial YTD = 50000
    expect(result.interestExpense).toBe(50000)
  })
})

describe('computeSolvencyMetrics', () => {
  // Need PLData for these tests - use computed value
  const plData = {
    ebit: 100000,
    ebitda: 100000,
    interestExpense: 20000,
  }

  it('should compute razonEndeudamiento = totalLiab/totalAssets = 0.4', () => {
    const result = computeSolvencyMetrics(mockCurrentTB, plData)

    // totalLiab = 300000 + 500000 = 800000
    // totalAssets = 2000000
    // ratio = 800000 / 2000000 = 0.4
    expect(result.razonEndeudamiento).toBe(0.4)
  })

  it('should compute apalancamiento = totalLiab/capital = 0.6667', () => {
    const result = computeSolvencyMetrics(mockCurrentTB, plData)

    // totalLiab = 800000, capital = 1200000
    // apalancamiento = 800000 / 1200000 = 0.6667
    expect(result.apalancamiento).toBeCloseTo(0.6667, 4)
  })

  it('should compute coberturaIntereses = ebit/interestExpense = 5.0', () => {
    const result = computeSolvencyMetrics(mockCurrentTB, plData)

    // ebit = 100000, interestExpense = 20000
    // coverage = 100000 / 20000 = 5.0
    expect(result.coberturaIntereses).toBe(5.0)
  })

  it('should return coberturaIntereses = 999 when interestExpense = 0 and ebit > 0', () => {
    const plDataNoInterest = { ebit: 100000, ebitda: 100000, interestExpense: 0 }
    const result = computeSolvencyMetrics(mockCurrentTB, plDataNoInterest)

    // No interest expense = infinite coverage, cap at 999
    expect(result.coberturaIntereses).toBe(999)
  })

  it('should compute capitalTrabajoNeto = currentAssets - currentLiabilities', () => {
    const result = computeSolvencyMetrics(mockCurrentTB, plData)

    // currentAssets (102-131) = 500000 + 300000 + 200000 = 1000000
    // currentLiabilities (200-209) = 200000 + 100000 + 50000 = 350000
    // capitalTrabajoNeto = 1000000 - 350000 = 650000
    expect(result.capitalTrabajoNeto).toBe(650000)
  })
})

describe('getSolvencyTrafficLight', () => {
  it('should return green for razonEndeudamiento = 0.3', () => {
    const result = getSolvencyTrafficLight('razonEndeudamiento', 0.3)
    expect(result).toBe('green')
  })

  it('should return yellow for razonEndeudamiento = 0.6', () => {
    const result = getSolvencyTrafficLight('razonEndeudamiento', 0.6)
    expect(result).toBe('yellow')
  })

  it('should return red for razonEndeudamiento = 0.9', () => {
    const result = getSolvencyTrafficLight('razonEndeudamiento', 0.9)
    expect(result).toBe('red')
  })

  it('should return green for coberturaIntereses = 3.0, red for 1.0', () => {
    const greenResult = getSolvencyTrafficLight('coberturaIntereses', 3.0)
    expect(greenResult).toBe('green')

    const redResult = getSolvencyTrafficLight('coberturaIntereses', 1.0)
    expect(redResult).toBe('red')
  })
})
