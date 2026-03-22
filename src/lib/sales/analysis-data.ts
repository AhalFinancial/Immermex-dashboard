// Sales Analysis Data Fetching
// Server-side data aggregation for 3 chart views: client monthly, family monthly, heatmap

import { createClient } from '@/lib/supabase/server'

const PAGE_SIZE = 1000

export interface SalesAnalysisData {
  // For client monthly chart: month x familia breakdown by client (with PY total)
  clientMonthlyByFamilia: Record<string, Array<{ month: number; familia: string; tons: number }>>
  // Prior year total tons per client per month (for overlay column)
  clientPriorYearMonthly: Record<string, Array<{ month: number; tons: number }>>
  // For family monthly chart: month x client breakdown by family (with PY comparison)
  familyMonthlyByClient: Record<string, Array<{ month: number; client: string; tons: number; priorYearTons: number }>>
  // For heatmap: ancho x familia intensity grid by client
  clientHeatmapData: Record<string, Array<{ ancho: string; familia: string; tons: number }>>
  // Filter options
  uniqueClients: string[]
  uniqueFamilias: string[]
}

interface SalesRow {
  cliente: string
  codigo: string
  medida: string | null
  familia: string | null
  kgs: number
  mes: number
}

/**
 * Fetches sales_transactions rows using pagination with product join for familia.
 * CRITICAL: Full-year sales queries WILL exceed 1000 rows.
 */
async function fetchSalesWithProductPaginated(
  ano: number,
  mes_max: number
): Promise<SalesRow[]> {
  const supabase = await createClient()
  let allRows: SalesRow[] = []
  let offset = 0
  let hasMore = true

  while (hasMore) {
    const { data, error } = await supabase
      .from('sales_transactions')
      .select('cliente, codigo, medida, familia, kgs, mes')
      .eq('ano', ano)
      .gte('mes', 1)
      .lte('mes', mes_max)
      .range(offset, offset + PAGE_SIZE - 1)

    if (error) throw error
    const rows = (data || []) as SalesRow[]
    allRows = allRows.concat(rows)
    hasMore = rows.length === PAGE_SIZE
    offset += PAGE_SIZE
  }

  return allRows
}

/**
 * Fetches dim_product data to enrich sales with familia mapping.
 * Used as fallback when familia not present in sales_transactions.
 */
async function fetchProductDimensions(): Promise<Record<string, { familia: string | null; medida: string | null }>> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('dim_product')
    .select('codigo, medida')

  if (error) throw error
  const products = (data || []) as Array<{ codigo: string; medida: string | null }>

  const productMap: Record<string, { familia: string | null; medida: string | null }> = {}
  for (const p of products) {
    productMap[p.codigo] = { familia: null, medida: p.medida }
  }
  return productMap
}

/**
 * Fetches dim_family to get familia names from familia codes.
 */
async function fetchFamilyDimensions(): Promise<Record<string, string>> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('dim_family')
    .select('familia_codigo, descripcion')

  if (error) throw error
  const families = (data || []) as Array<{ familia_codigo: string; descripcion: string | null }>

  const familyMap: Record<string, string> = {}
  for (const f of families) {
    familyMap[f.familia_codigo] = f.descripcion || f.familia_codigo
  }
  return familyMap
}

/**
 * Normalizes ancho value from medida field.
 * medida is zero-padded width (e.g., '0310' → '310mm')
 */
function normalizeAncho(medida: string | null): string {
  if (!medida) return 'N/A'
  // Remove leading zeros, append 'mm' suffix
  const numeric = parseInt(medida, 10)
  return isNaN(numeric) ? medida : `${numeric}mm`
}

/**
 * Fetches sales analysis data for 3 chart views.
 * @param params - {year, month}
 * @returns SalesAnalysisData with aggregated data for all 3 charts
 */
export async function fetchSalesAnalysisData(params: {
  year: number
  month: number
}): Promise<SalesAnalysisData> {
  const { year, month } = params

  // Fetch current year and prior year sales (paginated)
  const [currentYearRows, priorYearRows, productDim, familyDim] = await Promise.all([
    fetchSalesWithProductPaginated(year, month),
    fetchSalesWithProductPaginated(year - 1, 12), // Full prior year for comparison
    fetchProductDimensions(),
    fetchFamilyDimensions(),
  ])

  // Enrich rows with familia from dim_product if missing
  const enrichRow = (row: SalesRow): SalesRow => {
    const enriched = { ...row }
    if (!enriched.familia || !enriched.medida) {
      const productInfo = productDim[row.codigo]
      if (productInfo) {
        if (!enriched.medida) enriched.medida = productInfo.medida
      }
    }
    // Normalize familia to familia name
    if (enriched.familia) {
      enriched.familia = familyDim[enriched.familia] || enriched.familia
    }
    return enriched
  }

  const currentRows = currentYearRows.map(enrichRow)
  const priorRows = priorYearRows.map(enrichRow)

  // Extract unique clients and familias
  const clientsSet = new Set<string>()
  const familiasSet = new Set<string>()

  for (const row of currentRows) {
    if (row.cliente) clientsSet.add(row.cliente)
    if (row.familia) familiasSet.add(row.familia)
  }

  const uniqueClients = Array.from(clientsSet).sort()
  const uniqueFamilias = Array.from(familiasSet).sort()

  // 1. Client Monthly by Familia: { client: [{ month, familia, tons }] }
  const clientMonthlyByFamilia: Record<string, Array<{ month: number; familia: string; tons: number }>> = {}

  for (const row of currentRows) {
    const client = row.cliente || 'Unknown'
    const familia = row.familia || 'Sin Familia'
    const tons = (row.kgs || 0) / 1000

    if (!clientMonthlyByFamilia[client]) {
      clientMonthlyByFamilia[client] = []
    }

    // Find existing entry for this month + familia
    const existing = clientMonthlyByFamilia[client].find(
      (e) => e.month === row.mes && e.familia === familia
    )
    if (existing) {
      existing.tons += tons
    } else {
      clientMonthlyByFamilia[client].push({ month: row.mes, familia, tons })
    }
  }

  // 1b. Client Prior Year Monthly totals (all familias combined)
  const clientPriorYearMonthly: Record<string, Array<{ month: number; tons: number }>> = {}

  for (const row of priorRows) {
    const client = row.cliente || 'Unknown'
    const tons = (row.kgs || 0) / 1000

    if (!clientPriorYearMonthly[client]) {
      clientPriorYearMonthly[client] = []
    }

    const existing = clientPriorYearMonthly[client].find((e) => e.month === row.mes)
    if (existing) {
      existing.tons += tons
    } else {
      clientPriorYearMonthly[client].push({ month: row.mes, tons })
    }
  }

  // 2. Family Monthly by Client: { familia: [{ month, client, tons, priorYearTons }] }
  const familyMonthlyByClient: Record<string, Array<{ month: number; client: string; tons: number; priorYearTons: number }>> = {}

  // Aggregate current year by familia + month + client
  for (const row of currentRows) {
    const familia = row.familia || 'Unknown'
    const client = row.cliente || 'Unknown'
    const tons = (row.kgs || 0) / 1000

    if (!familyMonthlyByClient[familia]) {
      familyMonthlyByClient[familia] = []
    }

    const existing = familyMonthlyByClient[familia].find(
      (e) => e.month === row.mes && e.client === client
    )
    if (existing) {
      existing.tons += tons
    } else {
      familyMonthlyByClient[familia].push({ month: row.mes, client, tons, priorYearTons: 0 })
    }
  }

  // Add prior year tons to familia monthly data
  for (const row of priorRows) {
    const familia = row.familia || 'Unknown'
    const client = row.cliente || 'Unknown'
    const tons = (row.kgs || 0) / 1000

    if (!familyMonthlyByClient[familia]) {
      familyMonthlyByClient[familia] = []
    }

    const existing = familyMonthlyByClient[familia].find(
      (e) => e.month === row.mes && e.client === client
    )
    if (existing) {
      existing.priorYearTons += tons
    } else {
      // Prior year only (no current year data for this client+month)
      familyMonthlyByClient[familia].push({ month: row.mes, client, tons: 0, priorYearTons: tons })
    }
  }

  // 2b. Collapse to Top 5 clients + "Otros" per familia
  for (const familia of Object.keys(familyMonthlyByClient)) {
    const entries = familyMonthlyByClient[familia]

    // Sum total current year tons per client across all months
    const clientTotals: Record<string, number> = {}
    for (const e of entries) {
      clientTotals[e.client] = (clientTotals[e.client] || 0) + e.tons
    }

    // Find top 5 clients by total volume
    const top5 = Object.entries(clientTotals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name]) => name)
    const top5Set = new Set(top5)

    // Rebuild entries: keep top 5 as-is, merge rest into "Otros"
    const collapsed: Array<{ month: number; client: string; tons: number; priorYearTons: number }> = []
    const otrosMap: Record<number, { tons: number; priorYearTons: number }> = {}

    for (const e of entries) {
      if (top5Set.has(e.client)) {
        collapsed.push(e)
      } else {
        if (!otrosMap[e.month]) {
          otrosMap[e.month] = { tons: 0, priorYearTons: 0 }
        }
        otrosMap[e.month].tons += e.tons
        otrosMap[e.month].priorYearTons += e.priorYearTons
      }
    }

    // Add "Otros" entries for months that have data
    for (const [month, totals] of Object.entries(otrosMap)) {
      if (totals.tons > 0 || totals.priorYearTons > 0) {
        collapsed.push({ month: Number(month), client: 'Otros', ...totals })
      }
    }

    familyMonthlyByClient[familia] = collapsed
  }

  // 3. Client Heatmap Data: { client: [{ ancho, familia, tons }] }
  const clientHeatmapData: Record<string, Array<{ ancho: string; familia: string; tons: number }>> = {}

  for (const row of currentRows) {
    const client = row.cliente || 'Unknown'
    const ancho = normalizeAncho(row.medida)
    const familia = row.familia || 'Unknown'
    const tons = (row.kgs || 0) / 1000

    if (!clientHeatmapData[client]) {
      clientHeatmapData[client] = []
    }

    const existing = clientHeatmapData[client].find(
      (e) => e.ancho === ancho && e.familia === familia
    )
    if (existing) {
      existing.tons += tons
    } else {
      clientHeatmapData[client].push({ ancho, familia, tons })
    }
  }

  return {
    clientMonthlyByFamilia,
    clientPriorYearMonthly,
    familyMonthlyByClient,
    clientHeatmapData,
    uniqueClients,
    uniqueFamilias,
  }
}
