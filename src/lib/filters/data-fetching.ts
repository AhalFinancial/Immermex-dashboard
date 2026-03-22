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

  // Fetch sales transactions for the year (paginated) to extract clients and anchos
  const salesRows: Array<{
    cliente: string | null
    codigo: string | null
    ancho: string | null
  }> = []

  let offset = 0
  let hasMore = true

  while (hasMore) {
    const { data, error } = await supabase
      .from('sales_transactions')
      .select('cliente, codigo, ancho')
      .eq('ano', year)
      .range(offset, offset + PAGE_SIZE - 1)

    if (error) throw error
    const rows = (data || []) as Array<{
      cliente: string | null
      codigo: string | null
      ancho: string | null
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

  // Extract unique anchos (non-null, sorted)
  const anchoSet = new Set<string>()
  for (const row of salesRows) {
    if (row.ancho) anchoSet.add(row.ancho)
  }
  const anchos = Array.from(anchoSet).sort()

  // Fetch familias from dim_family (with ID for product mapping)
  const { data: familiaData, error: familiaError } = await supabase
    .from('dim_family')
    .select('familia_id, familia_name')
    .order('familia_name', { ascending: true })

  if (familiaError) throw familiaError

  const familiaRows = familiaData as Array<{ familia_id: number; familia_name: string }> | null
  const familias = (familiaRows || []).map((row) => row.familia_name)

  // Build familia_id -> familia_name map
  const familiaMap = new Map<number, string>()
  if (familiaRows) {
    for (const f of familiaRows) {
      familiaMap.set(f.familia_id, f.familia_name)
    }
  }

  // Fetch products from dim_product
  const { data: productData, error: productError } = await supabase
    .from('dim_product')
    .select('product_code, product_name, familia_id')
    .order('product_code', { ascending: true })

  if (productError) throw productError

  const productRows = productData as Array<{
    product_code: string;
    product_name: string | null;
    familia_id: number | null
  }> | null

  const products = (productRows || []).map((row) => ({
    code: row.product_code,
    name: row.product_name || row.product_code,
    familia: row.familia_id ? familiaMap.get(row.familia_id) || 'Sin Familia' : 'Sin Familia',
  }))

  return {
    clients,
    familias,
    products,
    anchos,
  }
}
