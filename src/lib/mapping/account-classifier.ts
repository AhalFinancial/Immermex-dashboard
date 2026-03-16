// Account classifier using Mexican Chart of Accounts conventions
// Pattern-based classification with confidence scoring for automatic account mapping

import type { AccountClassification, ClassificationRule, ConfidenceLevel } from '../types/mapping'

/**
 * Mexican COA classification rules
 * Based on standard conventions: 1=Activo, 2=Pasivo, 3=Capital, 4=Ingreso, 5=Costo, 6/7=Gasto
 * Rules ordered from most specific (level 3) to least specific (level 1) for matching
 */
export const CLASSIFICATION_RULES: ClassificationRule[] = [
  // Level 3: Sub-subcategory (first 3 digits) - MEDIUM confidence for less common patterns
  { pattern: /^110/, accountType: 'Activo', subcategory: 'Bancos', level: 3, confidence: 'MEDIUM' },
  { pattern: /^111/, accountType: 'Activo', subcategory: 'Inversiones', level: 3, confidence: 'MEDIUM' },
  { pattern: /^112/, accountType: 'Activo', subcategory: 'Cuentas por Cobrar', level: 3, confidence: 'MEDIUM' },
  { pattern: /^113/, accountType: 'Activo', subcategory: 'Inventarios', level: 3, confidence: 'MEDIUM' },
  { pattern: /^114/, accountType: 'Activo', subcategory: 'Pagos Anticipados', level: 3, confidence: 'MEDIUM' },
  { pattern: /^120/, accountType: 'Activo', subcategory: 'Inmuebles', level: 3, confidence: 'MEDIUM' },
  { pattern: /^121/, accountType: 'Activo', subcategory: 'Maquinaria y Equipo', level: 3, confidence: 'MEDIUM' },
  { pattern: /^122/, accountType: 'Activo', subcategory: 'Equipo de Transporte', level: 3, confidence: 'MEDIUM' },
  { pattern: /^210/, accountType: 'Pasivo', subcategory: 'Proveedores', level: 3, confidence: 'MEDIUM' },
  { pattern: /^211/, accountType: 'Pasivo', subcategory: 'Acreedores', level: 3, confidence: 'MEDIUM' },
  { pattern: /^212/, accountType: 'Pasivo', subcategory: 'Impuestos por Pagar', level: 3, confidence: 'MEDIUM' },
  { pattern: /^220/, accountType: 'Pasivo', subcategory: 'Créditos Bancarios', level: 3, confidence: 'MEDIUM' },
  { pattern: /^310/, accountType: 'Capital', subcategory: 'Capital Social', level: 3, confidence: 'MEDIUM' },
  { pattern: /^320/, accountType: 'Capital', subcategory: 'Resultado del Ejercicio', level: 3, confidence: 'MEDIUM' },
  { pattern: /^321/, accountType: 'Capital', subcategory: 'Resultados Acumulados', level: 3, confidence: 'MEDIUM' },

  // Level 2: Subcategory (first 2 digits) - HIGH confidence
  { pattern: /^11/, accountType: 'Activo', subcategory: 'Activo Circulante', level: 2, confidence: 'HIGH' },
  { pattern: /^12/, accountType: 'Activo', subcategory: 'Activo Fijo', level: 2, confidence: 'HIGH' },
  { pattern: /^13/, accountType: 'Activo', subcategory: 'Activo Diferido', level: 2, confidence: 'HIGH' },
  { pattern: /^21/, accountType: 'Pasivo', subcategory: 'Pasivo Corto Plazo', level: 2, confidence: 'HIGH' },
  { pattern: /^22/, accountType: 'Pasivo', subcategory: 'Pasivo Largo Plazo', level: 2, confidence: 'HIGH' },
  { pattern: /^23/, accountType: 'Pasivo', subcategory: 'Pasivo Diferido', level: 2, confidence: 'HIGH' },
  { pattern: /^31/, accountType: 'Capital', subcategory: 'Capital Contribuido', level: 2, confidence: 'HIGH' },
  { pattern: /^32/, accountType: 'Capital', subcategory: 'Capital Ganado', level: 2, confidence: 'HIGH' },
  { pattern: /^41/, accountType: 'Ingreso', subcategory: 'Ingresos Operacionales', level: 2, confidence: 'HIGH' },
  { pattern: /^42/, accountType: 'Ingreso', subcategory: 'Otros Ingresos', level: 2, confidence: 'HIGH' },
  { pattern: /^51/, accountType: 'Costo', subcategory: 'Costo de Ventas', level: 2, confidence: 'HIGH' },
  { pattern: /^52/, accountType: 'Costo', subcategory: 'Costo de Producción', level: 2, confidence: 'HIGH' },
  { pattern: /^61/, accountType: 'Gasto', subcategory: 'Gastos de Operación', level: 2, confidence: 'HIGH' },
  { pattern: /^62/, accountType: 'Gasto', subcategory: 'Gastos de Administración', level: 2, confidence: 'HIGH' },
  { pattern: /^63/, accountType: 'Gasto', subcategory: 'Gastos de Venta', level: 2, confidence: 'HIGH' },
  { pattern: /^71/, accountType: 'Gasto', subcategory: 'Gastos Financieros', level: 2, confidence: 'HIGH' },
  { pattern: /^72/, accountType: 'Gasto', subcategory: 'Otros Gastos', level: 2, confidence: 'HIGH' },

  // Level 1: Top-level category (first digit) - HIGH confidence
  { pattern: /^1/, accountType: 'Activo', level: 1, confidence: 'HIGH' },
  { pattern: /^2/, accountType: 'Pasivo', level: 1, confidence: 'HIGH' },
  { pattern: /^3/, accountType: 'Capital', level: 1, confidence: 'HIGH' },
  { pattern: /^4/, accountType: 'Ingreso', level: 1, confidence: 'HIGH' },
  { pattern: /^5/, accountType: 'Costo', level: 1, confidence: 'HIGH' },
  { pattern: /^6/, accountType: 'Gasto', level: 1, confidence: 'HIGH' },
  { pattern: /^7/, accountType: 'Gasto', level: 1, confidence: 'HIGH' },

  // Digits 8, 9, 0: Recognizable but outside standard COA range - LOW confidence, NOT blocked
  { pattern: /^[890]/, accountType: 'Otro', level: 1, confidence: 'LOW' },
]

/**
 * Normalize account code for pattern matching
 * Strips dashes and spaces to get pure numeric format
 */
function normalizeAccountCode(cuentaCodigo: string): string {
  return cuentaCodigo.replace(/[-\s]/g, '')
}

/**
 * Derive parent account code by truncating last segment
 * Examples: "1101-001" -> "1101", "110-1" -> "110", "11" -> "1"
 */
function deriveParentCodigo(cuentaCodigo: string, level: number): string | null {
  if (level === 1) return null

  const normalized = normalizeAccountCode(cuentaCodigo)

  // For level 4: remove last segment (e.g., "1101001" -> "1101")
  if (level === 4 && normalized.length >= 4) {
    return normalized.substring(0, 4)
  }

  // For level 3: remove last digit (e.g., "1101" -> "110")
  if (level === 3 && normalized.length >= 3) {
    return normalized.substring(0, 3)
  }

  // For level 2: remove last digit (e.g., "110" -> "11")
  if (level === 2 && normalized.length >= 2) {
    return normalized.substring(0, 2)
  }

  // Fallback: remove last character
  if (normalized.length > 1) {
    return normalized.substring(0, normalized.length - 1)
  }

  return null
}

/**
 * Determine account level from code structure
 * Based on normalized code length and pattern
 */
function determineLevel(normalizedCode: string): number {
  const length = normalizedCode.length

  if (length >= 7) return 4  // Most specific level (e.g., "1101001")
  if (length >= 4) return 3  // Sub-subcategory (e.g., "1101")
  if (length >= 2) return 2  // Subcategory (e.g., "11")
  return 1                    // Top-level category (e.g., "1")
}

/**
 * Classify a single account using pattern matching
 * Returns classification with confidence level and blocking status
 */
export function classifyAccount(cuentaCodigo: string, nombre: string): AccountClassification {
  const normalized = normalizeAccountCode(cuentaCodigo)

  // BLOCKING RULE: Zero pattern match - first character is non-digit
  if (!normalized || !/^\d/.test(normalized)) {
    return {
      cuentaCodigo,
      nombre,
      accountType: 'Sin Clasificar',
      level: 0,
      confidence: 'LOW',
      parentCodigo: null,
      isLeaf: true,
      needsReview: true,
      isBlocked: true  // This is the ONLY case where isBlocked is true
    }
  }

  // Match against rules from most specific to least specific
  for (const rule of CLASSIFICATION_RULES) {
    if (rule.pattern.test(normalized)) {
      const level = determineLevel(normalized)
      const parentCodigo = deriveParentCodigo(cuentaCodigo, level)
      const needsReview = rule.confidence === 'LOW' || rule.confidence === 'MEDIUM' || rule.accountType === 'Otro'

      return {
        cuentaCodigo,
        nombre,
        accountType: rule.accountType,
        level,
        confidence: rule.confidence,
        parentCodigo,
        isLeaf: true,  // Will be recalculated in batch processing
        needsReview,
        isBlocked: false  // Recognized pattern - not blocked
      }
    }
  }

  // No pattern match (should not happen if rules are complete, but safety fallback)
  return {
    cuentaCodigo,
    nombre,
    accountType: 'Sin Clasificar',
    level: 0,
    confidence: 'LOW',
    parentCodigo: null,
    isLeaf: true,
    needsReview: true,
    isBlocked: true  // Unrecognized = blocked
  }
}

/**
 * Batch classify accounts and determine leaf status
 * Returns array of classifications with is_leaf correctly set
 */
export function classifyAccounts(
  rows: Array<{ cuentaCodigo: string; nombre: string }>
): AccountClassification[] {
  // First pass: classify all accounts
  const classifications = rows.map(row => classifyAccount(row.cuentaCodigo, row.nombre))

  // Build map of all parent codes
  const parentCodes = new Set<string>()
  classifications.forEach(c => {
    if (c.parentCodigo) {
      parentCodes.add(c.parentCodigo)
    }
  })

  // Second pass: determine is_leaf (true if no other account has this as parent)
  const normalizedCodes = new Set(classifications.map(c => normalizeAccountCode(c.cuentaCodigo)))

  return classifications.map(classification => {
    const normalized = normalizeAccountCode(classification.cuentaCodigo)
    const isLeaf = !parentCodes.has(normalized)

    return {
      ...classification,
      isLeaf
    }
  })
}
