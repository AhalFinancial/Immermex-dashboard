import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const revalidate = 86400 // 24 hours

export async function GET() {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_latest_external_data').single()

  if (error || !data) {
    return NextResponse.json(
      { fix_rate: null, brent_price: null, gas_price: null, updated_at: null },
      { status: 200 } // Still 200 — graceful degradation
    )
  }

  return NextResponse.json(data, {
    headers: {
      'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=3600'
    }
  })
}
