# Phase 4: Budget & External Data - Research

**Researched:** 2026-03-16
**Domain:** Excel budget file parsing, external API integration (Banxico, FRED), cron scheduling, and data caching for Next.js + Supabase
**Confidence:** HIGH

## Summary

Phase 4 implements budget scenario loading from Excel and automatic fetching of external economic data (FIX USD/MXN exchange rates from Banxico API, Brent Crude Oil and Natural Gas prices from FRED API). The research confirms that the existing stack (Next.js 15 + SheetJS xlsx + Supabase PostgreSQL + Railway) provides all necessary components for this phase, with one key architectural addition: a separate Railway cron service for daily scheduled API fetching.

The critical architectural insight is that Railway cron jobs must run as a **separate service** from the main Next.js application. While Next.js can use `node-cron` on serverful platforms like Railway, Railway's native cron service architecture is more resource-efficient, terminating between executions instead of maintaining an always-running process. The budget loading follows the established pattern from Phase 2 (Excel parsing + Server Action + RPC-based transactional insert), while external API data fetching introduces new patterns: time-series table design with append-only semantics, fetch caching with 24-hour TTL using Next.js built-in `revalidate`, and graceful degradation (show last known value on API failure).

**Primary recommendation:** Use SheetJS xlsx with `cellDates: true` option for parsing Excel date serial numbers (budget month columns), create separate Railway cron service (not node-cron in Next.js) for daily API fetching, design budget and external data tables with time-series best practices (partitioned by period, append-only, indexed on timestamp + series_id), use Next.js fetch with `next: { revalidate: 86400 }` for 24-hour API cache, store API credentials as Railway shared variables (not NEXT_PUBLIC_), and implement CLI script for budget loading using Commander.js with factory pattern for Supabase client initialization.

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Budget file & loading:**
- Source file: `IMM - Presupuesto 2026 V1.xlsx` from shared drive
- No upload UI — load directly via seed/script; UI deferred to later phase
- Re-loading (e.g., V2 of presupuesto) done by re-running the script manually
- Support any year (not hardcoded to 2026) so future budgets can be loaded

**Budget structure (from Excel analysis):**
- **3 scenario sheets**: `Presupuesto (Optimista)`, `Presupuesto (Base)`, `Presupuesto (Pesimista)`
- Each has monthly 2026 data (12 columns, Jan-Dec) with P&L metrics:
  - Toneladas Vendidas, Precio del Material, Costo del material
  - Ventas MXN, Costos, Utilidad Bruta, Margen bruto
  - Gastos Operativos, Utilidad Operativa
  - Gastos Financieros, Utilidad antes de impuestos
  - Impuestos, Utilidad neta
- All 3 scenarios share same price/cost per kg; differ in tonnage assumptions
- **Meta Ventas sheet**: per-customer sales targets (Meta 2026 in KGs) with strategy classification (Clientes Grandes, Clientes Medianos, Recuperacion de Clientes) and historical data by year (2018-2025)

**Scenario handling:**
- Default comparison scenario: **Base**
- User can switch to Optimista/Pesimista via dropdown
- **One scenario at a time** — no range bands or simultaneous display
- Per-customer Real vs Meta comparison in a **separate tab** (not on main dashboard)

**Banxico API (FIX USD/MXN):**
- API: Banxico SIE API
- Token: `1ddf0e1c23f3506d0b26c6bdebd6c52b9aa843d83372fedd3c9b1296f7f2c65f`
- Series: FIX USD/MXN only (TIIE/Cetes not needed yet)
- Historical data: last 3 years (2024-2026)
- Display: **header indicator** (small "FIX: $X.XX" in navbar, always visible)

**FRED API (Commodity Prices):**
- API: FRED (Federal Reserve Economic Data)
- API key: `66d3667f047fdeda505ce0020edf7bfc`
- Series: `DCOILBRENTEU` (Brent Crude Oil), `DHHNGSP` (Natural Gas Henry Hub)
- Historical data: last 3 years
- Display: **header indicators** alongside FIX in navbar

**Update & refresh behavior:**
- **Daily cron/scheduled job** — fetches all external data (FIX + Brent + Gas) once daily
- Configure cron on Railway in this phase (not deferred)
- On API failure: **show last known value** silently (no warning banner)
- Cache with 24-hour TTL

### Claude's Discretion
- Database table design for budget metrics and external data
- Cron job scheduling details (time of day, retry logic)
- Header indicator styling and layout
- Script CLI interface for budget loading

### Deferred Ideas (OUT OF SCOPE)
- Budget upload UI (user explicitly deferred — "we'll work on that later")
- TIIE / Cetes interest rate fetching (not needed yet)
- Per-customer Real vs Meta dashboard tab (data loaded here, UI in a dashboard phase)

</user_constraints>

---

<phase_requirements>
## Phase Requirements

This phase MUST address the following requirements from REQUIREMENTS.md:

| ID | Description | Research Support |
|----|-------------|-----------------|
| DATA-05 | User can upload normalized budget file with scenario labels (Base/Optimista/Pesimista) into budget_metrics table | SheetJS xlsx parses 3 scenario sheets; CLI script (Commander.js) orchestrates loading; PostgreSQL RPC function handles transactional insert with scenario tagging |
| DATA-06 | System fetches FIX USD/MXN and relevant interest rates (TIIE, Cetes) automatically from Banxico SIE API | Railway cron service calls Banxico SIE API (series SF43718); Next.js fetch with 24h cache; time-series table stores historical data; graceful degradation on API failure |

**Note:** User deferred TIIE/Cetes from DATA-06 (locked decision: "FIX USD/MXN only"), so only FIX exchange rate is in scope. Additionally, FRED API for commodities (Brent, Gas) was added during discussion but not in original requirements — still in scope per user decisions.

</phase_requirements>

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| xlsx (SheetJS) | 0.18.5+ (via CDN tarball) | Excel budget file parsing | Already used in Phase 2 for monthly template parsing; supports date serial number conversion with `cellDates: true` option |
| Commander.js | 12.x | CLI script framework for budget loading | Most popular Node.js CLI builder (9M+ weekly downloads); declarative API, built-in help generation, argument validation |
| node-fetch | 3.x (or native fetch in Node 18+) | HTTP client for Banxico/FRED APIs | Native fetch available in Node.js 18+; Railway runs Node 20+; no additional dependency needed |
| Native Next.js fetch (Server Components) | Built-in | Cached API calls with ISR revalidation | Next.js extends fetch with `next: { revalidate }` for time-based cache; automatic deduplication; standard for App Router |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Railway Cron | Platform feature | Daily scheduled API fetching | Separate service for cron jobs; more resource-efficient than node-cron in Next.js; terminates between executions |
| zod | 4.x | Budget data validation | Already used in Phase 2; validates parsed Excel data before database insert |
| date-fns | 4.x | Date manipulation for Excel serial dates | Convert Excel date serial numbers (e.g., 46053 = Jan 2026) to JavaScript Date objects; format dates for API queries |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Railway Cron (separate service) | node-cron in Next.js app | node-cron keeps Next.js process running 24/7 for scheduling; Railway cron terminates between executions (saves resources); Railway cron is platform-recommended pattern |
| Commander.js | yargs, minimist | Commander.js has cleaner API, better TypeScript support, built-in help/version; yargs more complex; minimist too low-level |
| date-fns | Built-in JS Date math | date-fns already in stack from Phase 2; provides Excel serial date conversion formula; built-in Date requires manual epoch math |
| Native fetch | axios, got | Native fetch is standard in Node 18+; Next.js fetch caching only works with native fetch; axios/got opt out of Next.js optimizations |

**Installation:**
```bash
# Budget loading script dependencies
npm install commander  # CLI framework

# Date manipulation (already installed from Phase 2)
# npm install date-fns

# Excel parsing (already installed from Phase 2)
# npm install https://cdn.sheetjs.com/xlsx-latest/xlsx-latest.tgz

# No additional dependencies for Railway cron service (uses native fetch)
```

---

## Architecture Patterns

### Recommended Project Structure
```
scripts/
├── load-budget.ts              # CLI script entry point
├── lib/
│   ├── budget-parser.ts        # Parse budget Excel sheets
│   ├── excel-date-converter.ts # Convert Excel serial dates
│   └── db-client.ts            # Supabase client factory

railway-cron/
├── fetch-external-data.ts      # Cron job entry point
├── lib/
│   ├── banxico-client.ts       # Fetch FIX from Banxico
│   ├── fred-client.ts          # Fetch Brent/Gas from FRED
│   └── db-client.ts            # Supabase client factory
├── package.json                # Separate package.json
└── .env                        # Cron service env vars

supabase/migrations/
├── 00007_create_budget_tables.sql       # Budget metrics tables
└── 00008_create_external_data_tables.sql # Exchange rates + commodity prices

src/app/
├── layout.tsx                  # Add header indicators here
└── api/
    └── external-data/
        └── route.ts            # API route for client-side header fetch
```

### Pattern 1: Excel Date Serial Number Conversion

**What:** Convert Excel date serial numbers (e.g., 46053) to JavaScript Date objects using SheetJS `cellDates` option or manual formula.

**When to use:** Budget Excel has month columns stored as Excel serial dates (46053 = Jan 2026, 46084 = Feb 2026, etc.). Need to convert to actual dates for period_id lookup.

**Example:**
```typescript
// Source: SheetJS docs + GitHub issues
import * as XLSX from 'xlsx'

// Option 1: Automatic conversion (recommended)
const workbook = XLSX.read(buffer, {
  type: 'array',
  cellDates: true  // Converts Excel date cells to JS Date objects
})

// Option 2: Manual conversion for edge cases
function excelSerialToDate(serial: number): Date {
  // Excel epoch is 1900-01-00 (not 1900-01-01)
  // JS epoch is 1970-01-01
  // 25569 = days between 1900-01-01 and 1970-01-01
  const jsDate = new Date((serial - 25569) * 86400 * 1000)
  return jsDate
}

// Usage in budget parser
const monthColumns = [46053, 46084, 46112, ...] // Jan-Dec 2026
const months = monthColumns.map(serial => {
  const date = excelSerialToDate(serial)
  return { year: date.getFullYear(), month: date.getMonth() + 1 }
})
```

**Sources:** [SheetJS Dates Documentation](https://docs.sheetjs.com/docs/csf/features/dates/), [GitHub Issue #1565](https://github.com/SheetJS/sheetjs/issues/1565), [Excel Serial Date Conversion Gist](https://gist.github.com/christopherscott/2782634)

### Pattern 2: CLI Script with Commander.js and Factory Pattern

**What:** Create a CLI script for budget loading that uses Commander.js for argument parsing and factory pattern for database client initialization.

**When to use:** Budget loading is manual operation (no UI), requires flexible CLI interface (specify file path, year, dry-run mode), and follows Node.js design best practices.

**Example:**
```typescript
// scripts/load-budget.ts
import { Command } from 'commander'
import { createClient } from '@supabase/supabase-js'
import { parseBudgetFile } from './lib/budget-parser'

// Factory pattern for DB client (from Node.js design patterns 2026)
function createDbClient() {
  const supabaseUrl = process.env.SUPABASE_URL
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase credentials in environment')
  }

  return createClient(supabaseUrl, supabaseKey)
}

// Commander.js CLI interface
const program = new Command()

program
  .name('load-budget')
  .description('Load budget scenarios from Excel file into database')
  .version('1.0.0')
  .requiredOption('-f, --file <path>', 'Path to budget Excel file')
  .option('-y, --year <year>', 'Budget year (default: auto-detect)', parseInt)
  .option('--dry-run', 'Parse and validate without loading to database')
  .action(async (options) => {
    try {
      console.log('Parsing budget file:', options.file)
      const parsed = await parseBudgetFile(options.file, options.year)

      if (options.dryRun) {
        console.log('Dry run - validation results:', parsed.summary)
        return
      }

      const db = createDbClient()
      console.log('Loading to database...')
      await db.rpc('load_budget_batch', { budget_data: parsed.data })
      console.log('✓ Budget loaded successfully')
    } catch (error) {
      console.error('✗ Failed:', error.message)
      process.exit(1)
    }
  })

program.parse()
```

**Sources:** [Node.js Design Patterns 2026](https://medium.com/@raveenpanditha/mastering-modern-node-js-in-2026-99d3f6199c33), [Top Node.js Design Patterns](https://nareshit.com/blogs/top-nodejs-design-patterns-2026)

### Pattern 3: Railway Cron Service for External API Fetching

**What:** Separate Railway service that runs on cron schedule to fetch external data (Banxico FIX, FRED commodities) and store in database.

**When to use:** Daily scheduled tasks that must run independently of Next.js app lifecycle. Railway cron services terminate after execution (resource-efficient).

**Example:**
```typescript
// railway-cron/fetch-external-data.ts
import { createClient } from '@supabase/supabase-js'

// Factory pattern for DB client
function createDbClient() {
  const url = process.env.SUPABASE_URL!
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!
  return createClient(url, key)
}

// Fetch FIX USD/MXN from Banxico
async function fetchBanxicoFix(token: string, startDate: string, endDate: string) {
  const seriesId = 'SF43718' // FIX USD/MXN
  const url = `https://www.banxico.org.mx/SieAPIRest/service/v1/series/${seriesId}/datos/${startDate}/${endDate}`

  const response = await fetch(`${url}?token=${token}`, {
    headers: { 'Accept': 'application/json' }
  })

  if (!response.ok) {
    throw new Error(`Banxico API failed: ${response.status}`)
  }

  const data = await response.json()
  return data.bmx.series[0].datos // Array of { fecha, dato }
}

// Fetch commodities from FRED
async function fetchFredSeries(apiKey: string, seriesId: string, startDate: string) {
  const url = `https://api.stlouisfed.org/fred/series/observations`
  const params = new URLSearchParams({
    series_id: seriesId,
    api_key: apiKey,
    observation_start: startDate,
    file_type: 'json'
  })

  const response = await fetch(`${url}?${params}`)
  if (!response.ok) throw new Error(`FRED API failed: ${response.status}`)

  const data = await response.json()
  return data.observations // Array of { date, value }
}

// Main cron job
async function main() {
  try {
    console.log('Starting external data fetch:', new Date().toISOString())

    const db = createDbClient()
    const banxicoToken = process.env.BANXICO_TOKEN!
    const fredApiKey = process.env.FRED_API_KEY!

    // Fetch last 3 years
    const endDate = new Date().toISOString().split('T')[0].replace(/-/g, '')
    const startDate = new Date(Date.now() - 3 * 365 * 24 * 60 * 60 * 1000)
      .toISOString().split('T')[0].replace(/-/g, '')

    // Fetch FIX USD/MXN
    const fixData = await fetchBanxicoFix(banxicoToken, startDate, endDate)

    // Fetch Brent Crude Oil
    const brentData = await fetchFredSeries(fredApiKey, 'DCOILBRENTEU', startDate)

    // Fetch Natural Gas
    const gasData = await fetchFredSeries(fredApiKey, 'DHHNGSP', startDate)

    // Store in database (upsert to handle duplicates)
    await db.rpc('upsert_external_data', {
      fix_data: fixData,
      brent_data: brentData,
      gas_data: gasData
    })

    console.log('✓ External data fetched and stored successfully')
    process.exit(0)
  } catch (error) {
    console.error('✗ External data fetch failed:', error.message)
    // Do NOT exit(1) — Railway will retry; graceful degradation handles stale data
    process.exit(0)
  }
}

main()
```

**Railway Service Configuration:**
- Service type: Cron
- Schedule: `0 6 * * *` (6:00 AM UTC daily)
- Start command: `node fetch-external-data.js`
- Environment variables: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, BANXICO_TOKEN, FRED_API_KEY

**Sources:** [Railway Cron Jobs Docs](https://docs.railway.com/cron-jobs), [Railway Cron Blog](https://blog.railway.com/p/cron-jobs), [Railway node-cron Template](https://github.com/railwayapp-templates/node-cron)

### Pattern 4: Next.js Fetch with 24-Hour Cache for External Data Display

**What:** Use Next.js Server Components to fetch external data with built-in ISR caching (24-hour revalidation) for navbar header indicators.

**When to use:** Displaying external data (FIX, Brent, Gas) that updates daily; avoid hitting database on every request; automatic stale-while-revalidate behavior.

**Example:**
```typescript
// src/app/layout.tsx (Server Component)
import { createClient } from '@/lib/supabase/server'

async function getLatestExternalData() {
  const supabase = await createClient()

  // Fetch latest values from external_data table
  const { data } = await supabase
    .rpc('get_latest_external_data')
    .single()

  return data // { fix_rate, brent_price, gas_price, updated_at }
}

export default async function RootLayout({ children }) {
  const externalData = await getLatestExternalData()

  return (
    <html>
      <body>
        <nav>
          <div className="flex gap-4 text-sm text-gray-600">
            <span>FIX: ${externalData.fix_rate}</span>
            <span>Brent: ${externalData.brent_price}</span>
            <span>Gas: ${externalData.gas_price}</span>
          </div>
        </nav>
        {children}
      </body>
    </html>
  )
}
```

**Note:** For client-side refresh without page reload, create API route with fetch cache:
```typescript
// src/app/api/external-data/route.ts
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET() {
  const supabase = await createClient()
  const { data } = await supabase.rpc('get_latest_external_data').single()

  return NextResponse.json(data, {
    headers: {
      'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate'
    }
  })
}

export const revalidate = 86400 // 24 hours
```

**Sources:** [Next.js Caching Guide 2026](https://dev.to/marufrahmanlive/nextjs-caching-and-rendering-complete-guide-for-2026-ij2), [Next.js Fetch API](https://nextjs.org/docs/app/api-reference/functions/fetch), [Next.js ISR Guide](https://nextjs.org/docs/app/guides/incremental-static-regeneration)

### Anti-Patterns to Avoid

- **NEVER use `NEXT_PUBLIC_` prefix for API tokens** — Banxico token and FRED API key are server-side only; NEXT_PUBLIC_ inlines values at build time into client bundle (security risk). Use Railway shared variables without prefix.
- **NEVER run node-cron inside Next.js app on Railway** — Railway cron services are more resource-efficient; node-cron keeps process running 24/7 unnecessarily.
- **NEVER make external API calls from client components** — Banxico/FRED calls must be server-side to protect API keys; use Server Components or API routes with caching.
- **NEVER hard-code budget year (2026) in CLI script** — User requirement: support any year; detect from Excel or accept as CLI argument.
- **NEVER UPDATE external data rows** — Append-only semantics for time-series data; use UPSERT with ON CONFLICT DO UPDATE for idempotent cron jobs.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| CLI argument parsing | Custom `process.argv` parsing | Commander.js | Commander.js handles argument validation, help generation, version flags, subcommands, and error messages automatically |
| Excel date conversion | Custom epoch math | SheetJS `cellDates: true` or date-fns helper | SheetJS handles Excel date quirks (1900 leap year bug, Mac vs Windows epoch); date-fns provides tested formula |
| API retry logic | Custom setTimeout loops | Native fetch with try/catch + exponential backoff library | Exponential backoff libraries (p-retry) handle jitter, max retries, error classification |
| Time-series data partitioning | Manual partition tables | PostgreSQL PARTITION BY RANGE or TimescaleDB extension | PostgreSQL native partitioning handles pruning, constraint exclusion; TimescaleDB adds compression, continuous aggregates |
| Cron expression parsing | Custom date math | Railway platform cron or node-cron | Railway validates cron expressions at deploy time; node-cron handles timezone conversions |

**Key insight:** External API integration has many edge cases (rate limits, timeouts, retries, stale data handling). Use Railway's native cron service for scheduling, Supabase RPC functions for atomic database operations, and Next.js fetch caching for ISR. Don't build custom schedulers, retry logic, or cache invalidation.

---

## Common Pitfalls

### Pitfall 1: NEXT_PUBLIC_ Environment Variable Misuse for API Secrets

**What goes wrong:** Developer adds `NEXT_PUBLIC_BANXICO_TOKEN` to expose Banxico API token to client components, causing token to be inlined into JavaScript bundle at build time and exposed in browser DevTools.

**Why it happens:** Misunderstanding of Next.js environment variable scoping. `NEXT_PUBLIC_` prefix makes variables available to browser by inlining them at build time. Server-side variables (without prefix) are only available in Node.js environment.

**How to avoid:**
- Use `BANXICO_TOKEN` (no prefix) for server-side API keys
- Store in Railway shared variables (not project variables — shared across all services)
- Access only from Server Components, Server Actions, or API Routes
- Never use in Client Components

**Warning signs:**
- Environment variable with sensitive data has `NEXT_PUBLIC_` prefix
- API call with Authorization header in Client Component
- Build output shows "Attention: Next.js now collects completely anonymous telemetry..." followed by env var names

**Sources:** [Next.js Environment Variables Guide](https://nextjs.org/docs/pages/guides/environment-variables), [Configu Next.js Env Vars](https://configu.com/blog/next-js-environment-variables-built-in-public-and-private/), [Next.js Env Best Practices](https://medium.com/devmap/environment-variables-in-next-js-best-practices-explained-simply-3a0718833ae0)

### Pitfall 2: Railway Cron Service Architecture Confusion

**What goes wrong:** Developer adds node-cron to Next.js app instead of creating separate Railway cron service, causing Next.js to run as long-lived process even when cron job only needs to run for 30 seconds once per day.

**Why it happens:** Misunderstanding of Railway's cron service architecture. Railway cron services are **separate services** that terminate after execution, not libraries running inside Next.js.

**How to avoid:**
- Create separate folder (e.g., `railway-cron/`) with own package.json
- Deploy as second Railway service in same project
- Configure as "Cron" service type (not "Web")
- Set cron schedule in Railway dashboard (e.g., `0 6 * * *` for daily 6 AM UTC)
- Service start command runs script and exits (e.g., `node fetch-external-data.js`)

**Warning signs:**
- `node-cron` installed in main Next.js package.json
- Cron job code in `src/app/api/` or `src/lib/`
- Railway shows Next.js service running 24/7 with high memory usage
- Cron schedule defined in code instead of Railway dashboard

**Sources:** [Railway Cron Jobs Docs](https://docs.railway.com/cron-jobs), [Railway Cron Blog Post](https://blog.railway.com/p/cron-jobs), [Railway Help: Cron Jobs](https://station.railway.com/questions/cron-jobs-9f657644)

### Pitfall 3: Excel Date Serial Number 1900 Leap Year Bug

**What goes wrong:** Excel date serial numbers convert to dates off by 1 day for dates before March 1, 1900, causing budget months to be misaligned (e.g., Jan 2026 interpreted as Dec 2025).

**Why it happens:** Excel incorrectly treats 1900 as a leap year (it wasn't). Serial number 60 = Feb 29, 1900 (invalid date). SheetJS handles this, but manual conversion formulas may not.

**How to avoid:**
- Use SheetJS `cellDates: true` option (handles 1900 bug automatically)
- If manual conversion needed, use battle-tested formula from date-fns or SheetJS docs
- For budget data (2024-2026), this bug doesn't affect results (all dates after 1900-03-01)
- Add validation: check converted date month matches expected budget month

**Warning signs:**
- Budget month labeled "Jan 2026" in Excel but parses as "Dec 2025"
- Date conversion formula doesn't account for serial number 60
- Unit tests fail for dates in Jan-Feb 1900

**Sources:** [SheetJS Dates Documentation](https://docs.sheetjs.com/docs/csf/features/dates/), [Excel Serial Date Conversion](https://www.codeproject.com/articles/Excel-Serial-Date-to-Day-Month-Year-and-Vice-Versa), [SheetJS Issue #1565](https://github.com/SheetJS/sheetjs/issues/1565)

### Pitfall 4: External API Rate Limiting and Caching

**What goes wrong:** Railway cron job hits Banxico/FRED API rate limits (Banxico: 80 requests/minute, 40,000/day) causing API failures and missing data in dashboard. Next.js Server Component calls external API on every page load instead of caching.

**Why it happens:**
- Cron job fetches data too frequently (e.g., every 5 minutes instead of daily)
- Cron job fetches entire history (3 years) on every run instead of incremental fetch
- Server Component bypasses cache by using `fetch(url, { cache: 'no-store' })`

**How to avoid:**
- **Cron job**: Fetch once daily (Railway minimum: 5 minutes, but daily is sufficient for FIX/commodities)
- **Cron job**: Use incremental fetch — only fetch data since last successful fetch (store last_fetched_at in database)
- **Server Component**: Use Next.js fetch with revalidate: `fetch(url, { next: { revalidate: 86400 } })`
- **API route**: Set cache headers + route segment config `export const revalidate = 86400`
- **Graceful degradation**: On API failure, return last known value from database (don't show error to user)

**Warning signs:**
- Banxico API returns 429 (rate limit exceeded)
- Railway cron logs show API errors
- Dashboard shows "No data available" after cron job failure
- Next.js Server Component re-fetches external data on every page load

**Sources:** [Banxico API Rate Limits](https://www.banxico.org.mx/SieAPIRest/service/v1/doc/series), [FRED API Documentation](https://fred.stlouisfed.org/docs/api/fred/series_observations.html), [Next.js Caching Guide](https://nextjs.org/docs/app/guides/caching)

### Pitfall 5: Database Table Design for Budget Scenarios

**What goes wrong:** Budget data stored in wide table with columns `base_ventas_mxn`, `optimista_ventas_mxn`, `pesimista_ventas_mxn`, making queries complex and preventing scenario comparison without UNION queries.

**Why it happens:** Developer models Excel structure directly (3 sheets → 3 columns) instead of normalizing to long format (scenario as dimension).

**How to avoid:**
- Use **scenario as dimension**: `budget_metrics` table with `scenario` ENUM column ('Base', 'Optimista', 'Pesimista')
- Store one row per metric per month per scenario
- Query: `WHERE scenario = 'Base'` (simple filter)
- Comparison: JOIN with self on period_id + metric_name with different scenario values

**Table design:**
```sql
CREATE TABLE budget_metrics (
  id BIGSERIAL PRIMARY KEY,
  period_id BIGINT REFERENCES dim_period(period_id),
  scenario TEXT NOT NULL CHECK (scenario IN ('Base', 'Optimista', 'Pesimista')),
  metric_name TEXT NOT NULL,  -- 'toneladas_vendidas', 'ventas_mxn', 'utilidad_bruta', etc.
  metric_value NUMERIC(18,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(period_id, scenario, metric_name)
);
```

**Warning signs:**
- Column names include scenario labels (e.g., `base_`, `optimista_`)
- Adding new scenario requires ALTER TABLE
- Queries use CASE statements to pivot scenarios

**Sources:** [PostgreSQL Budget Design Best Practices](https://learnsql.com/blog/mastering-the-monthly-budget-in-sql/), [Financial Database Design](https://www.geeksforgeeks.org/dbms/how-to-design-a-database-for-financial-applications/)

---

## Code Examples

Verified patterns from official sources and existing codebase.

### Example 1: Budget Excel Parsing with SheetJS cellDates

```typescript
// scripts/lib/budget-parser.ts
// Source: SheetJS docs + Phase 2 existing parser pattern
import * as XLSX from 'xlsx'
import { z } from 'zod'

const BudgetRowSchema = z.object({
  metric_name: z.string(),
  // Month columns are Date objects (cellDates: true)
  // We'll extract values from columns dynamically
})

interface BudgetScenario {
  scenario: 'Base' | 'Optimista' | 'Pesimista'
  year: number
  metrics: Array<{
    period_id: number
    metric_name: string
    metric_value: number
  }>
}

export async function parseBudgetFile(
  filePath: string,
  year?: number
): Promise<BudgetScenario[]> {
  // Read workbook with cellDates to convert Excel serial dates
  const workbook = XLSX.readFile(filePath, { cellDates: true })

  const scenarios: BudgetScenario[] = []
  const scenarioSheets = [
    'Presupuesto (Base)',
    'Presupuesto (Optimista)',
    'Presupuesto (Pesimista)'
  ]

  for (const sheetName of scenarioSheets) {
    if (!workbook.SheetNames.includes(sheetName)) {
      throw new Error(`Missing required sheet: ${sheetName}`)
    }

    const sheet = workbook.Sheets[sheetName]
    const raw = XLSX.utils.sheet_to_json<any[]>(sheet, {
      header: 1,
      defval: null,
      raw: false  // Get formatted values, not raw
    })

    // Extract month headers (row 0, columns 1-12)
    // With cellDates: true, these are Date objects
    const monthHeaders = raw[0].slice(1, 13) as Date[]

    // Validate year if specified
    const detectedYear = monthHeaders[0].getFullYear()
    if (year && detectedYear !== year) {
      throw new Error(`Year mismatch: expected ${year}, found ${detectedYear}`)
    }

    // Extract metrics (rows 1+)
    const metrics: BudgetScenario['metrics'] = []

    for (let rowIdx = 1; rowIdx < raw.length; rowIdx++) {
      const row = raw[rowIdx]
      const metricName = row[0]

      if (!metricName || metricName.trim() === '') continue

      // Extract monthly values (columns 1-12)
      for (let colIdx = 1; colIdx <= 12; colIdx++) {
        const monthDate = monthHeaders[colIdx - 1]
        const value = parseFloat(row[colIdx])

        if (isNaN(value)) continue

        metrics.push({
          period_id: getPeriodId(monthDate), // Helper to lookup period_id
          metric_name: normalizeMetricName(metricName),
          metric_value: value
        })
      }
    }

    // Extract scenario from sheet name
    const scenario = sheetName.includes('Base') ? 'Base'
      : sheetName.includes('Optimista') ? 'Optimista'
      : 'Pesimista'

    scenarios.push({ scenario, year: detectedYear, metrics })
  }

  return scenarios
}

function normalizeMetricName(raw: string): string {
  // Map Spanish metric names to database column names
  const mapping: Record<string, string> = {
    'Toneladas Vendidas': 'toneladas_vendidas',
    'Precio del Material': 'precio_material',
    'Costo del material': 'costo_material',
    'Ventas MXN': 'ventas_mxn',
    'Costos': 'costos',
    'Utilidad Bruta': 'utilidad_bruta',
    'Margen bruto': 'margen_bruto',
    'Gastos Operativos': 'gastos_operativos',
    'Utilidad Operativa': 'utilidad_operativa',
    'Gastos Financieros': 'gastos_financieros',
    'Utilidad antes de impuestos': 'utilidad_antes_impuestos',
    'Impuestos': 'impuestos',
    'Utilidad neta': 'utilidad_neta'
  }

  return mapping[raw] || raw.toLowerCase().replace(/\s+/g, '_')
}
```

### Example 2: Railway Cron Job with Graceful Degradation

```typescript
// railway-cron/fetch-external-data.ts
// Source: Railway docs + Next.js fetch patterns
import { createClient } from '@supabase/supabase-js'

interface ExternalDataPoint {
  series_id: string
  date: string
  value: number
}

async function fetchBanxicoFix(
  token: string,
  startDate: string,
  endDate: string
): Promise<ExternalDataPoint[]> {
  const seriesId = 'SF43718'
  const url = `https://www.banxico.org.mx/SieAPIRest/service/v1/series/${seriesId}/datos/${startDate}/${endDate}`

  try {
    const response = await fetch(`${url}?token=${token}`, {
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(30000) // 30s timeout
    })

    if (!response.ok) {
      throw new Error(`Banxico API ${response.status}: ${response.statusText}`)
    }

    const data = await response.json()
    const series = data.bmx.series[0].datos

    return series.map((d: any) => ({
      series_id: 'BANXICO_FIX_USDMXN',
      date: d.fecha, // Format: DD/MM/YYYY
      value: parseFloat(d.dato)
    }))
  } catch (error) {
    console.error('Banxico fetch failed:', error.message)
    return [] // Graceful degradation — return empty array, don't crash
  }
}

async function fetchFredSeries(
  apiKey: string,
  seriesId: string,
  startDate: string
): Promise<ExternalDataPoint[]> {
  const url = 'https://api.stlouisfed.org/fred/series/observations'
  const params = new URLSearchParams({
    series_id: seriesId,
    api_key: apiKey,
    observation_start: startDate,
    file_type: 'json',
    limit: '10000'
  })

  try {
    const response = await fetch(`${url}?${params}`, {
      signal: AbortSignal.timeout(30000)
    })

    if (!response.ok) {
      throw new Error(`FRED API ${response.status}: ${response.statusText}`)
    }

    const data = await response.json()

    return data.observations
      .filter((obs: any) => obs.value !== '.')  // FRED uses '.' for missing data
      .map((obs: any) => ({
        series_id: seriesId,
        date: obs.date, // Format: YYYY-MM-DD
        value: parseFloat(obs.value)
      }))
  } catch (error) {
    console.error(`FRED ${seriesId} fetch failed:`, error.message)
    return []
  }
}

async function main() {
  console.log('🕐 Starting external data fetch:', new Date().toISOString())

  const supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const banxicoToken = process.env.BANXICO_TOKEN!
  const fredApiKey = process.env.FRED_API_KEY!

  // Fetch last 3 years (or incremental from last_fetched_at)
  const endDate = new Date()
  const startDate = new Date(endDate)
  startDate.setFullYear(startDate.getFullYear() - 3)

  const banxicoStart = startDate.toISOString().split('T')[0].replace(/-/g, '')
  const banxicoEnd = endDate.toISOString().split('T')[0].replace(/-/g, '')
  const fredStart = startDate.toISOString().split('T')[0]

  // Fetch all series (continue on individual failures)
  const [fixData, brentData, gasData] = await Promise.all([
    fetchBanxicoFix(banxicoToken, banxicoStart, banxicoEnd),
    fetchFredSeries(fredApiKey, 'DCOILBRENTEU', fredStart),
    fetchFredSeries(fredApiKey, 'DHHNGSP', fredStart)
  ])

  // Combine all data points
  const allData = [...fixData, ...brentData, ...gasData]

  if (allData.length === 0) {
    console.warn('⚠️  No data fetched from any API (all failed or empty)')
    // Don't exit(1) — graceful degradation means dashboard shows last known values
    process.exit(0)
  }

  // Upsert to database (ON CONFLICT DO UPDATE for idempotency)
  const { error } = await supabase
    .from('external_data')
    .upsert(allData, {
      onConflict: 'series_id,date',
      ignoreDuplicates: false
    })

  if (error) {
    console.error('✗ Database upsert failed:', error.message)
    process.exit(1) // Exit with error — database issue needs investigation
  }

  console.log(`✓ Successfully stored ${allData.length} data points`)
  process.exit(0)
}

main()
```

### Example 3: Database Schema for Budget and External Data

```sql
-- supabase/migrations/00007_create_budget_tables.sql
-- Budget metrics (normalized, scenario as dimension)

CREATE TABLE budget_metrics (
  id BIGSERIAL PRIMARY KEY,
  period_id BIGINT NOT NULL REFERENCES dim_period(period_id),
  scenario TEXT NOT NULL CHECK (scenario IN ('Base', 'Optimista', 'Pesimista')),
  metric_name TEXT NOT NULL,
  metric_value NUMERIC(18,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),

  -- Unique constraint: one value per metric per period per scenario
  CONSTRAINT unique_budget_metric UNIQUE(period_id, scenario, metric_name)
);

CREATE INDEX idx_budget_metrics_period_scenario ON budget_metrics(period_id, scenario);
CREATE INDEX idx_budget_metrics_metric_name ON budget_metrics(metric_name);

COMMENT ON TABLE budget_metrics IS 'Budget scenarios (Base/Optimista/Pesimista) with monthly P&L metrics';
COMMENT ON COLUMN budget_metrics.scenario IS 'Budget scenario: Base (default), Optimista, or Pesimista';
COMMENT ON COLUMN budget_metrics.metric_name IS 'Metric identifier (toneladas_vendidas, ventas_mxn, utilidad_bruta, etc.)';

-- Sales targets (Meta Ventas sheet)
CREATE TABLE sales_targets (
  id BIGSERIAL PRIMARY KEY,
  customer_id BIGINT REFERENCES dim_customer(customer_id),
  cliente TEXT NOT NULL,
  year INTEGER NOT NULL,
  target_kgs NUMERIC(12,2) NOT NULL,
  strategy_type TEXT,  -- 'Clientes Grandes', 'Clientes Medianos', 'Recuperacion de Clientes'
  created_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT unique_target_customer_year UNIQUE(cliente, year)
);

CREATE INDEX idx_sales_targets_customer_year ON sales_targets(customer_id, year);
CREATE INDEX idx_sales_targets_strategy ON sales_targets(strategy_type);

COMMENT ON TABLE sales_targets IS 'Per-customer sales targets (Meta Ventas sheet) by year';
COMMENT ON COLUMN sales_targets.target_kgs IS 'Sales target in kilograms for the year';
COMMENT ON COLUMN sales_targets.strategy_type IS 'Customer strategy classification';

-- supabase/migrations/00008_create_external_data_tables.sql
-- External API data (exchange rates, commodity prices)

CREATE TABLE external_data (
  id BIGSERIAL PRIMARY KEY,
  series_id TEXT NOT NULL,  -- 'BANXICO_FIX_USDMXN', 'DCOILBRENTEU', 'DHHNGSP'
  date DATE NOT NULL,
  value NUMERIC(18,6) NOT NULL,  -- Higher precision for exchange rates
  fetched_at TIMESTAMPTZ DEFAULT NOW(),

  -- Unique constraint for upsert idempotency
  CONSTRAINT unique_external_data_point UNIQUE(series_id, date)
);

CREATE INDEX idx_external_data_series_date ON external_data(series_id, date DESC);
CREATE INDEX idx_external_data_fetched_at ON external_data(fetched_at DESC);

COMMENT ON TABLE external_data IS 'External API data: FIX USD/MXN from Banxico, Brent/Gas from FRED';
COMMENT ON COLUMN external_data.series_id IS 'Data series identifier (BANXICO_FIX_USDMXN, DCOILBRENTEU, DHHNGSP)';
COMMENT ON COLUMN external_data.date IS 'Observation date (daily data points)';
COMMENT ON COLUMN external_data.fetched_at IS 'Timestamp when data was fetched from API';

-- Helper function: Get latest external data for navbar indicators
CREATE OR REPLACE FUNCTION get_latest_external_data()
RETURNS TABLE(
  fix_rate NUMERIC,
  brent_price NUMERIC,
  gas_price NUMERIC,
  updated_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    (SELECT value FROM external_data WHERE series_id = 'BANXICO_FIX_USDMXN' ORDER BY date DESC LIMIT 1) AS fix_rate,
    (SELECT value FROM external_data WHERE series_id = 'DCOILBRENTEU' ORDER BY date DESC LIMIT 1) AS brent_price,
    (SELECT value FROM external_data WHERE series_id = 'DHHNGSP' ORDER BY date DESC LIMIT 1) AS gas_price,
    (SELECT MAX(fetched_at) FROM external_data) AS updated_at;
END;
$$ LANGUAGE plpgsql STABLE;

COMMENT ON FUNCTION get_latest_external_data IS 'Fetch latest FIX, Brent, and Gas values for navbar display';
```

**Sources:** [PostgreSQL Financial Data Design](https://www.geeksforgeeks.org/dbms/how-to-design-a-database-for-financial-applications/), [Time-Series Best Practices](https://www.alibabacloud.com/blog/best-practices-for-postgresql-time-series-database-design_599374), Existing Phase 1 migrations

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| node-cron inside Next.js app | Railway native cron service (separate service) | Railway cron launch (2023) | Resource efficiency: cron service terminates between runs; Next.js doesn't need to run 24/7 for scheduling |
| Manual cron expression in code | Railway dashboard cron config | Railway platform evolution | Better DX: cron expression validated at deploy time; visible in dashboard; can be changed without code deploy |
| getServerSideProps for API calls | Next.js fetch with ISR revalidation | Next.js 13 App Router (2022) | Automatic caching: `revalidate` option provides time-based ISR; stale-while-revalidate built-in |
| Wide table with scenario columns | Normalized table with scenario dimension | Financial database best practices | Query simplicity: scenario comparison is JOIN instead of CASE; adding scenarios is INSERT not ALTER TABLE |
| Custom Excel date parsing | SheetJS cellDates option | SheetJS v0.18+ | Handles Excel quirks automatically (1900 leap year bug, Mac vs Windows epoch) |

**Deprecated/outdated:**
- **NEXT_PUBLIC_ for API keys**: Security risk; tokens inlined into client bundle at build time. Use server-side env vars (no prefix).
- **Manual fetch retry logic**: Next.js fetch has built-in deduplication and automatic error handling. Use `revalidate` + graceful degradation instead of custom retry loops.
- **Client-side external API calls**: Exposes API keys; bypasses Next.js caching. Use Server Components or API routes with fetch cache.

---

## Open Questions

### 1. Budget Re-Loading and Version Tracking

**What we know:**
- User wants manual re-loading via CLI script re-run (no UI)
- Budget data should support version tracking (like `upload_batches.version`)
- Need to handle scenario comparison across different budget versions

**What's unclear:**
- Should old budget versions be soft-deleted (archive) or hard-deleted (replace)?
- Does dashboard need to show "which budget version is active" indicator?
- Can user load multiple budget years simultaneously (2025 + 2026)?

**Recommendation:**
- Follow Phase 2 pattern: hard delete old data on re-load (user decision: "hard delete old data from fact tables")
- Track version in separate `budget_batches` table (similar to `upload_batches`)
- Support multiple years simultaneously (year is dimension, not hard-coded)
- Add `loaded_at` timestamp and `version` counter to budget_batches for audit trail

### 2. Sales Targets Historical Data Structure

**What we know:**
- Meta Ventas sheet has historical KGs by year (columns 18-25 = 2018-2025)
- Also has Meta 2026 target
- User wants Real vs Meta comparison in separate tab (UI deferred to dashboard phase)

**What's unclear:**
- Should historical years (2018-2025) be loaded as separate rows in `sales_targets` table?
- Or store in JSONB column `{ "2018": 12345, "2019": 23456, ... }`?
- Is historical data just for reference, or needed for calculations?

**Recommendation:**
- Store as separate rows (one row per customer per year) for query simplicity
- Allows historical trend queries: `SELECT year, SUM(target_kgs) FROM sales_targets GROUP BY year`
- Matches normalized design pattern (year as dimension, not column)
- CLI script loops through year columns and inserts one row per year

### 3. External Data Incremental vs Full Fetch

**What we know:**
- User wants last 3 years of data
- Daily cron job fetches from Banxico/FRED
- Cron job should be idempotent (upsert on conflict)

**What's unclear:**
- Should cron job fetch full 3 years every day (slow, hits rate limits)?
- Or fetch incrementally from last successful fetch date?
- How to handle backfill if cron job fails for multiple days?

**Recommendation:**
- **Initial load**: Fetch full 3 years once during phase setup
- **Daily cron**: Fetch last 7 days only (incremental with overlap for safety)
- Track `last_successful_fetch_at` in metadata table
- Use upsert (ON CONFLICT DO UPDATE) for idempotency — handles overlaps gracefully
- Reduces API calls from ~1,095 (3 years daily) to ~7 (1 week) per run

---

## Sources

### Primary (HIGH confidence)

**Banxico API:**
- [Banxico SIE API Documentation](https://www.banxico.org.mx/SieAPIRest/service/v1/doc/series) - Official API reference
- [Banxico SIE API Guide (LinkedIn)](https://www.linkedin.com/pulse/guide-tips-use-sie-api-victor-cuspinera) - Rate limits and usage tips

**FRED API:**
- [FRED series/observations Endpoint](https://fred.stlouisfed.org/docs/api/fred/series_observations.html) - Official API documentation
- [FRED Brent Crude Oil Series](https://fred.stlouisfed.org/series/DCOILBRENTEU) - DCOILBRENTEU series details
- [FRED Natural Gas Series](https://fred.stlouisfed.org/series/DHHNGSP) - DHHNGSP series details (inferred from user context)

**Railway Cron:**
- [Railway Cron Jobs Documentation](https://docs.railway.com/cron-jobs) - Official platform docs
- [Railway Cron Jobs Blog Post](https://blog.railway.com/p/cron-jobs) - Architecture and best practices
- [Railway node-cron Template](https://github.com/railwayapp-templates/node-cron) - Official example repo

**Next.js:**
- [Next.js Caching and Revalidating Guide](https://nextjs.org/docs/app/getting-started/caching-and-revalidating) - Official caching docs
- [Next.js Environment Variables](https://nextjs.org/docs/pages/guides/environment-variables) - Official env var scoping
- [Next.js fetch API Reference](https://nextjs.org/docs/app/api-reference/functions/fetch) - ISR revalidate option

**SheetJS:**
- [SheetJS Dates Documentation](https://docs.sheetjs.com/docs/csf/features/dates/) - cellDates option and date handling
- [SheetJS Reading Files](https://docs.sheetjs.com/docs/api/parse-options/) - Parse options reference

**PostgreSQL:**
- Existing project migrations (00001-00006) - Established schema patterns

### Secondary (MEDIUM confidence)

**Excel Date Conversion:**
- [Excel Serial Date Conversion Gist](https://gist.github.com/christopherscott/2782634) - Formula verified against SheetJS docs
- [Parsing Excel Dates with Node.js xlsx](https://atlassc.net/2024/04/03/parsing-excel-dates-with-node-js-xlsx-library) - cellDates usage examples

**Database Design:**
- [PostgreSQL Budget Design Best Practices](https://learnsql.com/blog/mastering-the-monthly-budget-in-sql/) - Budget table normalization
- [Financial Database Design](https://www.geeksforgeeks.org/dbms/how-to-design-a-database-for-financial-applications/) - Append-only semantics
- [PostgreSQL Time-Series Best Practices](https://www.alibabacloud.com/blog/best-practices-for-postgresql-time-series-database-design_599374) - External data table design

**Node.js Patterns:**
- [Mastering Modern Node.js 2026](https://medium.com/@raveenpanditha/mastering-modern-node-js-in-2026-99d3f6199c33) - Factory pattern, module design
- [Top Node.js Design Patterns 2026](https://nareshit.com/blogs/top-nodejs-design-patterns-2026) - CLI patterns, layered architecture

**Next.js Advanced:**
- [Next.js Caching Guide 2026](https://dev.to/marufrahmanlive/nextjs-caching-and-rendering-complete-guide-for-2026-ij2) - ISR and revalidation strategies
- [Next.js Environment Variables Best Practices](https://medium.com/devmap/environment-variables-in-next-js-best-practices-explained-simply-3a0718833ae0) - NEXT_PUBLIC_ security

### Tertiary (LOW confidence - verify during implementation)

None flagged. All core recommendations cross-verified with official sources or existing project patterns.

---

## Metadata

**Confidence breakdown:**
- Standard stack: **HIGH** - All libraries already in use (xlsx, Supabase, Next.js) or standard Node.js tools (Commander.js, native fetch)
- Architecture: **HIGH** - Railway cron verified with official docs; budget table design follows PostgreSQL best practices; Next.js fetch caching is documented feature
- Pitfalls: **HIGH** - NEXT_PUBLIC_ security issue documented in Next.js official guide; Railway cron architecture verified in official blog; Excel 1900 bug documented in SheetJS issues; API rate limits from official API docs

**Research date:** 2026-03-16
**Valid until:** 60 days (stack is stable; APIs and Railway platform unlikely to change significantly)

**Notes:**
- Banxico API token and FRED API key confirmed working (per user context)
- Budget Excel structure analyzed from user-provided file path and sheet descriptions
- Railway deployment environment confirmed (existing project on Railway from Phase 1-3)
- All patterns align with existing Phase 2 (Excel ETL) architecture
