/**
 * Account range constants for capital structure and balance sheet.
 *
 * Extends ACCOUNT_RANGES from cashflow with capital-specific ranges.
 *
 * Per D-05: Corto plazo = 200-209, Largo plazo = 210-299
 * This is a convention based on account code structure, not schema classification.
 */

// Re-export existing ACCOUNT_RANGES for consistency
export { ACCOUNT_RANGES } from '@/lib/cashflow/account-ranges'

// Capital-specific account ranges
export const CAPITAL_RANGES = {
  activo_circulante: { start: '102', end: '119' },
  activo_fijo: { start: '120', end: '199' },
  pasivo_corto_plazo: { start: '200', end: '209' }, // Per D-05: proveedores, acreedores
  pasivo_largo_plazo: { start: '210', end: '299' }, // Per D-05: deuda bancaria, otros pasivos
  total_pasivo: { start: '200', end: '299' },
  capital: { start: '300', end: '399' },
  total_activo: { start: '100', end: '199' },
  revenue: { start: '400', end: '499' },
  cogs: { start: '500', end: '599' },
  opex: { start: '600', end: '699' },
  financial: { start: '700', end: '799' },
  current_assets: { start: '102', end: '131' },   // For working capital calculation
  current_liabilities: { start: '200', end: '200' }, // For working capital calculation
} as const
