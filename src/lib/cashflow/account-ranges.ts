/**
 * Account range constants for cash flow derivation.
 *
 * Account codes use 3-segment format: AAA-BBB-CCC
 * sumAccountRange uses first segment (AAA) for filtering.
 *
 * Ranges derived from chart of accounts structure documented in STATE.md:
 * - Current assets: 102-131
 * - Current liabilities: 200
 * - Total liabilities: 200-299
 * - Revenue: 400-499
 * - COGS: 500-599
 * - OpEx: 600-699
 * - Financial result: 700-799
 * - Tax: 800-899
 */
export const ACCOUNT_RANGES = {
  // Balance sheet items for working capital
  cash: { start: '102', end: '102' },             // Bancos (bank accounts)
  accounts_receivable: { start: '103', end: '106' }, // Trade receivables
  clientes: { start: '103', end: '106' },          // Clientes / CxC (103-106, for cash cycle)
  inventory: { start: '108', end: '108' },         // Inventario (108-xxx-xxx)
  other_current_assets: { start: '107', end: '111' }, // Pagos anticipados, IVA, impuestos (excl 108)
  deposits: { start: '140', end: '140' },           // Depositos en garantia
  accounts_payable: { start: '200', end: '200' },  // Proveedores nacionales (trade payables)
  proveedores_extranjeros: { start: '204', end: '204' }, // Proveedores extranjeros (excl LP 204-001, 204-009)
  other_operating_liabilities: { start: '201', end: '206' }, // Acreedores, impuestos, prov ext, PTU, anticipos
  proveedores_transito: { start: '207', end: '207' },       // Proveedores en Transito (nets to zero with 108-007)
  almacen_fiscal: { start: '208', end: '208' },             // Almacen Fiscal (nets to zero with 108-006)
  fixed_assets: { start: '120', end: '131' },      // Maquinaria, equipo, depreciacion
  debt: { start: '210', end: '210' },              // Deudas Financieras (actual loans)

  // Aggregates for liquidity ratios (per STATE.md)
  current_assets: { start: '102', end: '131' },    // All current assets
  current_liabilities: { start: '200', end: '208' }, // All current liabilities (proveedores, acreedores, impuestos, IVA, prov ext, PTU, anticipos, transito, almacen fiscal)
  total_assets: { start: '100', end: '199' },      // All assets
  total_liabilities: { start: '200', end: '299' }, // All liabilities

  // P&L items for break-even (per D-09)
  revenue: { start: '400', end: '499' },
  cogs: { start: '500', end: '599' },     // Variable costs per D-09
  opex: { start: '600', end: '699' },      // Fixed costs per D-09
  financial: { start: '700', end: '799' },
  tax: { start: '800', end: '899' },
} as const
