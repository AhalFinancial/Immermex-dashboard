import * as XLSX from 'xlsx'
import { createDbClient } from './db-client.js'

// Metric name normalization map (Spanish -> snake_case)
const METRIC_MAP: Record<string, string> = {
  'Toneladas Vendidas': 'toneladas_vendidas',
  'Precio del Material': 'precio_material',
  'Costo del material': 'costo_material',
  'Ventas MXN': 'ventas_mxn',
  'Costos': 'costos',
  'Utilidad Bruta': 'utilidad_bruta',
  'Margen bruto': 'margen_bruto',
  'Gastos Operativos': 'gastos_operativos',
  'Utilidad Operativa': 'utilidad_operativa',
  'Margen operativo': 'margen_operativo',
  'Gastos Financieros': 'gastos_financieros',
  'Utilidad antes de impuestos': 'utilidad_antes_impuestos',
  'Margen ant. de imp.': 'margen_antes_impuestos',
  'Impuestos': 'impuestos',
  'Utilidad neta': 'utilidad_neta',
  'Margen neto': 'margen_neto',
}

// Rows that appear before the actual metrics (summary/strategy headers) — skip silently
const SKIP_ROWS = new Set([
  'Margen', '2024', '2025', 'Concepto',
])
const SKIP_PATTERNS = [/^Total\s/, /^Estrategia\s/]

interface BudgetRow {
  period_id: number
  scenario: 'Base' | 'Optimista' | 'Pesimista'
  metric_name: string
  metric_value: number
}

interface SalesTargetRow {
  customer_id: null
  cliente: string
  year: number
  target_kgs: number
  strategy_type: string | null
}

interface ParseResult {
  scenarios: BudgetRow[]
  targets: SalesTargetRow[]
  summary: {
    year: number
    scenarioCount: number
    metricNames: string[]
  }
}

// Cache for period_id lookups
let periodCache: Map<string, number> | null = null
let dryRunMode = false

export function setDryRun(v: boolean) { dryRunMode = v }

async function getPeriodId(year: number, month: number): Promise<number> {
  if (dryRunMode) {
    // In dry-run, use a placeholder period_id (year*100+month) to avoid DB dependency
    return year * 100 + month
  }

  if (!periodCache) {
    periodCache = new Map()
    const supabase = createDbClient()
    const { data, error } = await supabase
      .from('dim_period')
      .select('period_id, year, month')
      .gte('year', 2018)
      .lte('year', 2030)

    if (error) throw new Error(`Failed to load period data: ${error.message}`)
    if (!data) throw new Error('No period data found')

    for (const row of data) {
      const key = `${row.year}-${row.month}`
      periodCache.set(key, row.period_id)
    }
  }

  const key = `${year}-${month}`
  const periodId = periodCache.get(key)
  if (!periodId) throw new Error(`Period not found for ${year}-${month}`)
  return periodId
}

function detectYearFromMonthHeaders(row: any[]): number | null {
  // Look for date values or year indicators in the row
  for (const cell of row) {
    if (cell instanceof Date) {
      return cell.getFullYear()
    }
    if (typeof cell === 'number' && cell > 40000 && cell < 60000) {
      // Excel date serial number
      const date = XLSX.SSF.parse_date_code(cell)
      if (date) return date.y
    }
    if (typeof cell === 'string') {
      const match = cell.match(/202[0-9]/)
      if (match) return parseInt(match[0])
    }
  }
  return null
}

function findMonthHeaderRow(rows: any[][]): { rowIndex: number; year: number } | null {
  for (let i = 0; i < Math.min(20, rows.length); i++) {
    const row = rows[i]
    if (!row) continue

    // Count date-like cells
    let dateCount = 0
    let detectedYear: number | null = null

    for (const cell of row) {
      if (cell instanceof Date) {
        dateCount++
        if (!detectedYear) detectedYear = cell.getFullYear()
      } else if (typeof cell === 'number' && cell > 40000 && cell < 60000) {
        // Excel serial date
        dateCount++
        if (!detectedYear) {
          const date = XLSX.SSF.parse_date_code(cell)
          if (date) detectedYear = date.y
        }
      } else if (typeof cell === 'string') {
        const lower = cell.toLowerCase()
        if (['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'].some(m => lower.includes(m))) {
          dateCount++
        }
      }
    }

    // If we found 12 month-like cells, this is the header row
    if (dateCount >= 12) {
      const year = detectedYear || detectYearFromMonthHeaders(row)
      if (year) return { rowIndex: i, year }
    }
  }

  return null
}

async function parseScenarioSheet(
  sheet: XLSX.WorkSheet,
  scenarioName: 'Base' | 'Optimista' | 'Pesimista',
  detectedYear?: number
): Promise<{ rows: BudgetRow[]; year: number; metrics: Set<string> }> {
  const rawData = XLSX.utils.sheet_to_json<any[]>(sheet, { header: 1, defval: null })

  // Find month header row
  const headerInfo = findMonthHeaderRow(rawData)
  if (!headerInfo) {
    throw new Error(`Cannot find month header row in scenario sheet ${scenarioName}`)
  }

  const { rowIndex: headerRowIndex, year } = headerInfo
  const budgetYear = detectedYear || year

  const budgetRows: BudgetRow[] = []
  const metrics = new Set<string>()
  let pastPnL = false

  // Process metric rows (starting after header)
  for (let i = headerRowIndex + 1; i < rawData.length; i++) {
    const row = rawData[i]
    if (!row || row.length === 0) continue

    const metricNameRaw = row[0]
    if (!metricNameRaw || typeof metricNameRaw !== 'string') continue

    const trimmed = metricNameRaw.trim()
    // Skip known non-metric rows silently
    if (SKIP_ROWS.has(trimmed) || SKIP_PATTERNS.some(p => p.test(trimmed))) continue

    const metricName = METRIC_MAP[trimmed]
    if (!metricName) {
      // Only warn for rows that look like they might be metrics (not cash flow/investment/financing detail rows)
      // Suppress warnings for rows after the P&L section ends (after Utilidad neta / Margen neto)
      if (!pastPnL) {
        console.warn(`Unrecognized metric name: "${trimmed}" - skipping`)
      }
      continue
    }

    // Track if we've passed the last P&L metric
    if (metricName === 'utilidad_neta' || metricName === 'margen_neto') {
      pastPnL = true
    }

    metrics.add(metricName)

    // Extract 12 monthly values (columns 1-12, assuming column 0 is the metric name)
    for (let month = 1; month <= 12; month++) {
      const value = row[month]
      if (value === null || value === undefined) continue

      const numValue = typeof value === 'number' ? value : parseFloat(String(value))
      if (isNaN(numValue)) continue

      const periodId = await getPeriodId(budgetYear, month)

      budgetRows.push({
        period_id: periodId,
        scenario: scenarioName,
        metric_name: metricName,
        metric_value: numValue,
      })
    }
  }

  return { rows: budgetRows, year: budgetYear, metrics }
}

async function parseMetaVentasSheet(sheet: XLSX.WorkSheet): Promise<SalesTargetRow[]> {
  const rawData = XLSX.utils.sheet_to_json<any[]>(sheet, { header: 1, defval: null })

  if (rawData.length < 2) {
    console.warn('Meta Ventas sheet has less than 2 rows, skipping')
    return []
  }

  // Find header row and year columns
  const headerRow = rawData[0]
  if (!headerRow) return []

  const targets: SalesTargetRow[] = []

  // Identify year columns (columns with year numbers — supports 2-digit (18,19,20) and 4-digit (2018,2026))
  const yearColumns: { colIndex: number; year: number }[] = []
  for (let col = 0; col < headerRow.length; col++) {
    const cell = headerRow[col]
    if (typeof cell === 'number') {
      if (cell >= 2018 && cell <= 2030) {
        yearColumns.push({ colIndex: col, year: cell })
      } else if (cell >= 18 && cell <= 30) {
        // 2-digit year: 18 -> 2018, 26 -> 2026
        yearColumns.push({ colIndex: col, year: 2000 + cell })
      }
    } else if (typeof cell === 'string') {
      const match4 = cell.match(/^(20[0-9]{2})$/)
      if (match4) {
        yearColumns.push({ colIndex: col, year: parseInt(match4[1]) })
        continue
      }
      const match2 = cell.match(/^([0-9]{2})$/)
      if (match2) {
        const yr = parseInt(match2[1])
        if (yr >= 18 && yr <= 30) yearColumns.push({ colIndex: col, year: 2000 + yr })
      }
    }
  }

  if (yearColumns.length === 0) {
    console.warn('No year columns found in Meta Ventas sheet')
    return []
  }

  // Process each customer row (skip header)
  for (let i = 1; i < rawData.length; i++) {
    const row = rawData[i]
    if (!row || row.length === 0) continue

    const cliente = row[0]
    if (!cliente || typeof cliente !== 'string') continue

    // Column 1 might be the strategy classification
    const strategyType = row[1] && typeof row[1] === 'string' ? row[1] : null

    // Extract targets for each year column
    for (const { colIndex, year } of yearColumns) {
      const value = row[colIndex]
      if (value === null || value === undefined) continue

      const numValue = typeof value === 'number' ? value : parseFloat(String(value))
      if (isNaN(numValue) || numValue === 0) continue

      targets.push({
        customer_id: null, // Will be resolved by RPC or left null
        cliente: cliente.trim(),
        year,
        target_kgs: numValue,
        strategy_type: strategyType,
      })
    }
  }

  return targets
}

export function parseBudgetFile(filePath: string, detectedYear?: number): ParseResult {
  // Read workbook with cellDates to auto-convert Excel date serials
  const workbook = XLSX.readFile(filePath, { cellDates: true })

  // Required scenario sheet names
  const scenarioSheets = [
    { name: 'Presupuesto (Base)', scenario: 'Base' as const },
    { name: 'Presupuesto (Optimista)', scenario: 'Optimista' as const },
    { name: 'Presupuesto (Pesimista)', scenario: 'Pesimista' as const },
  ]

  // Validate required sheets exist
  const missingSheets = scenarioSheets.filter(s => !workbook.SheetNames.includes(s.name))
  if (missingSheets.length > 0) {
    throw new Error(`Missing required scenario sheets: ${missingSheets.map(s => s.name).join(', ')}`)
  }

  // This needs to be async but the function signature is sync
  // We'll need to refactor to make it async
  throw new Error('parseBudgetFile must be refactored to async - see implementation')
}

// Export async version
export async function parseBudgetFileAsync(filePath: string, detectedYear?: number): Promise<ParseResult> {
  // Read workbook with cellDates to auto-convert Excel date serials
  const workbook = XLSX.readFile(filePath, { cellDates: true })

  // Required scenario sheet names
  const scenarioSheets = [
    { name: 'Presupuesto (Base)', scenario: 'Base' as const },
    { name: 'Presupuesto (Optimista)', scenario: 'Optimista' as const },
    { name: 'Presupuesto (Pesimista)', scenario: 'Pesimista' as const },
  ]

  // Validate required sheets exist
  const missingSheets = scenarioSheets.filter(s => !workbook.SheetNames.includes(s.name))
  if (missingSheets.length > 0) {
    throw new Error(`Missing required scenario sheets: ${missingSheets.map(s => s.name).join(', ')}`)
  }

  // Parse scenario sheets
  const allBudgetRows: BudgetRow[] = []
  const allMetrics = new Set<string>()
  let budgetYear: number | undefined

  for (const { name, scenario } of scenarioSheets) {
    const sheet = workbook.Sheets[name]
    const { rows, year, metrics } = await parseScenarioSheet(sheet, scenario, detectedYear)
    allBudgetRows.push(...rows)
    budgetYear = year
    for (const m of metrics) allMetrics.add(m)
  }

  if (!budgetYear) {
    throw new Error('Could not detect budget year from Excel sheets')
  }

  // Parse Meta Ventas sheet (optional)
  let targets: SalesTargetRow[] = []
  if (workbook.SheetNames.includes('Meta Ventas')) {
    const metaSheet = workbook.Sheets['Meta Ventas']
    targets = await parseMetaVentasSheet(metaSheet)
  } else {
    console.warn('Meta Ventas sheet not found - skipping sales targets')
  }

  return {
    scenarios: allBudgetRows,
    targets,
    summary: {
      year: budgetYear,
      scenarioCount: scenarioSheets.length,
      metricNames: Array.from(allMetrics).sort(),
    },
  }
}
