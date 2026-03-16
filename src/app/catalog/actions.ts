'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { Database } from '@/../types/database.types'

type DimAccount = Database['public']['Functions']['get_account_catalog']['Returns'][0]

export async function fetchAccountCatalog(): Promise<DimAccount[]> {
  try {
    const supabase = await createClient()

    // Fetch all accounts using service-level RPC
    // Paginate to bypass PostgREST 1000-row default limit
    const allAccounts: DimAccount[] = []
    let offset = 0
    const pageSize = 1000

    while (true) {
      const { data, error } = await (supabase.rpc('get_account_catalog') as any)
        .range(offset, offset + pageSize - 1)

      if (error) {
        console.error('Error fetching account catalog:', error)
        break
      }

      if (!data || data.length === 0) break
      allAccounts.push(...data)
      if (data.length < pageSize) break
      offset += pageSize
    }

    return allAccounts
  } catch (err) {
    console.error('Exception in fetchAccountCatalog:', err)
    return []
  }
}

export async function updateAccountMapping(params: {
  accountId: number
  accountType: string
  parentCodigo?: string
}): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient()
    const { data, error } = (await (supabase.rpc as any)('update_account_mapping', {
      p_account_id: params.accountId,
      p_account_type: params.accountType,
      p_parent_codigo: params.parentCodigo
    })) as { data: any; error: any }

    if (error) {
      console.error('Error updating account mapping:', error)
      return { success: false, error: error.message }
    }

    revalidatePath('/catalog')
    return { success: true }
  } catch (err) {
    console.error('Exception in updateAccountMapping:', err)
    return { success: false, error: String(err) }
  }
}

export async function fetchAccountStats(): Promise<{
  total: number
  flagged: number
  corrected: number
}> {
  try {
    const supabase = await createClient()
    const { count: total } = await supabase
      .from('dim_account')
      .select('*', { count: 'exact', head: true })

    const { count: flagged } = await supabase
      .from('dim_account')
      .select('*', { count: 'exact', head: true })
      .eq('needs_review', true)

    const { count: corrected } = await supabase
      .from('dim_account')
      .select('*', { count: 'exact', head: true })
      .eq('user_corrected', true)

    return {
      total: total || 0,
      flagged: flagged || 0,
      corrected: corrected || 0
    }
  } catch (err) {
    console.error('Exception in fetchAccountStats:', err)
    return { total: 0, flagged: 0, corrected: 0 }
  }
}
