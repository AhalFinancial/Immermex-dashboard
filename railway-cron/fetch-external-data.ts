import { createClient } from '@supabase/supabase-js'

interface ExternalDataPoint {
  series_id: string
  date: string
  value: number
}

interface BanxicoResponse {
  bmx: {
    series: Array<{
      datos: Array<{
        fecha: string // DD/MM/YYYY format
        dato: string  // numeric value or "N/E"
      }>
    }>
  }
}

interface FredResponse {
  observations: Array<{
    date: string      // YYYY-MM-DD format
    value: string     // numeric value or "."
  }>
}

/**
 * Fetch FIX USD/MXN exchange rate from Banxico SIE API
 * Series SF43718 = FIX (Tipo de cambio Fix)
 * Date format: DD/MM/YYYY
 */
async function fetchBanxicoFix(
  token: string,
  startDate: string,
  endDate: string
): Promise<ExternalDataPoint[]> {
  try {
    const url = `https://www.banxico.org.mx/SieAPIRest/service/v1/series/SF43718/datos/${startDate}/${endDate}?token=${token}`

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 30000)

    const response = await fetch(url, {
      headers: { 'Accept': 'application/json' },
      signal: controller.signal
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      console.error(`Banxico API error: ${response.status} ${response.statusText}`)
      return []
    }

    const data: BanxicoResponse = await response.json()
    const datos = data.bmx.series[0]?.datos || []

    return datos
      .filter(d => d.dato !== 'N/E') // Skip no-data entries
      .map(d => {
        // Convert DD/MM/YYYY to YYYY-MM-DD
        const [day, month, year] = d.fecha.split('/')
        const isoDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`

        return {
          series_id: 'BANXICO_FIX_USDMXN',
          date: isoDate,
          value: parseFloat(d.dato)
        }
      })
  } catch (error) {
    console.error('Error fetching Banxico FIX:', error)
    return []
  }
}

/**
 * Fetch time series from FRED API
 * DCOILBRENTEU = Brent Crude Oil (USD/bbl)
 * DHHNGSP = Natural Gas (USD/MMBtu)
 */
async function fetchFredSeries(
  apiKey: string,
  seriesId: string,
  startDate: string
): Promise<ExternalDataPoint[]> {
  try {
    const url = `https://api.stlouisfed.org/fred/series/observations?series_id=${seriesId}&api_key=${apiKey}&observation_start=${startDate}&file_type=json`

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 30000)

    const response = await fetch(url, {
      signal: controller.signal
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      console.error(`FRED API error for ${seriesId}: ${response.status} ${response.statusText}`)
      return []
    }

    const data: FredResponse = await response.json()
    const observations = data.observations || []

    return observations
      .filter(obs => obs.value !== '.') // Skip missing data markers
      .map(obs => ({
        series_id: seriesId,
        date: obs.date,
        value: parseFloat(obs.value)
      }))
  } catch (error) {
    console.error(`Error fetching FRED series ${seriesId}:`, error)
    return []
  }
}

/**
 * Format date as DD/MM/YYYY for Banxico API
 */
function formatDateBanxico(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()
  return `${day}/${month}/${year}`
}

/**
 * Format date as YYYY-MM-DD for FRED API
 */
function formatDateFred(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Main execution function
 */
async function main() {
  // Check required environment variables
  const supabaseUrl = process.env.SUPABASE_URL
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const banxicoToken = process.env.BANXICO_TOKEN
  const fredApiKey = process.env.FRED_API_KEY

  if (!supabaseUrl || !supabaseKey || !banxicoToken || !fredApiKey) {
    console.error('Missing required environment variables')
    console.error('Required: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, BANXICO_TOKEN, FRED_API_KEY')
    process.exit(1)
  }

  // Create Supabase client
  const supabase = createClient(supabaseUrl, supabaseKey)

  // Determine date range
  const isBackfill = process.env.BACKFILL === 'true'
  const daysBack = isBackfill ? 1095 : 7 // 3 years for backfill, 7 days for daily

  const endDate = new Date()
  const startDate = new Date()
  startDate.setDate(startDate.getDate() - daysBack)

  const banxicoStart = formatDateBanxico(startDate)
  const banxicoEnd = formatDateBanxico(endDate)
  const fredStart = formatDateFred(startDate)

  console.log(`Fetching external data from ${fredStart} to ${formatDateFred(endDate)}`)
  console.log(`Backfill mode: ${isBackfill}`)

  // Fetch all series in parallel
  const [fixData, brentData, gasData] = await Promise.all([
    fetchBanxicoFix(banxicoToken, banxicoStart, banxicoEnd),
    fetchFredSeries(fredApiKey, 'DCOILBRENTEU', fredStart),
    fetchFredSeries(fredApiKey, 'DHHNGSP', fredStart)
  ])

  // Combine all data points
  const allData = [...fixData, ...brentData, ...gasData]

  // Graceful degradation: if all APIs failed, exit successfully
  if (allData.length === 0) {
    console.warn('No data fetched from any API - all sources failed or returned empty')
    console.warn('Last known values will be preserved in database')
    process.exit(0)
  }

  console.log(`Fetched ${allData.length} data points:`)
  console.log(`  - FIX USD/MXN: ${fixData.length}`)
  console.log(`  - Brent Crude: ${brentData.length}`)
  console.log(`  - Natural Gas: ${gasData.length}`)

  // Upsert to database
  const { error } = await supabase
    .from('external_data')
    .upsert(allData, {
      onConflict: 'series_id,date',
      ignoreDuplicates: false // Update existing values
    })

  if (error) {
    console.error('Database upsert error:', error)
    process.exit(1)
  }

  console.log(`Successfully upserted ${allData.length} data points to external_data table`)
  process.exit(0)
}

// Execute main function
main()
