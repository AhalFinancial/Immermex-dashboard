// Account classifier using Mexican Chart of Accounts conventions
// Pattern-based classification for AAA-BBB-CCC 3-segment account codes

import type { AccountClassification, ConfidenceLevel } from '../types/mapping'

/**
 * Account type classification based on first meaningful digit
 * Mexican COA conventions: 1=Activo, 2=Pasivo, 3=Capital, 4=Ingreso, 5=Costo, 6/7=Gasto
 */
function classifyByDigit(digit: string): { accountType: string; confidence: ConfidenceLevel; needsReview: boolean } {
  switch (digit) {
    case '1': return { accountType: 'Activo', confidence: 'HIGH', needsReview: false }
    case '2': return { accountType: 'Pasivo', confidence: 'HIGH', needsReview: false }
    case '3': return { accountType: 'Capital', confidence: 'HIGH', needsReview: false }
    case '4': return { accountType: 'Ingreso', confidence: 'HIGH', needsReview: false }
    case '5': return { accountType: 'Costo', confidence: 'HIGH', needsReview: false }
    case '6': return { accountType: 'Gasto', confidence: 'HIGH', needsReview: false }
    case '7': return { accountType: 'Gasto', confidence: 'HIGH', needsReview: false }
    case '8':
    case '9':
    case '0': return { accountType: 'Otro', confidence: 'LOW', needsReview: true }
    default: return { accountType: 'Sin Clasificar', confidence: 'LOW', needsReview: true }
  }
}

/**
 * Parse a 3-segment account code (AAA-BBB-CCC) and determine level, parent, and classification.
 *
 * Level rules based on which segments are non-zero:
 * - 000-000-XXX → Level 1 (top category), classify by first digit of XXX
 * - XXX-000-000 → Level 2, parent = 000-000-XXX, classify by first digit of XXX
 * - XXX-YYY-000 → Level 3, parent = XXX-000-000, classify by first digit of XXX
 * - XXX-YYY-ZZZ → Level 4, parent = XXX-YYY-000, classify by first digit of XXX
 */
export function classifyAccount(cuentaCodigo: string, nombre: string): AccountClassification {
  const parts = cuentaCodigo.split('-')

  // Must be 3-segment format
  if (parts.length !== 3) {
    // Fallback: try stripping dashes and classify by first digit
    const stripped = cuentaCodigo.replace(/[-\s]/g, '')
    if (!stripped || !/^\d/.test(stripped)) {
      return {
        cuentaCodigo, nombre,
        accountType: 'Sin Clasificar', level: 0, confidence: 'LOW',
        parentCodigo: null, isLeaf: true, needsReview: true, isBlocked: true
      }
    }
    const cls = classifyByDigit(stripped[0])
    return {
      cuentaCodigo, nombre, ...cls,
      level: 1, parentCodigo: null, isLeaf: true, isBlocked: false
    }
  }

  const [seg1, seg2, seg3] = parts
  const s1Zero = seg1 === '000'
  const s2Zero = seg2 === '000'
  const s3Zero = seg3 === '000'

  let level: number
  let parentCodigo: string | null
  let classifyDigit: string

  if (s1Zero && s2Zero && !s3Zero) {
    // 000-000-XXX → Level 1
    level = 1
    parentCodigo = null
    classifyDigit = seg3[0]
  } else if (!s1Zero && s2Zero && s3Zero) {
    // XXX-000-000 → Level 2, parent = 000-000-XXX
    level = 2
    parentCodigo = `000-000-${seg1}`
    classifyDigit = seg1[0]
  } else if (!s1Zero && !s2Zero && s3Zero) {
    // XXX-YYY-000 → Level 3, parent = XXX-000-000
    level = 3
    parentCodigo = `${seg1}-000-000`
    classifyDigit = seg1[0]
  } else if (!s1Zero && !s2Zero && !s3Zero) {
    // XXX-YYY-ZZZ → Level 4, parent = XXX-YYY-000
    level = 4
    parentCodigo = `${seg1}-${seg2}-000`
    classifyDigit = seg1[0]
  } else {
    // Edge cases (all zeros, or unexpected pattern like 000-YYY-000)
    level = 1
    parentCodigo = null
    // Try to find a meaningful digit
    const allDigits = `${seg1}${seg2}${seg3}`.replace(/0/g, '')
    classifyDigit = allDigits[0] || '0'
  }

  const cls = classifyByDigit(classifyDigit)

  // BLOCKING RULE: only non-digit first characters are blocked
  const stripped = cuentaCodigo.replace(/[-\s]/g, '')
  const isBlocked = !stripped || !/^\d/.test(stripped)

  return {
    cuentaCodigo,
    nombre,
    accountType: cls.accountType,
    level,
    confidence: cls.confidence,
    parentCodigo,
    isLeaf: true, // Recalculated in batch processing
    needsReview: cls.needsReview,
    isBlocked
  }
}

/**
 * Batch classify accounts and determine leaf status
 */
export function classifyAccounts(
  rows: Array<{ cuentaCodigo: string; nombre: string }>
): AccountClassification[] {
  const classifications = rows.map(row => classifyAccount(row.cuentaCodigo, row.nombre))

  // Build set of all codes that are referenced as parents
  const parentCodes = new Set<string>()
  classifications.forEach(c => {
    if (c.parentCodigo) {
      parentCodes.add(c.parentCodigo)
    }
  })

  // Account is leaf if no other account references it as parent
  const allCodes = new Set(classifications.map(c => c.cuentaCodigo))

  return classifications.map(classification => ({
    ...classification,
    isLeaf: !parentCodes.has(classification.cuentaCodigo)
  }))
}
