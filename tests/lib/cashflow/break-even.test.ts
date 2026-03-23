import { describe, it, expect } from 'vitest'
import { computeBreakEven, transformToWaterfall } from '@/lib/cashflow/calculations'
import type { CashFlowData } from '@/lib/cashflow/types'

describe('computeBreakEven', () => {
  it('should compute correct break-even in MXN and TON', () => {
    // Given:
    // Revenue = 1000000
    // COGS (variable) = 600000
    // OpEx (fixed) = 200000
    // Sales volume = 500 TON
    const result = computeBreakEven(
      { revenue: 1000000, cogs: 600000, opex: 200000 },
      500
    )

    // Contribution margin = 1000000 - 600000 = 400000
    expect(result.contributionMarginRatio).toBe(0.4)

    // Break-even MXN = Fixed Costs / Contribution Margin Ratio
    // = 200000 / 0.4 = 500000
    expect(result.breakEvenMXN).toBe(500000)

    // Price per TON = 1000000 / 500 = 2000
    // Variable cost per TON = 600000 / 500 = 1200
    // Contribution per TON = 2000 - 1200 = 800
    // Break-even TON = 200000 / 800 = 250
    expect(result.breakEvenTON).toBe(250)

    expect(result.actualRevenue).toBe(1000000)
    expect(result.actualVolumeTON).toBe(500)
    expect(result.fixedCosts).toBe(200000)
    expect(result.variableCosts).toBe(600000)

    // Revenue (1000000) > Break-even (500000)
    expect(result.isAboveBreakEven).toBe(true)
  })

  it('should return 0 for break-even when contribution margin is zero (not Infinity)', () => {
    // Zero contribution margin = revenue equals variable costs
    const result = computeBreakEven(
      { revenue: 600000, cogs: 600000, opex: 200000 },
      500
    )

    expect(result.contributionMarginRatio).toBe(0)
    expect(result.breakEvenMXN).toBe(0)
    expect(result.breakEvenTON).toBe(0)
    // When break-even is 0 and revenue is 600000, it's above break-even
    expect(result.isAboveBreakEven).toBe(true)
  })

  it('should correctly identify when above break-even', () => {
    const belowBEP = computeBreakEven(
      { revenue: 400000, cogs: 240000, opex: 200000 },
      200
    )
    expect(belowBEP.isAboveBreakEven).toBe(false)

    const aboveBEP = computeBreakEven(
      { revenue: 1000000, cogs: 600000, opex: 200000 },
      500
    )
    expect(aboveBEP.isAboveBreakEven).toBe(true)

    const atBEP = computeBreakEven(
      { revenue: 500000, cogs: 300000, opex: 200000 },
      250
    )
    expect(atBEP.isAboveBreakEven).toBe(true) // >= comparison
  })
})

describe('transformToWaterfall', () => {
  it('should produce correct waterfall sequence with cumulative ranges', () => {
    const cashFlow: CashFlowData = {
      month: 2,
      netIncome: 240000,
      wcAdjustments: {
        deltaAR: 50000,        // Outflow (subtracted)
        deltaInventory: -20000, // Inflow (added back)

        deltaProveedores: 30000,
        deltaAcreedores: 0,
        deltaFiscalNeto: 0,
        deltaOtherWC: 0,
      },
      operatingCashFlow: 240000,
      investingCashFlow: -50000,
      financingCashFlow: 20000,
      proveedoresLP: 0,
      netCashFlow: 210000,
    }

    const result = transformToWaterfall(cashFlow)

    expect(result).toHaveLength(7) // Net Income, AR, Inv, AP, Investing, Financing, Net Total

    // Bar 1: Net Income (start from 0)
    expect(result[0].label).toBe('Utilidad Neta')
    expect(result[0].value).toBe(240000)
    expect(result[0].start).toBe(0)
    expect(result[0].end).toBe(240000)
    expect(result[0].type).toBe('positive')
    expect(result[0].range).toEqual([0, 240000])

    // Bar 2: AR adjustment (negative impact)
    expect(result[1].label).toBe('Cuentas por Cobrar')
    expect(result[1].value).toBe(-50000)
    expect(result[1].start).toBe(240000)
    expect(result[1].end).toBe(190000)
    expect(result[1].type).toBe('negative')
    expect(result[1].range).toEqual([190000, 240000])

    // Bar 3: Inventory adjustment (positive impact, negative delta means inflow)
    expect(result[2].label).toBe('Inventario')
    expect(result[2].value).toBe(20000)
    expect(result[2].start).toBe(190000)
    expect(result[2].end).toBe(210000)
    expect(result[2].type).toBe('positive')
    expect(result[2].range).toEqual([190000, 210000])

    // Bar 4: AP adjustment (positive impact)
    expect(result[3].label).toBe('Cuentas por Pagar')
    expect(result[3].value).toBe(30000)
    expect(result[3].start).toBe(210000)
    expect(result[3].end).toBe(240000)
    expect(result[3].type).toBe('positive')
    expect(result[3].range).toEqual([210000, 240000])

    // Bar 5: Investing (negative)
    expect(result[4].label).toBe('Inversion')
    expect(result[4].value).toBe(-50000)
    expect(result[4].start).toBe(240000)
    expect(result[4].end).toBe(190000)
    expect(result[4].type).toBe('negative')
    expect(result[4].range).toEqual([190000, 240000])

    // Bar 6: Financing (positive)
    expect(result[5].label).toBe('Financiamiento')
    expect(result[5].value).toBe(20000)
    expect(result[5].start).toBe(190000)
    expect(result[5].end).toBe(210000)
    expect(result[5].type).toBe('positive')
    expect(result[5].range).toEqual([190000, 210000])

    // Bar 7: Net Cash Flow (total, starts from 0)
    expect(result[6].label).toBe('Flujo Neto de Efectivo')
    expect(result[6].value).toBe(210000)
    expect(result[6].start).toBe(0)
    expect(result[6].end).toBe(210000)
    expect(result[6].type).toBe('total')
    expect(result[6].range).toEqual([0, 210000])
  })

  it('should handle negative net cash flow correctly', () => {
    const cashFlow: CashFlowData = {
      month: 3,
      netIncome: 50000,
      wcAdjustments: {
        deltaAR: 100000,  // Large outflow
        deltaInventory: 0,

        deltaProveedores: 0,
        deltaAcreedores: 0,
        deltaFiscalNeto: 0,
        deltaOtherWC: 0,
      },
      operatingCashFlow: -50000,
      investingCashFlow: -30000,
      financingCashFlow: 10000,
      proveedoresLP: 0,
      netCashFlow: -70000,
    }

    const result = transformToWaterfall(cashFlow)

    const finalBar = result[result.length - 1]
    expect(finalBar.type).toBe('total')
    expect(finalBar.value).toBe(-70000)
    expect(finalBar.start).toBe(0)
    expect(finalBar.end).toBe(-70000)
    expect(finalBar.range).toEqual([-70000, 0])
  })
})
