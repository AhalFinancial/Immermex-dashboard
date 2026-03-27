import { describe, it, expect } from 'vitest'
import { computeMonthlyCashFlow } from '@/lib/cashflow/calculations'
import type { TrialBalanceRow } from '@/lib/kpi/calculations'

describe('computeMonthlyCashFlow', () => {
  // Mock TB for month 1 (January)
  // Uses proper sub-accounts: 401 (revenue), 701 (financial expense), 108 (inventory)
  const janTB: TrialBalanceRow[] = [
    { cuenta_codigo: '102-001-000', saldo_final: 500000 },   // Cash (bank accounts = 102)
    { cuenta_codigo: '103-001-000', saldo_final: 200000 },   // AR
    { cuenta_codigo: '108-001-000', saldo_final: 300000 },   // Inventory (108 range)
    { cuenta_codigo: '120-001-000', saldo_final: 1000000 },  // Fixed assets
    { cuenta_codigo: '200-001-000', saldo_final: 150000 },   // AP (proveedores nacionales = 200)
    { cuenta_codigo: '210-001-000', saldo_final: 400000 },   // Debt (deudas financieras = 210)
    { cuenta_codigo: '401-001-000', saldo_final: 800000 },   // Revenue (ventas = 401)
    { cuenta_codigo: '500-001-000', saldo_final: 500000 },   // COGS
    { cuenta_codigo: '600-001-000', saldo_final: 100000 },   // OpEx
    { cuenta_codigo: '701-001-000', saldo_final: 20000 },    // Financial expense (701)
    { cuenta_codigo: '800-001-000', saldo_final: 30000 },    // Tax
  ]

  // Mock TB for month 2 (February) — AR increased, AP increased, inventory decreased
  const febTB: TrialBalanceRow[] = [
    { cuenta_codigo: '102-001-000', saldo_final: 520000 },   // Cash +20k
    { cuenta_codigo: '103-001-000', saldo_final: 250000 },   // AR +50k (cash outflow)
    { cuenta_codigo: '108-001-000', saldo_final: 280000 },   // Inv -20k (cash inflow)
    { cuenta_codigo: '120-001-000', saldo_final: 1050000 },  // Fixed +50k (investing outflow)
    { cuenta_codigo: '200-001-000', saldo_final: 180000 },   // AP +30k (cash inflow)
    { cuenta_codigo: '210-001-000', saldo_final: 420000 },   // Debt +20k (financing inflow)
    { cuenta_codigo: '401-001-000', saldo_final: 1700000 },  // Revenue cumulative YTD
    { cuenta_codigo: '500-001-000', saldo_final: 1050000 },  // COGS cumulative
    { cuenta_codigo: '600-001-000', saldo_final: 210000 },   // OpEx cumulative
    { cuenta_codigo: '701-001-000', saldo_final: 45000 },    // Financial expense cumulative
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

    // Monthly P&L (YTD difference):
    // revenue = 1700000 - 800000 = 900000
    // cogs = 1050000 - 500000 = 550000
    // opex = 210000 - 100000 = 110000
    // financial_result (net cost) = (45000-20000) - 0 = 25000
    // tax = 55000 - 30000 = 25000
    // net_income = 900000 - 550000 - 110000 - 25000 - 25000 = 190000
    expect(febCF.netIncome).toBe(190000)

    // WC adjustments (balance sheet deltas)
    // deltaAR = 250000 - 200000 = 50000 (increase = outflow)
    expect(febCF.wcAdjustments.deltaAR).toBe(50000)
    // deltaInventory = 280000 - 300000 = -20000 (decrease = inflow)
    expect(febCF.wcAdjustments.deltaInventory).toBe(-20000)
    // deltaProveedores = 180000 - 150000 = 30000 (increase = inflow)
    expect(febCF.wcAdjustments.deltaProveedores).toBe(30000)

    // Investing = -(fixed asset delta) = -(1050000 - 1000000) = -50000
    expect(febCF.investingCashFlow).toBe(-50000)

    // Financing = debt delta = 420000 - 400000 = 20000
    expect(febCF.financingCashFlow).toBe(20000)

    // Net cash flow = actual bank account delta (ground truth)
    // = 520000 - 500000 = 20000
    expect(febCF.netCashFlow).toBe(20000)

    // Operating + Investing + Financing + ProveedoresLP = Net Cash Flow
    // (implementation uses plug to ensure this identity holds)
    expect(febCF.operatingCashFlow + febCF.investingCashFlow + febCF.financingCashFlow + febCF.proveedoresLP).toBe(febCF.netCashFlow)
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

    // Net income for January (first month, no prior YTD to subtract)
    // = 800000 - 500000 - 100000 - 20000 - 30000 = 150000
    expect(janCF.netIncome).toBe(150000)

    // Net cash flow = bank delta = 0 (no prior month)
    expect(janCF.netCashFlow).toBe(0)

    // Operating absorbs the plug so flows sum to net cash flow
    expect(janCF.operatingCashFlow + janCF.investingCashFlow + janCF.financingCashFlow + janCF.proveedoresLP).toBe(janCF.netCashFlow)
  })

  it('should handle working capital direction correctly', () => {
    // Test that increase in AR (asset) reduces cash flow
    // Test that increase in AP (liability) increases cash flow
    const result = computeMonthlyCashFlow([
      { month: 1, tb: janTB },
      { month: 2, tb: febTB },
    ])

    const febCF = result[1]

    // AR increased by 50k → positive delta (cash tied up)
    expect(febCF.wcAdjustments.deltaAR).toBeGreaterThan(0)

    // AP increased by 30k → positive delta (cash preserved)
    expect(febCF.wcAdjustments.deltaProveedores).toBeGreaterThan(0)

    // Inventory decreased by 20k → negative delta (cash freed up)
    expect(febCF.wcAdjustments.deltaInventory).toBeLessThan(0)
  })
})
