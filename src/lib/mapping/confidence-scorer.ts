// Confidence scoring for account classifications
// Determines overall confidence and review flags

import type { AccountClassification, ConfidenceLevel } from '../types/mapping'

/**
 * Calculate overall confidence level for an account classification
 * Currently returns the classification's existing confidence level
 * Could be extended to consider additional factors in the future
 */
export function calculateOverallConfidence(
  classification: AccountClassification
): ConfidenceLevel {
  return classification.confidence
}

/**
 * Determine if an account should be flagged for user review
 * Returns true if:
 * - Confidence is LOW or MEDIUM
 * - Account type is 'Otro' (digits 8/9/0)
 * - Account type is 'Sin Clasificar' (zero pattern match)
 */
export function shouldFlagForReview(
  classification: AccountClassification
): boolean {
  // Flag LOW or MEDIUM confidence classifications
  if (classification.confidence === 'LOW' || classification.confidence === 'MEDIUM') {
    return true
  }

  // Flag non-standard account types
  if (classification.accountType === 'Otro' || classification.accountType === 'Sin Clasificar') {
    return true
  }

  return false
}
