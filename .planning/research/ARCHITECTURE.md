# Architecture Research

**Domain:** Financial dashboard with Excel ETL pipeline
**Researched:** 2026-03-15
**Confidence:** HIGH

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         PRESENTATION LAYER                           │
├─────────────────────────────────────────────────────────────────────┤
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐            │
│  │ Dashboard│  │  Upload  │  │ Financial│  │  Admin   │            │
│  │  Pages   │  │   UI     │  │  Charts  │  │  Panel   │            │
│  │(Server)  │  │(Client)  │  │(Client)  │  │(Server)  │            │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘            │
│       │             │             │             │                   │
├───────┴─────────────┴─────────────┴─────────────┴───────────────────┤
│                      BUSINESS LOGIC LAYER                            │
├─────────────────────────────────────────────────────────────────────┤
│  ┌────────────────────────────────────────────────────────────┐     │
│  │              ETL Pipeline Controller                        │     │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │     │
│  │  │ Extract  │→ │Validate  │→ │Transform │→ │  Load    │   │     │
│  │  │  Parser  │  │ Engine   │  │  Engine  │  │  Engine  │   │     │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │     │
│  └────────────────────────────────────────────────────────────┘     │
│  ┌────────────────────────────────────────────────────────────┐     │
│  │              Dashboard Query Service                        │     │
│  │  (Server Actions & Data Fetching)                          │     │
│  └────────────────────────────────────────────────────────────┘     │
│  ┌────────────────────────────────────────────────────────────┐     │
│  │           External API Integration Service                  │     │
│  │  (Banxico API Client with Rate Limiting)                   │     │
│  └────────────────────────────────────────────────────────────┘     │
├─────────────────────────────────────────────────────────────────────┤
│                         DATA LAYER                                   │
├─────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │   Supabase   │  │   Supabase   │  │   Supabase   │              │
│  │  PostgreSQL  │  │   Storage    │  │     Auth     │              │
│  │              │  │              │  │              │              │
│  │ • Control    │  │ • File       │  │ • Single     │              │
│  │   Tables     │  │   Buckets    │  │   User       │              │
│  │ • Granular   │  │ • Version    │  │ • RLS        │              │
│  │   Tables     │  │   Control    │  │   Policies   │              │
│  │ • Dimensions │  │              │  │              │              │
│  │ • Views/Marts│  │              │  │              │              │
│  └──────────────┘  └──────────────┘  └──────────────┘              │
└─────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| **Upload UI** | File selection, drag-drop, upload progress, client-side validation | Next.js Client Component with `'use client'`, HTML5 file input, FormData API |
| **ETL Controller** | Orchestrates Extract-Validate-Transform-Load pipeline, manages batch lifecycle | Next.js Server Action with transaction handling |
| **Extract Parser** | Reads Excel files, extracts sheets, converts to structured data | SheetJS (xlsx) library in Node.js environment |
| **Validate Engine** | Schema validation, business rules, data quality checks, creates error records | Zod schemas, custom validators, writes to `upload_validation_errors` |
| **Transform Engine** | Data normalization, dimension lookups, calculations, enrichment | SQL functions, TypeScript transformations |
| **Load Engine** | Idempotent insert/update, version control, lineage tracking | PostgreSQL UPSERT with batch_id, transaction-wrapped |
| **Dashboard Pages** | KPI cards, financial charts, trend analysis | Next.js Server Components (data fetching) + Client Components (interactivity) |
| **Query Service** | Data mart queries, aggregations, period comparisons | Server Actions with Supabase client, queries views/marts |
| **External API Service** | Banxico SIE integration, rate limiting, caching | Server-side API client with fetch caching |
| **Storage Service** | Upload file management, version retention | Supabase Storage SDK with bucket organization |
| **Control Tables** | Upload batch tracking, file registry, validation error log | PostgreSQL tables with foreign key relationships |
| **Dimension Tables** | Master data for accounts, periods, customers, products | PostgreSQL tables with unique constraints |
| **Granular Tables** | Transactional financial data at lowest grain | PostgreSQL tables partitioned by period |
| **Data Marts (Views)** | Pre-aggregated analytics, denormalized for dashboard queries | PostgreSQL materialized or regular views |

## Recommended Project Structure

```
C:/Users/eduar/AHAL/IMMERMEX/
├── src/
│   ├── app/                          # Next.js App Router
│   │   ├── (dashboard)/              # Route group for authenticated dashboard
│   │   │   ├── layout.tsx            # Dashboard shell (server component)
│   │   │   ├── page.tsx              # Overview dashboard (server component)
│   │   │   ├── upload/               # Upload flow
│   │   │   │   ├── page.tsx          # Upload interface (client component)
│   │   │   │   └── _components/      # Upload-specific components
│   │   │   │       ├── file-dropzone.tsx
│   │   │   │       ├── upload-progress.tsx
│   │   │   │       └── validation-results.tsx
│   │   │   ├── sales/                # Sales dashboard
│   │   │   │   └── page.tsx
│   │   │   ├── profitability/        # Profitability dashboard
│   │   │   │   └── page.tsx
│   │   │   ├── cashflow/             # Cashflow dashboard
│   │   │   │   └── page.tsx
│   │   │   └── inventory/            # Inventory dashboard
│   │   │       └── page.tsx
│   │   ├── api/                      # API routes (if needed for webhooks)
│   │   ├── layout.tsx                # Root layout
│   │   └── globals.css               # Global styles
│   │
│   ├── components/                   # Reusable UI components
│   │   ├── ui/                       # Base UI components (shadcn/ui style)
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── table.tsx
│   │   │   └── chart.tsx
│   │   ├── charts/                   # Financial chart components
│   │   │   ├── yoy-line-chart.tsx
│   │   │   ├── waterfall-chart.tsx
│   │   │   └── metric-card.tsx
│   │   └── layout/                   # Layout components
│   │       ├── sidebar.tsx
│   │       └── header.tsx
│   │
│   ├── lib/                          # Business logic & utilities
│   │   ├── etl/                      # ETL pipeline logic
│   │   │   ├── parser.ts             # Excel parsing
│   │   │   ├── validator.ts          # Schema validation
│   │   │   ├── transformer.ts        # Data transformation
│   │   │   ├── loader.ts             # Database loading
│   │   │   └── schemas/              # Zod schemas for each file type
│   │   │       ├── trial-balance.ts
│   │   │       ├── sales-transactions.ts
│   │   │       └── inventory.ts
│   │   ├── data/                     # Data access layer
│   │   │   ├── dashboard-queries.ts  # Dashboard data fetching
│   │   │   ├── upload-queries.ts     # Upload metadata queries
│   │   │   └── dimension-queries.ts  # Master data queries
│   │   ├── integrations/             # External API clients
│   │   │   └── banxico-client.ts     # Banxico SIE API
│   │   ├── supabase/                 # Supabase configuration
│   │   │   ├── client.ts             # Browser client
│   │   │   ├── server.ts             # Server client
│   │   │   └── storage.ts            # Storage helpers
│   │   └── utils/                    # Shared utilities
│   │       ├── date.ts               # Date manipulation
│   │       ├── format.ts             # Number/currency formatting
│   │       └── constants.ts          # Application constants
│   │
│   ├── actions/                      # Next.js Server Actions
│   │   ├── upload-actions.ts         # File upload orchestration
│   │   ├── etl-actions.ts            # ETL pipeline execution
│   │   └── dashboard-actions.ts      # Dashboard mutations
│   │
│   └── types/                        # TypeScript types
│       ├── database.ts               # Database types (auto-generated)
│       ├── etl.ts                    # ETL pipeline types
│       └── dashboard.ts              # Dashboard data types
│
├── supabase/                         # Supabase project files
│   ├── migrations/                   # Database migrations
│   │   ├── 001_control_tables.sql
│   │   ├── 002_granular_tables.sql
│   │   ├── 003_dimension_tables.sql
│   │   └── 004_views_marts.sql
│   ├── seed.sql                      # Initial seed data
│   └── config.toml                   # Supabase config
│
├── public/                           # Static assets
├── .env.local                        # Environment variables
├── next.config.js                    # Next.js configuration
├── tailwind.config.ts                # Tailwind CSS configuration
└── package.json                      # Dependencies
```

### Structure Rationale

- **`app/(dashboard)/`:** Route group keeps authenticated pages together without affecting URLs. Server Components by default reduce client bundle size.
- **`app/*/page.tsx`:** Each dashboard page is a Server Component that fetches data server-side, passing only serialized props to Client Components.
- **`components/`:** Organized by function (ui, charts, layout). Client Components marked with `'use client'` only where interactivity needed.
- **`lib/etl/`:** Core ETL logic isolated from UI. Pure TypeScript modules testable independently of Next.js.
- **`lib/data/`:** Data access layer abstracts Supabase queries. Server-side only (use `server-only` package).
- **`actions/`:** Server Actions for mutations. Colocated with feature or in dedicated directory based on team preference.
- **`supabase/migrations/`:** Version-controlled schema changes. Each migration numbered and immutable.

## Architectural Patterns

### Pattern 1: Idempotent ETL Pipeline

**What:** ETL pipeline designed to produce identical results when run multiple times for the same input, preventing duplicate data and enabling safe retries.

**When to use:** All data loading operations, especially batch uploads where failures may require reruns.

**Trade-offs:**
- **Pros:** Safe retries, simplified error recovery, backfill capability
- **Cons:** Requires unique keys, slightly more complex loading logic

**Example:**
```typescript
// lib/etl/loader.ts
import { createClient } from '@/lib/supabase/server'

export async function loadTrialBalance(
  batchId: string,
  records: TrialBalanceRecord[]
) {
  const supabase = createClient()

  // Delete existing data for this batch (if rerun)
  await supabase
    .from('gl_trial_balance')
    .delete()
    .eq('batch_id', batchId)

  // Insert new data with batch_id for traceability
  const { error } = await supabase
    .from('gl_trial_balance')
    .insert(
      records.map(r => ({
        ...r,
        batch_id: batchId,
        loaded_at: new Date().toISOString()
      }))
    )

  if (error) throw error

  // Update batch status
  await supabase
    .from('upload_batches')
    .update({
      status: 'completed',
      records_loaded: records.length
    })
    .eq('id', batchId)
}
```

### Pattern 2: Staged ETL with Control Tables

**What:** Multi-stage ETL process with metadata tracking at each stage (file upload → validation → staging → production) using control tables for lineage and audit trails.

**When to use:** Complex data pipelines requiring validation, approval workflows, or regulatory compliance.

**Trade-offs:**
- **Pros:** Full audit trail, enables rollback, supports data governance
- **Cons:** Additional database overhead, more tables to maintain

**Example:**
```typescript
// actions/upload-actions.ts
'use server'

import { createClient } from '@/lib/supabase/server'
import { parseExcel } from '@/lib/etl/parser'
import { validateTrialBalance } from '@/lib/etl/validator'
import { loadTrialBalance } from '@/lib/etl/loader'

export async function processUpload(formData: FormData) {
  const supabase = createClient()

  // Stage 1: Create batch record
  const { data: batch } = await supabase
    .from('upload_batches')
    .insert({
      status: 'processing',
      started_at: new Date().toISOString()
    })
    .select()
    .single()

  try {
    // Stage 2: Upload to Storage
    const file = formData.get('file') as File
    const filePath = `${batch.id}/${file.name}`
    await supabase.storage
      .from('immermex_monthly_uploads')
      .upload(filePath, file)

    // Stage 3: Register file
    await supabase.from('uploaded_files').insert({
      batch_id: batch.id,
      file_name: file.name,
      file_path: filePath,
      file_type: 'trial_balance'
    })

    // Stage 4: Extract & Parse
    const records = await parseExcel(file)

    // Stage 5: Validate
    const validation = await validateTrialBalance(records)
    if (validation.errors.length > 0) {
      // Log validation errors
      await supabase.from('upload_validation_errors').insert(
        validation.errors.map(e => ({
          batch_id: batch.id,
          error_type: e.type,
          error_message: e.message,
          row_number: e.row
        }))
      )

      // Mark batch as failed
      await supabase.from('upload_batches')
        .update({ status: 'validation_failed' })
        .eq('id', batch.id)

      return { success: false, errors: validation.errors }
    }

    // Stage 6: Load to database
    await loadTrialBalance(batch.id, validation.validRecords)

    return { success: true, batchId: batch.id }

  } catch (error) {
    // Log error and mark batch as failed
    await supabase.from('data_load_logs').insert({
      batch_id: batch.id,
      log_level: 'error',
      message: error.message
    })

    await supabase.from('upload_batches')
      .update({ status: 'failed' })
      .eq('id', batch.id)

    throw error
  }
}
```

### Pattern 3: Server Component Data Fetching with Client Interactivity

**What:** Dashboard pages fetch data server-side (reducing API calls and exposing no secrets) and pass serialized data to interactive Client Components for charts and filters.

**When to use:** All dashboard pages where data security and performance matter.

**Trade-offs:**
- **Pros:** Better security, faster initial load, reduced client JS bundle
- **Cons:** Requires understanding Server vs Client Component boundaries

**Example:**
```typescript
// app/(dashboard)/sales/page.tsx
import { createClient } from '@/lib/supabase/server'
import SalesChart from '@/components/charts/sales-chart'

// Server Component (default)
export default async function SalesPage() {
  const supabase = createClient()

  // Data fetched server-side, close to database
  const { data: salesData } = await supabase
    .from('vw_sales_ton_yoy')
    .select('*')
    .order('period', { ascending: true })

  // Pass serialized data to Client Component
  return (
    <div>
      <h1>Sales Dashboard</h1>
      <SalesChart data={salesData} />
    </div>
  )
}
```

```typescript
// components/charts/sales-chart.tsx
'use client'

import { useState } from 'react'
import { LineChart, Line, XAxis, YAxis } from 'recharts'

interface SalesChartProps {
  data: Array<{period: string, tons: number}>
}

export default function SalesChart({ data }: SalesChartProps) {
  const [metric, setMetric] = useState('tons')

  return (
    <div>
      <select value={metric} onChange={(e) => setMetric(e.target.value)}>
        <option value="tons">Tons</option>
        <option value="revenue">Revenue</option>
      </select>

      <LineChart width={800} height={400} data={data}>
        <XAxis dataKey="period" />
        <YAxis />
        <Line type="monotone" dataKey={metric} stroke="#8884d8" />
      </LineChart>
    </div>
  )
}
```

### Pattern 4: Data Mart Architecture with Views

**What:** Pre-aggregated views (data marts) for dashboard queries instead of complex runtime aggregations, improving query performance.

**When to use:** Complex financial calculations requiring multiple table joins, period-over-period comparisons, or heavy aggregations.

**Trade-offs:**
- **Pros:** Fast dashboard queries, simplified application code, query optimization at database level
- **Cons:** Additional views to maintain, potential staleness if using materialized views

**Example:**
```sql
-- supabase/migrations/004_views_marts.sql

-- View: Sales Year-over-Year Comparison
CREATE OR REPLACE VIEW vw_sales_ton_yoy AS
SELECT
  dp.period_key,
  dp.year,
  dp.month,
  SUM(st.quantity_tons) as tons_current,
  LAG(SUM(st.quantity_tons), 12) OVER (ORDER BY dp.period_key) as tons_prior_year,
  ROUND(
    (SUM(st.quantity_tons) - LAG(SUM(st.quantity_tons), 12) OVER (ORDER BY dp.period_key))
    / NULLIF(LAG(SUM(st.quantity_tons), 12) OVER (ORDER BY dp.period_key), 0) * 100,
    2
  ) as yoy_change_pct
FROM sales_transactions st
JOIN dim_period dp ON st.period_key = dp.period_key
GROUP BY dp.period_key, dp.year, dp.month
ORDER BY dp.period_key;
```

```typescript
// lib/data/dashboard-queries.ts
import 'server-only'
import { createClient } from '@/lib/supabase/server'

export async function getSalesYoY() {
  const supabase = createClient()

  // Query pre-aggregated view instead of raw tables
  const { data, error } = await supabase
    .from('vw_sales_ton_yoy')
    .select('*')
    .order('period_key', { ascending: true })

  if (error) throw error
  return data
}
```

### Pattern 5: External API Caching with Stale-While-Revalidate

**What:** Cache external API responses (like Banxico rates) with automatic revalidation, reducing API calls and improving reliability.

**When to use:** External APIs with rate limits, slow responses, or data that doesn't change frequently.

**Trade-offs:**
- **Pros:** Reduced external API calls, faster response times, resilience to API outages
- **Cons:** Potential stale data (acceptable for financial rates that update daily)

**Example:**
```typescript
// lib/integrations/banxico-client.ts
import 'server-only'

const BANXICO_API_URL = 'https://www.banxico.org.mx/SieAPIRest/service/v1/series'
const CACHE_DURATION = 60 * 60 * 24 // 24 hours

export async function getBanxicoRate(seriesId: string, startDate: string) {
  // Next.js fetch with cache revalidation
  const response = await fetch(
    `${BANXICO_API_URL}/${seriesId}/datos/${startDate}`,
    {
      headers: {
        'Bmx-Token': process.env.BANXICO_API_TOKEN!
      },
      next: {
        revalidate: CACHE_DURATION, // Stale-while-revalidate
        tags: [`banxico-${seriesId}`] // For manual cache invalidation
      }
    }
  )

  if (!response.ok) {
    throw new Error(`Banxico API error: ${response.status}`)
  }

  return response.json()
}

// For manual cache invalidation when needed
export async function revalidateBanxicoCache(seriesId: string) {
  const { revalidateTag } = await import('next/cache')
  revalidateTag(`banxico-${seriesId}`)
}
```

## Data Flow

### ETL Pipeline Flow

```
[User Uploads Excel File]
    ↓
[Client Component] → FormData → [Server Action: processUpload]
    ↓
[Create Batch Record] → upload_batches (status: 'processing')
    ↓
[Upload to Storage] → Supabase Storage Bucket
    ↓
[Register File] → uploaded_files
    ↓
[Extract] → Parse Excel with SheetJS
    ↓
[Validate] → Zod Schema Validation
    ├─ [Errors Found] → upload_validation_errors → [STOP]
    └─ [Valid] → Continue
        ↓
[Transform] → Data Normalization, Lookups
    ↓
[Load] → Idempotent UPSERT to Granular Tables
    ↓
[Update Batch] → upload_batches (status: 'completed')
    ↓
[Return Success] → Client Component displays confirmation
```

### Dashboard Query Flow

```
[User Requests Dashboard]
    ↓
[Next.js Server Component] → Page Render Request
    ↓
[Query Data Marts] → Supabase Client (server-side)
    ↓
[PostgreSQL Views] → Pre-aggregated Financial Data
    ↓
[Serialize Data] → JSON Props
    ↓
[Pass to Client Component] → Chart Library (Recharts)
    ↓
[Render Interactive Chart] → Browser DOM
    ↓
[User Interaction] → Client-side state changes (no network)
```

### External API Integration Flow

```
[Dashboard Needs FX Rate]
    ↓
[Server Component] → getBanxicoRate()
    ↓
[Check Next.js Cache]
    ├─ [Cache Hit] → Return Cached Data
    └─ [Cache Miss] → Continue
        ↓
[Fetch from Banxico API] → HTTPS Request
    ↓
[Store in Cache] → Next.js Data Cache (24hr TTL)
    ↓
[Return Rate] → Server Component
    ↓
[Calculate Metrics] → Use rate in calculations
    ↓
[Render Dashboard] → Display calculated values
```

### Key Data Flows

1. **Upload-to-Dashboard Flow:** Excel upload → Storage → Control tables → Granular tables → Dimension enrichment → Views/Marts → Dashboard queries → Chart rendering
2. **Validation Error Flow:** Upload → Parsing → Validation fails → Error records created → User sees validation report → User fixes Excel → Re-uploads → Idempotent reprocessing
3. **Period Comparison Flow:** Dashboard request → Query view with LAG/LEAD window functions → Return pre-calculated YoY → Render trend chart
4. **Batch Version Control:** Multiple uploads for same period → Each gets unique batch_id → Views use MAX(batch_id) or explicit version selection → Historical data preserved

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| **Single user (current)** | Monolith works perfectly. Server Components for dashboards, Server Actions for ETL. Railway's single instance sufficient. No need for queue systems. PostgreSQL handles 1 concurrent user easily. |
| **5-10 users** | Add connection pooling (Supabase provides this). Consider materialized views if dashboard queries exceed 2-3 seconds. Monitor ETL pipeline concurrency—if multiple users upload simultaneously, add job queue (BullMQ). Still monolith. |
| **50-100 users** | Separate ETL processing from web requests using background workers (separate Railway service). Implement materialized views with scheduled refresh (hourly or daily). Add Redis for session management and rate limiting. Consider read replicas for dashboard queries. Edge caching for static dashboards. |
| **1000+ users** | Full microservices: separate ETL service, separate dashboard API, separate file processing workers. Event-driven architecture with message queue (Kafka/RabbitMQ). Horizontal scaling of Next.js instances behind load balancer. CDN for static assets and dashboard screenshots. Database partitioning by period. |

### Scaling Priorities

1. **First bottleneck (likely at 10+ users):** ETL processing blocking web requests. **Fix:** Move ETL to background workers using BullMQ or Inngest. Server Action creates job → Returns immediately → Worker processes asynchronously → User polls status or receives webhook.

2. **Second bottleneck (likely at 50+ users):** Complex dashboard queries slowing down. **Fix:** Convert frequently accessed views to materialized views. Add incremental refresh strategy. Cache dashboard data in Next.js for 5-15 minutes using `revalidate` option.

## Anti-Patterns

### Anti-Pattern 1: Storing Business Logic in Client Components

**What people do:** Put validation, calculations, or ETL logic in Client Components to "make it feel faster."

**Why it's wrong:**
- Exposes business rules to client (reverse engineering risk)
- Larger JavaScript bundle slows down initial load
- Validation can be bypassed by malicious users
- Calculations may differ between client and server

**Do this instead:** Keep business logic in Server Actions and server-side modules. Use `server-only` package to enforce:

```typescript
// lib/etl/validator.ts
import 'server-only' // Build error if imported in client component

export function validateTrialBalance(data: unknown) {
  // Validation logic stays on server
}
```

### Anti-Pattern 2: Direct Database Access from Client Components

**What people do:** Use Supabase client in Client Components with `createBrowserClient()` for convenience.

**Why it's wrong:**
- Requires exposing Row Level Security policies (more attack surface)
- Leaks database schema to client
- Can't use database functions with secrets (API keys)
- Harder to change data access patterns later

**Do this instead:** Use Server Components for data fetching or Server Actions for mutations:

```typescript
// ❌ BAD: Client Component with direct DB access
'use client'
import { createBrowserClient } from '@/lib/supabase/client'

export function Dashboard() {
  const [data, setData] = useState(null)

  useEffect(() => {
    const supabase = createBrowserClient()
    supabase.from('sales_transactions').select('*').then(setData)
  }, [])

  return <Chart data={data} />
}

// ✅ GOOD: Server Component fetches, Client Component renders
// app/dashboard/page.tsx (Server Component)
import { createClient } from '@/lib/supabase/server'
import DashboardChart from '@/components/dashboard-chart'

export default async function Dashboard() {
  const supabase = createClient()
  const { data } = await supabase.from('vw_sales_summary').select('*')

  return <DashboardChart data={data} />
}

// components/dashboard-chart.tsx (Client Component)
'use client'
export default function DashboardChart({ data }) {
  return <Chart data={data} />
}
```

### Anti-Pattern 3: Appending Data Without Idempotency

**What people do:** Use `INSERT` for every ETL run, creating duplicate records on retries.

**Why it's wrong:**
- Failures require manual cleanup
- No way to safely reprocess
- Corrupts analytics with duplicate data
- Backfills become dangerous

**Do this instead:** Use batch_id tracking with DELETE-then-INSERT or UPSERT pattern:

```typescript
// ❌ BAD: Blind insert
await supabase.from('sales_transactions').insert(newRecords)

// ✅ GOOD: Idempotent with batch tracking
await supabase.from('sales_transactions').delete().eq('batch_id', batchId)
await supabase.from('sales_transactions').insert(
  newRecords.map(r => ({ ...r, batch_id: batchId }))
)
```

### Anti-Pattern 4: Massive utils.ts or components/ Folder

**What people do:** Create single `utils.ts` with 50+ functions, or dump all components in flat `components/` directory.

**Why it's wrong:**
- Hard to find code
- Merge conflicts increase
- No clear ownership
- Slower IDE performance

**Do this instead:** Organize by domain/feature with clear hierarchy:

```
lib/
├── etl/
│   ├── parser.ts
│   └── validator.ts
├── data/
│   ├── dashboard-queries.ts
│   └── upload-queries.ts
└── utils/
    ├── date.ts
    └── format.ts

components/
├── ui/
│   ├── button.tsx
│   └── card.tsx
├── charts/
│   ├── sales-chart.tsx
│   └── metric-card.tsx
└── layout/
    ├── sidebar.tsx
    └── header.tsx
```

### Anti-Pattern 5: Not Using Control Tables for ETL

**What people do:** Upload files and load directly to destination tables without tracking upload metadata.

**Why it's wrong:**
- No audit trail (who uploaded what when?)
- Can't trace data lineage
- Can't roll back bad uploads
- Can't diagnose production issues

**Do this instead:** Always create batch records and track file metadata:

```typescript
// Create batch first
const { data: batch } = await supabase.from('upload_batches').insert({
  uploaded_by: userId,
  upload_date: new Date().toISOString(),
  status: 'processing'
}).select().single()

// Register file
await supabase.from('uploaded_files').insert({
  batch_id: batch.id,
  file_name: file.name,
  file_size: file.size
})

// Load data with batch reference
await supabase.from('sales_transactions').insert(
  records.map(r => ({ ...r, batch_id: batch.id }))
)

// Update batch status
await supabase.from('upload_batches')
  .update({ status: 'completed' })
  .eq('id', batch.id)
```

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| **Banxico SIE API** | Server-side fetch with Next.js cache, stale-while-revalidate strategy | Rate limit: unknown, use generous cache (24hr). Store API token in env var. Error handling: fallback to last known rate in database. |
| **Supabase Storage** | SDK upload from Server Actions, signed URLs if needed for client-side progress | Bucket structure: one per upload type. Version control: folder per batch_id. Retention: configurable, default 90 days. |
| **Supabase Database** | Server-side client for queries/mutations, RLS for row-level security | Connection pooling automatic. Migrations via Supabase CLI. Local dev with `supabase start`. |
| **Supabase Auth** | Next.js middleware for session management, Server Actions check auth | Single user initially, RLS policies ready for multi-user. Email/password auth. |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| **Next.js App ↔ Supabase** | Supabase SDK (server client for Server Components/Actions, browser client for Client Components) | Server client preferred for security. Browser client only for real-time subscriptions if needed. |
| **ETL Pipeline ↔ Database** | Transactional SQL via Supabase client | Wrap multi-step loads in database transactions. Use prepared statements for performance. |
| **Dashboard Pages ↔ Data Marts** | Server Components query views directly | No additional API layer needed. Views provide stable interface—schema changes handled in migrations. |
| **Upload UI ↔ Storage** | Client uploads via FormData to Server Action → Server Action uploads to Storage | Server-side upload protects storage credentials. Client-side upload alternative: use signed URLs from Server Action. |
| **Chart Components ↔ Server Data** | Props passed from Server Components to Client Components | Data must be serializable (no functions, Date objects → ISO strings). Keep payloads small (<100KB ideally). |

## Build Order Implications

Based on dependency analysis, recommended build order:

### Phase 1: Foundation
- **Why first:** Database schema must exist before any data operations
- **Components:** Supabase project setup, control tables, dimension tables
- **Validation:** Can run migrations locally, query tables via Supabase Studio

### Phase 2: ETL Core
- **Why next:** Must load data before dashboards can display it
- **Components:** Excel parser, validation schemas, loading logic, control table integration
- **Dependencies:** Requires Phase 1 database tables
- **Validation:** Can upload test Excel and verify data in tables

### Phase 3: Upload UI
- **Why after ETL:** ETL logic should be testable independently before adding UI
- **Components:** File upload component, Server Actions for orchestration, progress/error display
- **Dependencies:** Requires Phase 2 ETL pipeline
- **Validation:** End-to-end upload flow works

### Phase 4: Data Marts
- **Why after granular data loads:** Views/marts aggregate granular tables
- **Components:** SQL views for dashboard queries, materialized views if needed
- **Dependencies:** Requires Phase 2 granular tables with data
- **Validation:** Views return expected aggregations

### Phase 5: Dashboard Pages
- **Why last:** Requires data marts to query
- **Components:** Dashboard pages, chart components, KPI cards
- **Dependencies:** Requires Phase 4 data marts
- **Validation:** Dashboards render with real data

### Phase 6: External Integrations (Parallel)
- **Why parallel:** Banxico API integration can be built independently
- **Components:** Banxico API client, caching logic, fallback handling
- **Dependencies:** None (can mock API during development)
- **Validation:** Real FX rates appear in dashboards

## Sources

### High Confidence (Official Documentation)
- [Next.js App Router Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components) - Official Next.js 16 documentation
- [Next.js Project Structure Guide](https://nextjs.org/docs/app/getting-started/project-structure) - Official structure recommendations
- [Supabase Architecture Documentation](https://supabase.com/docs/guides/getting-started/architecture) - Official architecture guide

### Medium Confidence (Industry Best Practices)
- [Next.js Dashboard Template 2026: Financial & Banking Edition](https://www.aniq-ui.com/en/templates/next-js-dashboard-template) - Financial dashboard patterns
- [How to Structure a Full-Stack Next.js 15 Project in 2026](https://www.groovyweb.co/blog/nextjs-project-structure-full-stack) - Full-stack architecture
- [ETL Architecture and Design Patterns](https://www.matillion.com/blog/etl-architecture-design-patterns-modern-data-pipelines) - ETL best practices
- [Data Validation in ETL - 2026 Guide](https://www.integrate.io/blog/data-validation-etl/) - Validation strategies
- [Understanding Idempotency in Data Pipelines](https://airbyte.com/data-engineering-resources/idempotency-in-data-pipelines) - Idempotent design
- [Data Mart Architecture Guide](https://www.owox.com/glossary/data-mart-architecture) - Data mart patterns
- [Spring Batch Architecture Reference](https://docs.spring.io/spring-batch/reference/spring-batch-architecture.html) - Control table patterns
- [Building an open warehouse architecture: Supabase + Amazon S3](https://aws.amazon.com/blogs/storage/building-an-open-warehouse-architecture-supabases-integration-with-amazon-s3-tables/) - Supabase data warehouse

---
*Architecture research for: Immermex Financial Dashboard*
*Researched: 2026-03-15*
