// Product family derivation from SKU codes
// Replicates Excel formula: =LET(c,{código},p,MIN(IFERROR(FIND({"0"..."9"},{código}),9999)),g,IF(p<=4,4,2),LEFT({código},p-1)&MID({código},p,g))

import type { FamilyDerivationResult } from '../types/mapping'

/**
 * Derive product family code from product SKU code
 * Replicates user's Excel formula logic:
 * 1. Find position where first digit appears in code
 * 2. If position <= 3 (0-indexed), group length = 4 digits; else 2 digits
 * 3. Family = prefix (before digits) + fixed-length numeric portion
 *
 * Examples:
 * - 'RBS0020' -> numericPos=3, groupLen=4, family='RBS0020' (prefix 'RBS' + '0020')
 * - 'ABC123XYZ' -> numericPos=3, groupLen=4, family='ABC1234' (if '4' exists)
 * - 'X12345' -> numericPos=1, groupLen=4, family='X1234'
 * - 'XYZ' -> no digits, return null with LOW confidence
 */
export function deriveFamilyFromProductCode(productCode: string): FamilyDerivationResult {
  // Find position where numeric part starts
  const numericMatch = productCode.match(/\d/)

  if (!numericMatch || numericMatch.index === undefined) {
    // No numeric part found - use full code as fallback (per Claude's discretion)
    return {
      familyCode: productCode,
      confidence: 'LOW',
      error: 'No numeric portion found in product code - using full code as family'
    }
  }

  const numericStartPos = numericMatch.index

  // Determine group length based on position of numeric part
  // Excel formula: IF(p<=4,4,2) where p is 1-indexed position
  // In JavaScript (0-indexed): position <= 3 means group length 4, else 2
  const groupLength = numericStartPos <= 3 ? 4 : 2

  // Extract prefix (before numeric) + fixed-length numeric portion
  const prefix = productCode.substring(0, numericStartPos)
  const numericPart = productCode.substring(
    numericStartPos,
    numericStartPos + groupLength
  )

  // Check if we got enough digits for expected family code length
  if (numericPart.length < groupLength) {
    // Not enough digits - return what we have with MEDIUM confidence
    const familyCode = prefix + numericPart
    return {
      familyCode,
      confidence: 'MEDIUM',
      error: `Numeric portion shorter than expected (got ${numericPart.length}, expected ${groupLength})`
    }
  }

  const familyCode = prefix + numericPart

  return {
    familyCode,
    confidence: 'HIGH'
  }
}

/**
 * Extract and deduplicate families from a list of products
 * Returns map of familyCode -> derivation result
 */
export function extractAndDeduplicateFamilies(
  products: Array<{ codigo: string }>
): Map<string, FamilyDerivationResult> {
  const familyMap = new Map<string, FamilyDerivationResult>()

  for (const product of products) {
    const result = deriveFamilyFromProductCode(product.codigo)

    if (result.familyCode && !familyMap.has(result.familyCode)) {
      familyMap.set(result.familyCode, result)
    }
  }

  return familyMap
}
