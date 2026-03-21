import type { TrialBalanceRow } from '@/lib/kpi/calculations'

// Mock current period trial balance with accounts spanning all balance sheet ranges
export const mockCurrentTB: TrialBalanceRow[] = [
  // Activo Circulante (102-119)
  { cuenta_codigo: '102-001-000', saldo_final: 500000 },   // Cash
  { cuenta_codigo: '103-001-000', saldo_final: 300000 },   // Accounts receivable
  { cuenta_codigo: '115-001-000', saldo_final: 200000 },   // Inventory
  // Activo Fijo (120-199)
  { cuenta_codigo: '120-001-000', saldo_final: 800000 },   // Fixed assets
  { cuenta_codigo: '150-001-000', saldo_final: 200000 },   // Other fixed
  // Pasivo Corto Plazo (200-209) per D-05
  { cuenta_codigo: '200-001-000', saldo_final: 150000 },   // Proveedores
  { cuenta_codigo: '201-001-000', saldo_final: 100000 },   // Acreedores
  { cuenta_codigo: '209-001-000', saldo_final: 50000 },    // Boundary: last CP account
  // Pasivo Largo Plazo (210-299) per D-05
  { cuenta_codigo: '210-001-000', saldo_final: 300000 },   // Boundary: first LP account
  { cuenta_codigo: '250-001-000', saldo_final: 200000 },   // Other LP
  // Capital (300-399)
  { cuenta_codigo: '300-001-000', saldo_final: 700000 },   // Capital social
  { cuenta_codigo: '350-001-000', saldo_final: 500000 },   // Retained earnings
  // Revenue (400-499) — credit balances (negative in TB)
  { cuenta_codigo: '400-001-000', saldo_final: -2000000 }, // Revenue YTD
  // COGS (500-599)
  { cuenta_codigo: '500-001-000', saldo_final: 1200000 },  // COGS YTD
  // OpEx (600-699)
  { cuenta_codigo: '600-001-000', saldo_final: 400000 },   // OpEx YTD
  // Financial (700-799)
  { cuenta_codigo: '700-001-000', saldo_final: 50000 },    // Financial expense YTD
]

// Expected balance sheet values from mockCurrentTB:
// activoCirculante = 500000 + 300000 + 200000 = 1000000
// activoFijo = 800000 + 200000 = 1000000
// totalActivo = 2000000
// pasivoCortoplazo = 150000 + 100000 + 50000 = 300000
// pasivoLargoplazo = 300000 + 200000 = 500000
// totalPasivo = 800000
// capital = 700000 + 500000 = 1200000
// totalPasivoCapital = 800000 + 1200000 = 2000000

// Mock prior year trial balance (smaller values for YoY comparison)
export const mockPriorYearTB: TrialBalanceRow[] = [
  { cuenta_codigo: '102-001-000', saldo_final: 400000 },
  { cuenta_codigo: '103-001-000', saldo_final: 250000 },
  { cuenta_codigo: '115-001-000', saldo_final: 150000 },
  { cuenta_codigo: '120-001-000', saldo_final: 700000 },
  { cuenta_codigo: '150-001-000', saldo_final: 150000 },
  { cuenta_codigo: '200-001-000', saldo_final: 120000 },
  { cuenta_codigo: '201-001-000', saldo_final: 80000 },
  { cuenta_codigo: '209-001-000', saldo_final: 40000 },
  { cuenta_codigo: '210-001-000', saldo_final: 250000 },
  { cuenta_codigo: '250-001-000', saldo_final: 150000 },
  { cuenta_codigo: '300-001-000', saldo_final: 600000 },
  { cuenta_codigo: '350-001-000', saldo_final: 410000 },
]

// Mock prior month trial balance (for P&L delta computation)
export const mockPriorMonthTB: TrialBalanceRow[] = [
  { cuenta_codigo: '400-001-000', saldo_final: -1500000 }, // Revenue prior month YTD
  { cuenta_codigo: '500-001-000', saldo_final: 900000 },   // COGS prior month YTD
  { cuenta_codigo: '600-001-000', saldo_final: 300000 },   // OpEx prior month YTD
  { cuenta_codigo: '700-001-000', saldo_final: 30000 },    // Financial prior month YTD
]

// Expected P&L delta (current - prior):
// periodRevenue = |(-2000000)| - |(-1500000)| = 500000
// periodCogs = 1200000 - 900000 = 300000
// periodOpex = 400000 - 300000 = 100000
// periodFinancial = 50000 - 30000 = 20000
// ebit = 500000 - 300000 - 100000 = 100000
// ebitda = 100000 (same as ebit, D&A not tracked)
// interestExpense = 20000 (financial > 0 means expense)
