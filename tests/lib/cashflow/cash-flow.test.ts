import { describe, it, expect } from 'vitest'
import { computeMonthlyCashFlow } from '@/lib/cashflow/calculations'
import type { TrialBalanceRow } from '@/lib/kpi/calculations'

describe('computeMonthlyCashFlow', () => {
  // Mock TB for month 1 (January)
  const janTB: TrialBalanceRow[] = [
    { cuenta_codigo: '101-000-000', saldo_final: 500000 },   // Cash
    { cuenta_codigo: '103-001-000', saldo_final: 200000 },   // AR
    { cuenta_codigo: '115-001-000', saldo_final: 300000 },   // Inventory
    { cuenta_codigo: '120-001-000', saldo_final: 1000000 },  // Fixed assets
    { cuenta_codigo: '201-001-000', saldo_final: 150000 },   // AP (accounts payable)
    { cuenta_codigo: '202-001-000', saldo_final: 400000 },   // Debt
    { cuenta_codigo: '400-001-000', saldo_final: -800000 },  // Revenue (credit = negative)
    { cuenta_codigo: '500-001-000', saldo_final: 500000 },   // COGS
    { cuenta_codigo: '600-001-000', saldo_final: 100000 },   // OpEx
    { cuenta_codigo: '700-001-000', saldo_final: 20000 },    // Financial
    { cuenta_codigo: '800-001-000', saldo_final: 30000 },    // Tax
  ]

  // Mock TB for month 2 (February) — AR increased, AP increased, inventory decreased
  const febTB: TrialBalanceRow[] = [
    { cuenta_codigo: '101-000-000', saldo_final: 520000 },
    { cuenta_codigo: '103-001-000', saldo_final: 250000 },   // AR +50k (cash outflow)
    { cuenta_codigo: '115-001-000', saldo_final: 280000 },   // Inv -20k (cash inflow)
    { cuenta_codigo: '120-001-000', saldo_final: 1050000 },  // Fixed +50k (investing outflow)
    { cuenta_codigo: '201-001-000', saldo_final: 180000 },   // AP +30k (cash inflow)
    { cuenta_codigo: '202-001-000', saldo_final: 420000 },   // Debt +20k (financing inflow)
    { cuenta_codigo: '400-001-000', saldo_final: -1700000 }, // Revenue cumulative YTD
    { cuenta_codigo: '500-001-000', saldo_final: 1050000 },  // COGS cumulative
    { cuenta_codigo: '600-001-000', saldo_final: 210000 },   // OpEx cumulative
    { cuenta_codigo: '700-001-000', saldo_final: 45000 },    // Financial cumulative
    { cuenta_codigo: '800-001-000', saldo_final: 55000 },    // Tax cumulative
  ]

  it('should compute correct cash flow for February with working capital adjustments', () => {
    const result = computeMonthlyCashFlow([
      { month: 1, tb: janTB },
      { month: 2, tb: febTB },
    ])

    expect(result).toHaveLength(2)

    const febCF = result[1]
    expect(febCF.month).toBe(2)

    // Monthly revenue = |1700000| - |800000| = 900000
    // Monthly COGS = 1050000 - 500000 = 550000
    // Monthly OpEx = 210000 - 100000 = 110000
    // Monthly financial = 45000 - 20000 = 25000 (added to income)
    // Monthly tax = 55000 - 30000 = 25000
    // Net income = (900000 - 550000) - 110000 + 25000 - 25000 = 240000
    expect(febCF.netIncome).toBe(240000)

    // WC adjustments
    // deltaAR = 250000 - 200000 = 50000 (increase = outflow)
    expect(febCF.wcAdjustments.deltaAR).toBe(50000)
    // deltaInv = 280000 - 300000 = -20000 (decrease = inflow)
    expect(febCF.wcAdjustments.deltaInventory).toBe(-20000)
    // deltaProveedores = 180000 - 150000 = 30000 (increase = inflow)
    expect(febCF.wcAdjustments.deltaProveedores).toBe(30000)

    // Operating = netIncome - deltaAR - deltaInv + deltaProveedores
    // = 240000 - 50000 - (-20000) + 30000 = 240000
    expect(febCF.operatingCashFlow).toBe(240000)

    // Investing = -(fixed asset delta) = -(1050000 - 1000000) = -50000
    expect(febCF.investingCashFlow).toBe(-50000)

    // Financing = debt delta = 420000 - 400000 = 20000
    expect(febCF.financingCashFlow).toBe(20000)

    // Net = 240000 + (-50000) + 20000 = 210000
    expect(febCF.netCashFlow).toBe(210000)
  })

  it('should return zero WC adjustments for January (no prior month)', () => {
    const result = computeMonthlyCashFlow([
      { month: 1, tb: janTB },
    ])

    const janCF = result[0]
    expect(janCF.month).toBe(1)
    expect(janCF.wcAdjustments.deltaAR).toBe(0)
    expect(janCF.wcAdjustments.deltaInventory).toBe(0)
    expect(janCF.wcAdjustments.deltaProveedores).toBe(0)

    // Operating = net income for January (no WC adjustments)
    // Net income = (800000 - 500000) - 100000 + 20000 - 30000 = 190000
    expect(janCF.netIncome).toBe(190000)
    expect(janCF.operatingCashFlow).toBe(190000)
  })

  it('should handle working capital direction correctly', () => {
    // Test that increase in AR (asset) reduces cash flow
    // Test that increase in AP (liability) increases cash flow
    const result = computeMonthlyCashFlow([
      { month: 1, tb: janTB },
      { month: 2, tb: febTB },
    ])

    const febCF = result[1]

    // AR increased by 50k → should reduce operating cash flow
    expect(febCF.wcAdjustments.deltaAR).toBeGreaterThan(0)

    // AP increased by 30k → should increase operating cash flow
    expect(febCF.wcAdjustments.deltaProveedores).toBeGreaterThan(0)

    // Inventory decreased by 20k → should increase operating cash flow (negative delta)
    expect(febCF.wcAdjustments.deltaInventory).toBeLessThan(0)
  })
})
