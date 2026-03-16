// Dimension entity extraction from Excel upload data
// Extracts and deduplicates accounts, customers, products, and families

import type {
  BalanzaRow,
  VentasRow,
  InvPlantaRow,
  InvFiscalRow
} from '../types/excel'
import type { AccountClassification } from '../types/mapping'
import { classifyAccounts } from '../mapping/account-classifier'
import { deriveFamilyFromProductCode } from '../mapping/family-deriver'

/**
 * Product info extracted from Ventas and Inventory sheets
 */
export interface ProductInfo {
  codigo: string
  nombre?: string
  micrage?: string
  medida?: string
}

/**
 * Result of extracting all dimension entities from Excel upload
 */
export interface DimensionExtractionResult {
  accounts: AccountClassification[]
  customers: string[]
  products: ProductInfo[]
  families: string[]
  blockedAccounts: AccountClassification[]
}

/**
 * Extract dimension entities from parsed Excel data
 *
 * Extracts:
 * - Accounts from Balanza with pattern-based classification
 * - Customers from Ventas
 * - Products from Ventas and Inventory sheets (Ventas data takes priority)
 * - Families derived from product codes using Excel formula logic
 *
 * Blocked accounts definition (per user locked decision):
 * - ONLY accounts with non-digit first character (zero pattern match)
 * - Accounts starting with digits 8/9/0 are NOT blocked - they proceed with LOW confidence warning
 */
export function extractDimensions(data: {
  balanzaRows: BalanzaRow[]
  ventasRows: VentasRow[]
  invPlantaRows: InvPlantaRow[]
  invFiscalRows: InvFiscalRow[]
}): DimensionExtractionResult {
  // ============================================
  // Extract and classify accounts from Balanza
  // ============================================

  // Deduplicate accounts (by cuenta_codigo)
  const accountMap = new Map<string, { cuentaCodigo: string; nombre: string }>()

  for (const row of data.balanzaRows) {
    if (!accountMap.has(row.cuenta_codigo)) {
      accountMap.set(row.cuenta_codigo, {
        cuentaCodigo: row.cuenta_codigo,
        nombre: row.nombre
      })
    }
  }

  // Classify all unique accounts
  const accounts = classifyAccounts(Array.from(accountMap.values()))

  // Blocked accounts: ONLY those with non-digit first character (zero pattern match)
  // Digits 8/9/0 are NOT blocked - they have isBlocked=false
  const blockedAccounts = accounts.filter(acc => acc.isBlocked === true)

  // ============================================
  // Extract customers from Ventas
  // ============================================

  const customerSet = new Set<string>()

  for (const row of data.ventasRows) {
    if (row.cliente && row.cliente.trim()) {
      customerSet.add(row.cliente.trim())
    }
  }

  const customers = Array.from(customerSet).sort()

  // ============================================
  // Extract products from Ventas and Inventory
  // ============================================

  const productMap = new Map<string, ProductInfo>()

  // First, add products from Ventas (takes priority for nombre/micrage/medida)
  for (const row of data.ventasRows) {
    if (row.codigo && row.codigo.trim()) {
      const codigo = row.codigo.trim()

      if (!productMap.has(codigo)) {
        productMap.set(codigo, {
          codigo,
          nombre: row.nombre_producto || undefined,
          micrage: row.micrage || undefined,
          medida: row.medida || undefined
        })
      }
    }
  }

  // Then, add products from Inv Planta (only if not already in map)
  for (const row of data.invPlantaRows) {
    if (row.codigo && row.codigo.trim()) {
      const codigo = row.codigo.trim()

      if (!productMap.has(codigo)) {
        productMap.set(codigo, {
          codigo,
          nombre: row.producto || undefined
        })
      }
    }
  }

  const products = Array.from(productMap.values()).sort((a, b) =>
    a.codigo.localeCompare(b.codigo)
  )

  // ============================================
  // Extract families from product codes
  // ============================================

  const familySet = new Set<string>()

  for (const product of products) {
    const familyResult = deriveFamilyFromProductCode(product.codigo)

    if (familyResult.familyCode) {
      familySet.add(familyResult.familyCode)
    }
  }

  const families = Array.from(familySet).sort()

  return {
    accounts,
    customers,
    products,
    families,
    blockedAccounts
  }
}
