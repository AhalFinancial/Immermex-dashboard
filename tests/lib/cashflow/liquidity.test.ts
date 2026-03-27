import { describe, it, expect } from 'vitest'
import { computeLiquidityMetrics } from '@/lib/cashflow/calculations'
import type { TrialBalanceRow } from '@/lib/kpi/calculations'

describe('computeLiquidityMetrics', () => {
  it('should compute correct liquidity ratios', () => {
    // Given:
    // Current Assets (102-131): 500000
    // Current Liabilities (200-208): 200000
    // Inventory (108): 100000
    // Total Assets (100-199): 1500000
    const tb: TrialBalanceRow[] = [
      { cuenta_codigo: '101-000-000', saldo_final: 50000 },   // Cash (not in current assets 102-131)
      { cuenta_codigo: '102-000-000', saldo_final: 200000 },  // Current asset
      { cuenta_codigo: '108-001-000', saldo_final: 100000 },  // Inventory (108 range)
      { cuenta_codigo: '120-000-000', saldo_final: 200000 },  // Current asset (fixed)
      { cuenta_codigo: '140-000-000', saldo_final: 950000 },  // Non-current assets
      { cuenta_codigo: '200-001-000', saldo_final: 200000 },  // Current liabilities
    ]

    const result = computeLiquidityMetrics(tb)

    // Current Assets = 102-131 = 200000 + 100000 + 200000 = 500000
    // Current Liabilities = 200000
    // razonCirculante = 500000 / 200000 = 2.5
    expect(result.razonCirculante).toBe(2.5)

    // pruebaAcida = (Current Assets - Inventory) / Current Liabilities
    // = (500000 - 100000) / 200000 = 2.0
    expect(result.pruebaAcida).toBe(2.0)

    // capitalDeTrabajo = Current Assets - Current Liabilities
    // = 500000 - 200000 = 300000
    expect(result.capitalDeTrabajo).toBe(300000)

    // Total Assets = 100-199 = 50000 + 500000 + 950000 = 1500000
    // capitalDeTrabajoRatio = 300000 / 1500000 = 0.2
    expect(result.capitalDeTrabajoRatio).toBe(0.2)
  })

  it('should return 0 for ratios when current liabilities are zero (not Infinity)', () => {
    const tb: TrialBalanceRow[] = [
      { cuenta_codigo: '102-000-000', saldo_final: 500000 },
      { cuenta_codigo: '131-000-000', saldo_final: 500000 },
    ]

    const result = computeLiquidityMetrics(tb)

    // Division by zero should return 0, not Infinity
    expect(result.razonCirculante).toBe(0)
    expect(result.pruebaAcida).toBe(0)

    // Working capital is still valid (assets - 0 liabilities)
    expect(result.capitalDeTrabajo).toBe(1000000)
  })

  it('should exclude inventory from prueba acida (quick ratio)', () => {
    const tb: TrialBalanceRow[] = [
      { cuenta_codigo: '102-000-000', saldo_final: 300000 },  // Non-inventory current asset
      { cuenta_codigo: '108-001-000', saldo_final: 400000 },  // Inventory (108 range, should be excluded from quick ratio)
      { cuenta_codigo: '120-000-000', saldo_final: 300000 },  // Fixed asset
      { cuenta_codigo: '200-001-000', saldo_final: 350000 },  // Current liabilities
    ]

    const result = computeLiquidityMetrics(tb)

    // Current Assets = 300000 + 400000 + 300000 = 1000000
    // razonCirculante = 1000000 / 350000 = 2.857...
    expect(result.razonCirculante).toBeCloseTo(2.857, 2)

    // pruebaAcida excludes inventory (108 range)
    // = (1000000 - 400000) / 350000 = 600000 / 350000 = 1.714...
    expect(result.pruebaAcida).toBeCloseTo(1.714, 2)
  })
})
