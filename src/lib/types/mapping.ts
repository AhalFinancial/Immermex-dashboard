// Type definitions for account mapping, fuzzy matching, and family derivation
// These types support Phase 3 (Chart of Accounts & Catalogue) mapping system

export type ConfidenceLevel = 'HIGH' | 'MEDIUM' | 'LOW'

/**
 * Result of classifying an account using Mexican COA pattern matching
 */
export interface AccountClassification {
  cuentaCodigo: string
  nombre: string
  accountType: string        // 'Activo', 'Pasivo', 'Capital', 'Ingreso', 'Costo', 'Gasto', 'Otro', 'Sin Clasificar'
  level: number              // 1-4 (hierarchy depth)
  confidence: ConfidenceLevel
  parentCodigo: string | null
  isLeaf: boolean
  needsReview: boolean       // True if confidence is LOW/MEDIUM or accountType is 'Otro'
  isBlocked: boolean         // True ONLY if first character is non-digit (zero pattern match)
}

/**
 * Classification rule based on Mexican COA conventions
 */
export interface ClassificationRule {
  pattern: RegExp
  accountType: string
  subcategory?: string
  level: number
  confidence: ConfidenceLevel
}

/**
 * Fuzzy match candidate for deduplication
 */
export interface FuzzyMatchCandidate {
  id: number
  name: string
  similarity: number  // 0-1 score
}

/**
 * Result of fuzzy matching for customer/product deduplication
 */
export interface FuzzyMatchResult {
  needsConfirmation: boolean
  candidates: FuzzyMatchCandidate[]
  autoMatch?: { id: number; name: string }
}

/**
 * Result of deriving product family code from SKU
 */
export interface FamilyDerivationResult {
  familyCode: string | null
  confidence: ConfidenceLevel
  error?: string
}

/**
 * Result of extracting dimension data from Excel upload
 */
export interface DimensionExtractionResult {
  customers: string[]
  products: Array<{ codigo: string; nombre: string }>
  families: string[]
  fuzzyMatches: {
    customers: Map<string, FuzzyMatchResult>
    products: Map<string, FuzzyMatchResult>
  }
}
