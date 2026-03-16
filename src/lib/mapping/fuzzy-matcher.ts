// Fuzzy string matching for customer/product deduplication
// Uses fast-fuzzy library with 85%/95% thresholds per user decision

import { search } from 'fast-fuzzy'
import type { FuzzyMatchResult, FuzzyMatchCandidate } from '../types/mapping'

/**
 * Thresholds for fuzzy matching deduplication
 * - AUTO_MATCH (95%+): Near-exact match, automatically merge
 * - NEEDS_REVIEW (85-95%): Potential match, requires user confirmation
 * - Below 85%: Different entities, create new record
 */
const FUZZY_THRESHOLDS = {
  AUTO_MATCH: 0.95,
  NEEDS_REVIEW: 0.85
}

/**
 * Normalize customer name for fuzzy matching
 * - Uppercase for case-insensitive comparison
 * - Remove legal entity suffixes (S.A. de C.V., S.A., S. de R.L.)
 * - Collapse whitespace
 * - Remove trailing commas
 */
export function normalizeCustomerName(name: string): string {
  return name
    .toUpperCase()
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/S\.?\s?A\.?\s*DE\s*C\.?\s?V\.?/gi, '')
    .replace(/S\.?\s?A\.?$/gi, '')
    .replace(/S\.?\s*DE\s*R\.?\s?L\.?/gi, '')
    .replace(/,\s*$/, '')
    .trim()
}

/**
 * Calculate Levenshtein-based similarity score (0-1)
 * Used when fast-fuzzy doesn't provide scores
 */
function calculateSimilarity(str1: string, str2: string): number {
  // Simple Levenshtein distance calculation
  const matrix: number[][] = []

  for (let i = 0; i <= str1.length; i++) {
    matrix[i] = [i]
  }

  for (let j = 0; j <= str2.length; j++) {
    matrix[0][j] = j
  }

  for (let i = 1; i <= str1.length; i++) {
    for (let j = 1; j <= str2.length; j++) {
      if (str1.charAt(i - 1) === str2.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1]
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        )
      }
    }
  }

  const distance = matrix[str1.length][str2.length]
  const maxLength = Math.max(str1.length, str2.length)

  return 1 - (distance / maxLength)
}

/**
 * Find duplicate customers using fuzzy name matching
 * Returns auto-match if similarity >= 95%, needs confirmation if 85-95%, empty if below
 */
export function findDuplicateCustomers(
  newName: string,
  existingCustomers: Array<{ id: number; name: string }>
): FuzzyMatchResult {
  if (!existingCustomers || existingCustomers.length === 0) {
    return { needsConfirmation: false, candidates: [] }
  }

  const normalizedNew = normalizeCustomerName(newName)

  // Use fast-fuzzy search with threshold
  const matches = search(normalizedNew, existingCustomers, {
    keySelector: (item) => normalizeCustomerName(item.name),
    threshold: FUZZY_THRESHOLDS.NEEDS_REVIEW
  })

  if (matches.length === 0) {
    return { needsConfirmation: false, candidates: [] }
  }

  // Calculate similarity scores for matches
  const candidates: FuzzyMatchCandidate[] = matches.map(match => {
    const normalizedExisting = normalizeCustomerName(match.name)
    const similarity = calculateSimilarity(normalizedNew, normalizedExisting)

    return {
      id: match.id,
      name: match.name,
      similarity
    }
  })

  // Sort by similarity descending
  candidates.sort((a, b) => b.similarity - a.similarity)

  const topMatch = candidates[0]

  // Auto-match if similarity >= 95%
  if (topMatch.similarity >= FUZZY_THRESHOLDS.AUTO_MATCH) {
    return {
      needsConfirmation: false,
      candidates: [],
      autoMatch: {
        id: topMatch.id,
        name: topMatch.name
      }
    }
  }

  // Needs confirmation if similarity in 85-95% range
  if (topMatch.similarity >= FUZZY_THRESHOLDS.NEEDS_REVIEW) {
    return {
      needsConfirmation: true,
      candidates: candidates.filter(c => c.similarity >= FUZZY_THRESHOLDS.NEEDS_REVIEW)
    }
  }

  // Below threshold - no match
  return { needsConfirmation: false, candidates: [] }
}

/**
 * Find duplicate products using exact code matching
 * Product codes are SKU codes - either exact match or different product
 * Fuzzy matching NOT appropriate for product codes
 */
export function findDuplicateProducts(
  newCode: string,
  existingProducts: Array<{ id: number; codigo: string }>
): FuzzyMatchResult {
  if (!existingProducts || existingProducts.length === 0) {
    return { needsConfirmation: false, candidates: [] }
  }

  // Exact match only - product codes must match precisely
  const exactMatch = existingProducts.find(p => p.codigo === newCode)

  if (exactMatch) {
    return {
      needsConfirmation: false,
      candidates: [],
      autoMatch: {
        id: exactMatch.id,
        name: exactMatch.codigo
      }
    }
  }

  // No match - different product
  return { needsConfirmation: false, candidates: [] }
}
