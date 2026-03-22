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
  cash: { start: '101', end: '101' },             // Cash and bank accounts
  accounts_receivable: { start: '103', end: '106' }, // Trade receivables
  clientes: { start: '105', end: '105' },          // Clientes (for cash cycle CxC)
  inventory: { start: '115', end: '119' },         // Inventory accounts
  accounts_payable: { start: '201', end: '201' },  // Trade payables (for cash cycle CxP)
  fixed_assets: { start: '120', end: '131' },      // Property, plant, equipment
  debt: { start: '202', end: '299' },              // Loans and financing

  // Aggregates for liquidity ratios (per STATE.md)
  current_assets: { start: '102', end: '131' },    // All current assets
  current_liabilities: { start: '200', end: '200' }, // All current liabilities
  total_assets: { start: '100', end: '199' },      // All assets
  total_liabilities: { start: '200', end: '299' }, // All liabilities

  // P&L items for break-even (per D-09)
  revenue: { start: '400', end: '499' },
  cogs: { start: '500', end: '599' },     // Variable costs per D-09
  opex: { start: '600', end: '699' },      // Fixed costs per D-09
  financial: { start: '700', end: '799' },
  tax: { start: '800', end: '899' },
} as const
