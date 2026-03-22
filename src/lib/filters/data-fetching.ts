// Filter Options Data Fetching
// Server-side entity filter option fetching with pagination

import { createClient } from '@/lib/supabase/server'

const PAGE_SIZE = 1000

export interface FilterOptions {
  clients: string[]
  familias: string[]
  products: Array<{ code: string; name: string; familia: string }>
  anchos: string[]
}

/**
 * Fetches filter options for entity filters on sales and profitability pages.
 *
 * @param params - {year, month}
 * @returns FilterOptions with unique sorted lists
 */
export async function fetchFilterOptions(params: {
  year: number
  month: number
}): Promise<FilterOptions> {
  const { year } = params
  const supabase = await createClient()

  // Fetch sales transactions for the year (paginated) to extract clients and medidas
  const salesRows: Array<{
    cliente: string | null
    codigo: string | null
    medida: string | null
  }> = []

  let offset = 0
  let hasMore = true

  while (hasMore) {
    const { data, error } = await supabase
      .from('sales_transactions')
      .select('cliente, codigo, medida')
      .eq('ano', year)
      .range(offset, offset + PAGE_SIZE - 1)

    if (error) throw error
    const rows = (data || []) as Array<{
      cliente: string | null
      codigo: string | null
      medida: string | null
    }>
    salesRows.push(...rows)
    hasMore = rows.length === PAGE_SIZE
    offset += PAGE_SIZE
  }

  // Extract unique clients (non-null, sorted)
  const clientSet = new Set<string>()
  for (const row of salesRows) {
    if (row.cliente) clientSet.add(row.cliente)
  }
  const clients = Array.from(clientSet).sort()

  // Extract unique anchos/medidas (non-null, sorted)
  const anchoSet = new Set<string>()
  for (const row of salesRows) {
    if (row.medida) anchoSet.add(row.medida)
  }
  const anchos = Array.from(anchoSet).sort()

  // Fetch familias from dim_family (actual columns: family_id, familia_codigo, descripcion)
  const { data: familiaData, error: familiaError } = await supabase
    .from('dim_family')
    .select('family_id, familia_codigo, descripcion')
    .order('descripcion', { ascending: true })

  if (familiaError) throw familiaError

  const familiaRows = familiaData as Array<{ family_id: number; familia_codigo: string; descripcion: string | null }> | null
  const familias = (familiaRows || []).map((row) => row.descripcion || row.familia_codigo)

  // Build family_id -> display name map
  const familiaMap = new Map<number, string>()
  if (familiaRows) {
    for (const f of familiaRows) {
      familiaMap.set(f.family_id, f.descripcion || f.familia_codigo)
    }
  }

  // Fetch products from dim_product (actual columns: product_id, codigo, nombre_producto, family_id)
  const { data: productData, error: productError } = await supabase
    .from('dim_product')
    .select('codigo, nombre_producto, family_id')
    .order('codigo', { ascending: true })

  if (productError) throw productError

  const productRows = productData as Array<{
    codigo: string;
    nombre_producto: string | null;
    family_id: number | null
  }> | null

  const products = (productRows || []).map((row) => ({
    code: row.codigo,
    name: row.nombre_producto || row.codigo,
    familia: row.family_id ? familiaMap.get(row.family_id) || 'Sin Familia' : 'Sin Familia',
  }))

  return {
    clients,
    familias,
    products,
    anchos,
  }
}
