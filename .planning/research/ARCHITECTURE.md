# Architecture Integration: Railway Deployment & Macro Trends

**Domain:** Production deployment and macroeconomic visualization for existing financial dashboard
**Researched:** 2026-03-22
**Confidence:** HIGH

## Integration Overview

This milestone adds **two distinct capabilities** to existing Next.js + Supabase + Recharts architecture:

1. **Production deployment to Railway** — Make dashboard accessible via public URL
2. **Macroeconomic trend visualization** — Historical charts for FIX USD/MXN, Brent, Gas prices

Both integrate with existing infrastructure without requiring architectural changes.

```
┌────────────────────────────────────────────────────────────────────────┐
│                    EXISTING ARCHITECTURE (v1.0)                         │
├────────────────────────────────────────────────────────────────────────┤
│  Next.js 14 App Router (src/app/)                                      │
│  ├─ Server Components for data fetching                                │
│  ├─ Server Actions for mutations                                       │
│  ├─ Client Components for interactivity (Recharts)                     │
│  └─ Supabase client via createClient() helpers                         │
│                                                                         │
│  Supabase PostgreSQL                                                   │
│  ├─ Granular tables (trial_balance, sales_transactions, etc.)          │
│  ├─ Dimension tables (dim_period, dim_client, etc.)                    │
│  └─ external_data table (series_id, date, value) ← ALREADY EXISTS      │
│                                                                         │
│  Railway Cron Service (railway-cron/ directory) ← ALREADY EXISTS       │
│  └─ fetch-external-data.ts (Banxico FIX, FRED Brent, FRED Gas)         │
└────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────────────┐
│                   NEW: v1.1 INTEGRATION POINTS                          │
├────────────────────────────────────────────────────────────────────────┤
│  [1] Railway Deployment Configuration                                   │
│      ├─ next.config.ts: Add output: "standalone"                       │
│      ├─ package.json: Update start script                              │
│      ├─ Railway service: Link GitHub repo, set env vars                │
│      └─ Railway cron service: Deploy railway-cron/ as separate service │
│                                                                         │
│  [2] Macroeconomic Trend Components (NEW)                              │
│      ├─ MacroTrendChart component (reuses TrendSection pattern)        │
│      ├─ fetchMacroTrendData() server function                          │
│      ├─ Add to /dashboard page (existing)                              │
│      └─ Add to /report page (existing, printable)                      │
└────────────────────────────────────────────────────────────────────────┘
```

## Integration Point 1: Railway Deployment

### What Changes

**MODIFIED FILES:**
- `next.config.ts` — Add `output: "standalone"` for self-hosted deployment
- `package.json` — Update start script to `"start": "node .next/standalone/server.js"`
- `.env.local` — Document environment variables (used as Railway reference)

**NEW FILES:**
- `railway.toml` (optional) — Railway service configuration if custom build needed
- `.railwayignore` (optional) — Exclude dev files from deployment

**NO CHANGES NEEDED:**
- Existing codebase works as-is (Next.js 14 App Router fully Railway-compatible)
- Supabase connection already uses env vars (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY)
- Server Actions already work in production environment

### Deployment Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                        RAILWAY PLATFORM                           │
├──────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  Service 1: Next.js App (Main Dashboard)                   │  │
│  │  ├─ GitHub repo: main branch auto-deploy                   │  │
│  │  ├─ Build: npm install && npm run build                    │  │
│  │  ├─ Start: node .next/standalone/server.js                 │  │
│  │  ├─ Domain: immermex-dashboard.up.railway.app (generated)  │  │
│  │  └─ Env vars: NEXT_PUBLIC_SUPABASE_URL,                    │  │
│  │               NEXT_PUBLIC_SUPABASE_ANON_KEY                 │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │  Service 2: Cron Job (External Data Fetcher)               │  │
│  │  ├─ Root directory: railway-cron/                          │  │
│  │  ├─ Schedule: 0 6 * * * (6am UTC daily)                    │  │
│  │  ├─ Start: npm start (runs fetch-external-data.ts)         │  │
│  │  └─ Env vars: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,     │  │
│  │               BANXICO_TOKEN, FRED_API_KEY                   │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                   │
└──────────────────────────────────────────────────────────────────┘
                              ↓ connects to
┌──────────────────────────────────────────────────────────────────┐
│                    SUPABASE (EXTERNAL)                            │
│  ├─ PostgreSQL (all tables including external_data)              │
│  ├─ Storage (uploaded Excel files)                               │
│  └─ Auth (future multi-user)                                     │
└──────────────────────────────────────────────────────────────────┘
```

### Railway Environment Variables Configuration

**Service 1: Next.js App**
```bash
# Public variables (safe in client bundle)
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...

# Server-only variables (optional for future)
# NODE_ENV=production (Railway sets automatically)
```

**Service 2: Cron Job**
```bash
# Database access
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc... # Service role, NOT anon key

# API credentials
BANXICO_TOKEN=xxxxxxxxxxxxxxxxxxxxx
FRED_API_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Execution mode
BACKFILL=false  # true for initial 3-year backfill, false for daily 7-day updates
```

### Build & Deploy Process

**GitHub Integration (Recommended):**
```
[Push to main branch]
    ↓
[Railway webhook triggers]
    ↓
[Railway clones repo]
    ↓
[npm install]
    ↓
[npm run build] → Creates .next/standalone/
    ↓
[Railway starts: node .next/standalone/server.js]
    ↓
[Health check: GET /]
    ↓
[Generate domain or map custom domain]
    ↓
[Live at https://immermex-dashboard.up.railway.app]
```

**Cron Service Deployment:**
```
[Create second Railway service]
    ↓
[Set root directory: railway-cron]
    ↓
[Set cron schedule: 0 6 * * *]
    ↓
[Set env vars: SUPABASE_*, BANXICO_TOKEN, FRED_API_KEY]
    ↓
[Railway runs npm start daily at 6am UTC]
    ↓
[Script fetches data → upserts to external_data → exits]
```

### Configuration Requirements

**next.config.ts:**
```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",  // ← NEW: Required for Railway deployment
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb'  // ← EXISTING: Keep for Excel uploads
    }
  }
};

export default nextConfig;
```

**package.json:**
```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "node .next/standalone/server.js",  // ← MODIFIED: Was "next start"
    "lint": "next lint"
  }
}
```

**railway.toml (optional, only if custom build needed):**
```toml
[build]
builder = "NIXPACKS"

[deploy]
startCommand = "node .next/standalone/server.js"
healthcheckPath = "/"
healthcheckTimeout = 100
```

### Railway Cron Service Configuration

**Existing Structure (No Code Changes Needed):**
```
railway-cron/
├── package.json          # ← Scripts already correct
├── tsconfig.json         # ← TypeScript config
├── .env.example          # ← Template for env vars
└── fetch-external-data.ts # ← Cron job script (ALREADY EXISTS)
```

**Cron Schedule Format:**
```
# Standard Unix crontab format (UTC timezone)
# minute hour day_of_month month day_of_week

0 6 * * *    # Daily at 6am UTC (1am Mexico City in winter, midnight in summer)
0 */6 * * *  # Every 6 hours
0 0 * * 1    # Weekly on Monday at midnight UTC
```

**Railway Cron Limitations:**
- Minimum interval: 5 minutes
- Timezone: UTC only (adjust schedule for local time)
- Execution not guaranteed to the minute (may vary by several minutes)
- If previous execution still running, new execution is skipped

### Data Flow: External Data Integration

```
┌─────────────────────────────────────────────────────────────────┐
│  EXISTING DATA FLOW (Already Implemented)                        │
└─────────────────────────────────────────────────────────────────┘

[Railway Cron: 6am UTC daily]
    ↓
[fetch-external-data.ts executes]
    ↓
[Parallel API calls]
    ├─ Banxico API → FIX USD/MXN (SF43718)
    ├─ FRED API → Brent Crude (DCOILBRENTEU)
    └─ FRED API → Natural Gas (DHHNGSP)
    ↓
[Parse responses → transform to {series_id, date, value}[]]
    ↓
[Supabase upsert to external_data table]
    ├─ ON CONFLICT (series_id, date) DO UPDATE
    └─ Idempotent: safe to rerun
    ↓
[Script exits (status 0)]

┌─────────────────────────────────────────────────────────────────┐
│  EXISTING UI INTEGRATION (Navbar Indicators)                     │
└─────────────────────────────────────────────────────────────────┘

[User loads dashboard page]
    ↓
[SidebarNav component renders]
    ↓
[ExternalDataIndicators component (client)]
    ├─ useEffect: fetch('/api/external-data')
    └─ API route: /api/external-data/route.ts
        ├─ Server Action queries: get_latest_external_data RPC
        └─ Returns: {fix_rate, brent_price, gas_price, updated_at}
    ↓
[Display in navbar footer: FIX • Brent • Gas]
```

**Key Point:** Data fetching infrastructure **already exists**. This milestone only adds **historical trend visualization**.

## Integration Point 2: Macroeconomic Trend Visualization

### What's New

**NEW COMPONENTS:**
- `MacroTrendChart.tsx` — Multi-series line chart for historical trends
- `fetchMacroTrendData()` — Server function to query external_data table

**MODIFIED PAGES:**
- `/dashboard/page.tsx` — Add MacroTrendChart section
- `/report/page.tsx` — Add macro trends to printable report

**DATA SOURCE:**
- `external_data` table — **Already populated by railway-cron service**
- Columns: `series_id`, `date`, `value`, `fetched_at`
- Series IDs: `BANXICO_FIX_USDMXN`, `DCOILBRENTEU`, `DHHNGSP`

### Component Architecture

**Pattern: Reuse Existing TrendSection Structure**

The app already has `TrendSection` component (src/app/sales/components/TrendSection.tsx) that handles:
- Multi-series line charts with Recharts
- Flexible data structure (configurable series)
- Responsive container
- Formatted tooltips
- Spanish month labels

**Comparison:**

| Feature | Existing TrendSection | New MacroTrendChart |
|---------|----------------------|---------------------|
| Chart type | AreaChart + Line | LineChart (no area fill needed) |
| Data source | Sales/P&L monthly aggregates | external_data table time series |
| Series config | Hardcoded (actual, budget) or prop-based | Prop-based (FIX, Brent, Gas) |
| X-axis | Month names (Ene, Feb, Mar) | Date strings (formatted) |
| Y-axis | Currency/percentage/number | Currency/number (different scales) |
| Tooltip | Shared formatters | Shared formatters (reuse) |

**Design Decision:** Create `MacroTrendChart` as specialized variant rather than extending TrendSection because:
1. Different data shape (date-based vs month-based)
2. Different axis requirements (dual Y-axis for different scales)
3. Print-specific layout needs (horizontal timeline for report page)

### New Component Structure

**src/lib/macro/data-fetching.ts (NEW)**
```typescript
import 'server-only'
import { createClient } from '@/lib/supabase/server'

export interface MacroDataPoint {
  date: string
  fix_rate: number | null
  brent_price: number | null
  gas_price: number | null
}

/**
 * Fetch historical macroeconomic data for trend visualization
 * @param startDate ISO date string (YYYY-MM-DD)
 * @param endDate ISO date string (YYYY-MM-DD)
 */
export async function fetchMacroTrendData(
  startDate: string,
  endDate: string
): Promise<MacroDataPoint[]> {
  const supabase = await createClient()

  // Query all three series in parallel
  const [fixData, brentData, gasData] = await Promise.all([
    supabase
      .from('external_data')
      .select('date, value')
      .eq('series_id', 'BANXICO_FIX_USDMXN')
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true }),

    supabase
      .from('external_data')
      .select('date, value')
      .eq('series_id', 'DCOILBRENTEU')
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true }),

    supabase
      .from('external_data')
      .select('date, value')
      .eq('series_id', 'DHHNGSP')
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true })
  ])

  // Combine into single timeline (outer join on date)
  const dateMap = new Map<string, MacroDataPoint>()

  fixData.data?.forEach(d => {
    dateMap.set(d.date, { date: d.date, fix_rate: d.value, brent_price: null, gas_price: null })
  })

  brentData.data?.forEach(d => {
    const existing = dateMap.get(d.date)
    if (existing) {
      existing.brent_price = d.value
    } else {
      dateMap.set(d.date, { date: d.date, fix_rate: null, brent_price: d.value, gas_price: null })
    }
  })

  gasData.data?.forEach(d => {
    const existing = dateMap.get(d.date)
    if (existing) {
      existing.gas_price = d.value
    } else {
      dateMap.set(d.date, { date: d.date, fix_rate: null, brent_price: null, gas_price: d.value })
    }
  })

  return Array.from(dateMap.values()).sort((a, b) => a.date.localeCompare(b.date))
}
```

**src/components/charts/MacroTrendChart.tsx (NEW)**
```typescript
'use client'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { CHART_COLORS } from '@/lib/charts/colors'
import { formatCurrency, formatNumber } from '@/lib/charts/formatters'
import type { MacroDataPoint } from '@/lib/macro/data-fetching'

interface MacroTrendChartProps {
  data: MacroDataPoint[]
  title?: string
  height?: number
}

export function MacroTrendChart({ data, title, height = 400 }: MacroTrendChartProps) {
  // Format date for display (YYYY-MM-DD → MMM YYYY)
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('es-MX', { month: 'short', year: 'numeric' })
  }

  // Transform data for Recharts
  const chartData = data.map(d => ({
    date: formatDate(d.date),
    'FIX USD/MXN': d.fix_rate,
    'Brent (USD/bbl)': d.brent_price,
    'Gas (USD/MMBtu)': d.gas_price
  }))

  return (
    <div className="w-full">
      {title && <h3 className="text-lg font-semibold mb-4">{title}</h3>}
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} />
          <XAxis
            dataKey="date"
            tick={{ fill: CHART_COLORS.axis, fontSize: 12 }}
            tickLine={{ stroke: CHART_COLORS.axis }}
            interval="preserveStartEnd"
          />
          <YAxis
            yAxisId="left"
            label={{ value: 'FIX (MXN)', angle: -90, position: 'insideLeft' }}
            tick={{ fill: CHART_COLORS.axis }}
            tickFormatter={(value) => formatCurrency(value, 2)}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            label={{ value: 'Commodities (USD)', angle: 90, position: 'insideRight' }}
            tick={{ fill: CHART_COLORS.axis }}
            tickFormatter={(value) => formatNumber(value)}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
            }}
            formatter={(value: unknown, name: string) => {
              const val = value as number | null
              if (val === null) return 'N/A'
              return name.includes('FIX') ? formatCurrency(val, 2) : formatNumber(val)
            }}
          />
          <Legend wrapperStyle={{ paddingTop: '20px' }} iconType="line" />

          {/* FIX line (left Y-axis) */}
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="FIX USD/MXN"
            stroke={CHART_COLORS.actual}
            strokeWidth={2}
            dot={false}
            connectNulls
          />

          {/* Brent line (right Y-axis) */}
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="Brent (USD/bbl)"
            stroke="#f59e0b"  // amber-500
            strokeWidth={2}
            dot={false}
            connectNulls
          />

          {/* Gas line (right Y-axis) */}
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="Gas (USD/MMBtu)"
            stroke="#8b5cf6"  // violet-500
            strokeWidth={2}
            dot={false}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
```

### Page Integration

**Modified: src/app/dashboard/page.tsx**
```typescript
// EXISTING IMPORTS
import { fetchAvailablePeriods } from '@/lib/kpi/data-fetching'
// ... other existing imports

// NEW IMPORT
import { fetchMacroTrendData } from '@/lib/macro/data-fetching'
import { MacroTrendChart } from '@/components/charts/MacroTrendChart'

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  // ... existing code for period selection, KPIs, etc.

  // NEW: Fetch macro trend data (last 12 months)
  const endDate = new Date().toISOString().split('T')[0]
  const startDate = new Date()
  startDate.setMonth(startDate.getMonth() - 12)
  const macroData = await fetchMacroTrendData(
    startDate.toISOString().split('T')[0],
    endDate
  )

  return (
    <main className="container mx-auto px-4 py-6">
      {/* EXISTING SECTIONS */}
      <PeriodSelector periods={availablePeriods} currentPeriod={currentPeriod} />
      <KPICards data={kpiData} />
      {/* ... other existing sections */}

      {/* NEW SECTION: Macroeconomic Trends */}
      <section className="mt-12">
        <h2 className="text-2xl font-bold mb-6">Tendencias Macroeconómicas</h2>
        <MacroTrendChart
          data={macroData}
          title="Tipo de Cambio y Commodities (Últimos 12 Meses)"
          height={400}
        />
      </section>
    </main>
  )
}
```

**Modified: src/app/report/page.tsx**
```typescript
// EXISTING IMPORTS
import { fetchAvailablePeriods } from '@/lib/kpi/data-fetching'
// ... other existing imports

// NEW IMPORT
import { fetchMacroTrendData } from '@/lib/macro/data-fetching'
import { MacroTrendChart } from '@/components/charts/MacroTrendChart'

export default async function ReportPage({ searchParams }: ReportPageProps) {
  // ... existing code for report sections

  // NEW: Fetch macro trend data (YTD)
  const year = currentPeriod.year
  const startDate = `${year}-01-01`
  const endDate = `${year}-12-31`
  const macroData = await fetchMacroTrendData(startDate, endDate)

  return (
    <main className="container mx-auto px-4 py-6 print:py-0">
      {/* EXISTING SECTIONS */}
      <ReportHeader period={currentPeriod} scenario={scenario} />
      <ReportResultados data={resultadosData} />
      <ReportFlujo data={flujoData} />
      <ReportCapital data={capitalData} />
      <ReportInventario data={inventarioData} />

      {/* NEW SECTION: Print-friendly macro trends */}
      <section className="mt-8 page-break-before print:mt-4">
        <h2 className="text-xl font-bold mb-4">Contexto Macroeconómico {year}</h2>
        <MacroTrendChart
          data={macroData}
          height={300}
        />
      </section>

      <PrintButton />
    </main>
  )
}
```

### Dual Y-Axis Rationale

**Problem:** FIX (18-22 MXN range) and commodities (Brent 60-90 USD, Gas 2-4 USD) have different scales. Single Y-axis makes one series invisible.

**Solution:** Dual Y-axis with:
- Left axis: FIX USD/MXN (MXN currency scale)
- Right axis: Brent & Gas (USD commodity scale)

**Alternative Considered:** Normalize all series to percentage change from baseline. **Rejected** because absolute values are more intuitive for financial analysis.

## Data Flow: Complete Picture

```
┌─────────────────────────────────────────────────────────────────────┐
│  EXTERNAL DATA PIPELINE (Already Implemented)                        │
└─────────────────────────────────────────────────────────────────────┘

[Railway Cron: Daily 6am UTC]
    ↓
[Banxico API + FRED API]
    ↓
[external_data table]
    ├─ BANXICO_FIX_USDMXN: ~365 rows/year
    ├─ DCOILBRENTEU: ~250 rows/year (weekdays only)
    └─ DHHNGSP: ~250 rows/year (weekdays only)

┌─────────────────────────────────────────────────────────────────────┐
│  NEW: MACRO TREND VISUALIZATION                                      │
└─────────────────────────────────────────────────────────────────────┘

[User visits /dashboard or /report]
    ↓
[Server Component page.tsx]
    ↓
[fetchMacroTrendData(startDate, endDate)] ← NEW function
    ├─ Query external_data (series_id, date range)
    ├─ Combine three series on date timeline
    └─ Return MacroDataPoint[]
    ↓
[Pass data as props to MacroTrendChart] ← NEW component
    ↓
[Client Component renders Recharts LineChart]
    ├─ Dual Y-axis (FIX left, commodities right)
    ├─ Three Line series (FIX, Brent, Gas)
    └─ Formatted tooltips
    ↓
[User sees historical trends]
    └─ Print-friendly on /report page

┌─────────────────────────────────────────────────────────────────────┐
│  EXISTING: NAVBAR INDICATORS (Unchanged)                             │
└─────────────────────────────────────────────────────────────────────┘

[SidebarNav → ExternalDataIndicators]
    ↓
[API route: /api/external-data]
    ↓
[RPC: get_latest_external_data()]
    ↓
[Display latest values: FIX • Brent • Gas]
```

## Component Boundaries

| Component | Responsibility | Type | New/Modified |
|-----------|---------------|------|--------------|
| **Railway Next.js Service** | Host dashboard, serve pages, execute Server Actions | Infrastructure | MODIFIED (config only) |
| **Railway Cron Service** | Fetch external data daily, upsert to Supabase | Infrastructure | EXISTING (no changes) |
| **next.config.ts** | Build configuration for standalone deployment | Config | MODIFIED (add output: "standalone") |
| **package.json** | Start script for production server | Config | MODIFIED (update start command) |
| **fetchMacroTrendData()** | Query external_data table, combine series by date | Server Function | NEW |
| **MacroTrendChart** | Render multi-series line chart with dual Y-axis | Client Component | NEW |
| **/dashboard/page.tsx** | Dashboard page with macro trends section | Server Component | MODIFIED (add section) |
| **/report/page.tsx** | Printable report with macro trends | Server Component | MODIFIED (add section) |
| **external_data table** | Store historical macroeconomic time series | Database | EXISTING (already populated) |
| **/api/external-data** | API route for latest macro indicators | API Route | EXISTING (no changes) |
| **ExternalDataIndicators** | Navbar indicators (FIX, Brent, Gas) | Client Component | EXISTING (no changes) |

## Build Order Recommendation

Based on dependencies:

### Phase 1: Railway Deployment Setup
**Why first:** Infrastructure must be live before adding features users can access online.

**Tasks:**
1. Update `next.config.ts` (add `output: "standalone"`)
2. Update `package.json` start script
3. Create Railway account, link GitHub repo
4. Configure Railway service (environment variables)
5. Deploy and verify dashboard loads
6. Deploy railway-cron as separate service (cron schedule)
7. Verify cron job runs and updates external_data

**Validation:** Dashboard accessible via Railway URL, external data updates daily.

**No code changes needed** — only configuration.

### Phase 2: Macro Trend Visualization
**Why second:** Depends on Railway deployment being live and external_data populated.

**Tasks:**
1. Create `src/lib/macro/data-fetching.ts` (fetchMacroTrendData)
2. Create `src/components/charts/MacroTrendChart.tsx`
3. Modify `src/app/dashboard/page.tsx` (add macro section)
4. Modify `src/app/report/page.tsx` (add macro section)
5. Test with real data from production external_data table
6. Verify print layout on /report page

**Validation:** Macro trends visible on dashboard and report, print-friendly layout works.

**Dependencies:** Requires Phase 1 complete (cron populating external_data).

### Phase Ordering Rationale

**Sequential not parallel** because:
- Phase 2 depends on Phase 1 infrastructure (Railway deployment must be live)
- Phase 2 components query external_data table (must be populated by cron)
- Testing Phase 2 requires production environment (local dev may not have historical data)

**Could parallelize:** Component development (Phase 2) while waiting for Railway approval/setup (Phase 1), but final testing requires Phase 1 complete.

## Scalability Considerations

| Scale | Deployment Architecture | Macro Trend Performance |
|-------|------------------------|-------------------------|
| **Current (single user)** | Single Railway service, Railway cron separate. Supabase free tier sufficient. | external_data table: ~1000 rows/year × 3 years = 3K rows. Query time <50ms. Client-side chart render <100ms. No optimization needed. |
| **10 users** | Same architecture. Supabase connection pooling handles concurrent requests. | Add index on (series_id, date) if not exists. Consider caching macro trend data in Next.js (revalidate: 3600) since data updates only daily. |
| **100 users** | Scale Railway service horizontally (Railway auto-scaling). Add CDN (Cloudflare) for static assets. | Macro trend queries unchanged (data size constant). Cache API responses at edge (CDN). Pre-aggregate monthly averages if daily granularity not needed. |
| **1000+ users** | Multiple Railway instances behind load balancer. Separate read replicas for dashboard queries. Edge functions for geographically distributed users. | Serve macro trends from CDN with 1-hour TTL. Pre-compute and cache common date ranges (YTD, last 12 months). Consider materialized view for frequently queried aggregations. |

**Key Insight:** Macro trend data size is **independent of user count** (fixed by calendar time). Scales linearly, not exponentially. Caching is highly effective (data updates once daily).

## Configuration Checklist

### Railway Deployment

**Pre-deployment:**
- [ ] Supabase project URL and anon key obtained
- [ ] Railway account created
- [ ] GitHub repository accessible to Railway
- [ ] Banxico API token obtained (if not already)
- [ ] FRED API key obtained (if not already)

**Service 1 (Next.js App):**
- [ ] `next.config.ts` updated with `output: "standalone"`
- [ ] `package.json` start script updated
- [ ] Railway service created from GitHub repo
- [ ] Environment variables set (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY)
- [ ] Domain generated or custom domain mapped
- [ ] Health check passing (GET /)
- [ ] Dashboard loads and displays data

**Service 2 (Cron Job):**
- [ ] Railway cron service created
- [ ] Root directory set to `railway-cron`
- [ ] Cron schedule configured (e.g., `0 6 * * *`)
- [ ] Environment variables set (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, BANXICO_TOKEN, FRED_API_KEY)
- [ ] Initial run triggered manually (verify success)
- [ ] external_data table populated
- [ ] Scheduled runs executing daily

### Macro Trend Visualization

**Development:**
- [ ] `src/lib/macro/data-fetching.ts` created and tested
- [ ] `src/components/charts/MacroTrendChart.tsx` created
- [ ] Chart renders correctly with sample data
- [ ] Dual Y-axis scales appropriately
- [ ] Date formatting displays correctly (Spanish locale)
- [ ] Tooltips show formatted values

**Integration:**
- [ ] `/dashboard/page.tsx` modified (macro section added)
- [ ] `/report/page.tsx` modified (macro section added)
- [ ] Print layout tested (macro chart fits on page)
- [ ] Chart renders with real production data
- [ ] No performance regression (page load time acceptable)
- [ ] Responsive design works (mobile, tablet, desktop)

## Monitoring & Observability

**Railway Deployment:**
- Railway Dashboard → Service Logs (stdout/stderr from Next.js)
- Railway Dashboard → Metrics (CPU, memory, request count)
- Railway Dashboard → Deployments (build history, rollback capability)

**Cron Job Monitoring:**
- Railway Dashboard → Cron Service Logs (success/failure per execution)
- Check external_data table: `SELECT MAX(fetched_at) FROM external_data GROUP BY series_id`
- Monitor for gaps: If latest fetched_at > 2 days old, cron failing

**Application Monitoring:**
- Next.js build logs (errors during Railway build)
- Supabase Dashboard → Database → Logs (query errors)
- Browser DevTools → Network (API response times)
- Browser DevTools → Console (client-side errors)

**Recommended Alerts:**
- Railway deployment fails (notify via email/Slack)
- Cron job fails 2 consecutive times (external data stale)
- Dashboard page load time > 3 seconds (performance regression)

## Anti-Patterns to Avoid

### Anti-Pattern 1: Deploying Without Standalone Output

**What people do:** Deploy Next.js to Railway without `output: "standalone"` configuration.

**Why it's wrong:**
- Larger deployment size (includes unnecessary dev dependencies)
- Slower cold starts (more files to load)
- Higher memory usage (full node_modules in production)
- Railway may timeout during build

**Do this instead:** Always use `output: "standalone"` for self-hosted deployments:
```typescript
// next.config.ts
const nextConfig: NextConfig = {
  output: "standalone",  // Required for Railway
}
```

### Anti-Pattern 2: Hardcoding Environment Variables

**What people do:** Hardcode Supabase URLs or API keys in code "just for testing."

**Why it's wrong:**
- Secrets leaked to git history (security risk)
- Can't switch environments (dev/staging/prod)
- Railway deployment breaks (env vars not available)

**Do this instead:** Always use environment variables:
```typescript
// ❌ BAD
const supabase = createClient('https://xxxxx.supabase.co', 'eyJhbGc...')

// ✅ GOOD
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)
```

### Anti-Pattern 3: Querying All Historical Data Without Date Range

**What people do:** Query external_data table without date filters "to show all available data."

**Why it's wrong:**
- Transfers unnecessary data (years of daily data)
- Slows page load (large JSON payload)
- Chart becomes unreadable (thousands of data points)
- Wastes Supabase bandwidth quota

**Do this instead:** Always specify date range based on use case:
```typescript
// ❌ BAD: No date filter
const { data } = await supabase.from('external_data').select('*')

// ✅ GOOD: Date range filter
const { data } = await supabase
  .from('external_data')
  .select('date, value')
  .eq('series_id', 'BANXICO_FIX_USDMXN')
  .gte('date', startDate)  // e.g., '2025-01-01'
  .lte('date', endDate)    // e.g., '2025-12-31'
```

### Anti-Pattern 4: Single Y-Axis for Different Scale Series

**What people do:** Plot FIX (18-22 MXN) and Brent (60-90 USD) on same Y-axis scale.

**Why it's wrong:**
- One series appears flat (small variation relative to other series)
- Visual comparison meaningless (different units)
- Users misinterpret correlation

**Do this instead:** Use dual Y-axis for different scale series:
```typescript
<LineChart>
  <YAxis yAxisId="left" label="FIX (MXN)" />
  <YAxis yAxisId="right" orientation="right" label="Commodities (USD)" />
  <Line yAxisId="left" dataKey="FIX USD/MXN" />
  <Line yAxisId="right" dataKey="Brent (USD/bbl)" />
</LineChart>
```

### Anti-Pattern 5: Not Testing Print Layout

**What people do:** Add charts to /report page without testing print preview.

**Why it's wrong:**
- Charts may be cut off across pages
- Colors invisible when printed in grayscale
- Font sizes too small when printed
- Layout breaks in print media query

**Do this instead:** Always test print layout:
```css
/* Add print-specific styles */
@media print {
  .chart-container {
    page-break-inside: avoid;  /* Keep chart on one page */
    height: 250px;             /* Smaller for print */
  }

  .chart-line {
    stroke-width: 2px;         /* Thicker lines for print */
  }
}
```

## Sources

### High Confidence (Official Documentation)

**Railway Deployment:**
- [Deploy a Next.js App | Railway Guides](https://docs.railway.com/guides/nextjs) — Official Next.js deployment guide
- [Cron Jobs | Railway Docs](https://docs.railway.com/reference/cron-jobs) — Official cron job reference
- [Next.js Standalone Output](https://nextjs.org/docs/app/api-reference/next-config-js/output) — Official Next.js standalone mode docs

**Recharts Multi-Series:**
- [Line Chart Has Multi Series | Recharts Examples](https://recharts.github.io/en-US/examples/LineChartHasMultiSeries/) — Official multi-series example
- [Recharts API Reference - LineChart](https://recharts.org/en-US/api/LineChart) — Official LineChart API

**Supabase Integration:**
- [Supabase Client Libraries](https://supabase.com/docs/reference/javascript/introduction) — Official Supabase JS client docs

### Medium Confidence (Community Best Practices)

**Railway Configuration:**
- [Deploy Next.js + Supabase on Railway](https://railway.com/deploy/complete-supabase-nextjs-frontend) — Railway + Supabase template
- [How to set up cron job in railway app](https://www.lamadly.com/articles/how-to-set-up-cron-job-in-railway-app) — Community cron setup guide

**Chart Patterns:**
- [Data Visualisation in React — Part I: Recharts](https://medium.com/swlh/data-visualisation-in-react-part-i-an-introduction-to-recharts-33249e504f50) — Recharts patterns and best practices

---

**Confidence Assessment:**
- Railway deployment: HIGH (official docs comprehensive, Railway platform stable)
- Cron job setup: HIGH (official Railway docs, existing implementation to reference)
- Macro trend visualization: HIGH (reuses existing TrendSection pattern, straightforward Recharts integration)
- Dual Y-axis approach: MEDIUM (standard Recharts feature, but scaling requires testing with real data)

**Open Questions:**
- Optimal date range for dashboard macro trends (12 months? YTD? configurable?)
- Print layout for /report page (landscape orientation? page breaks?)
- Cron schedule timezone conversion (UTC → Mexico City, DST handling?)

---

*Architecture integration research for: Immermex v1.1 Production & Macro Trends*
*Researched: 2026-03-22*
