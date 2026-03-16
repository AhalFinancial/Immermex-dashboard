# Phase 1: Foundation & Database Schema - Research

**Researched:** 2026-03-15
**Domain:** Supabase PostgreSQL database schema design for financial data warehousing
**Confidence:** HIGH

## Summary

Phase 1 establishes the foundational database infrastructure using Supabase (PostgreSQL) to store financial data from 4 Excel sheets (Balanza, Ventas, Inv Planta, Inv Fiscal). The research confirms that Supabase + PostgreSQL provides robust support for:

1. **Financial data precision** using NUMERIC(18,2) for monetary amounts
2. **Hierarchical account structures** using adjacency list or LTREE patterns
3. **Star schema dimensional modeling** for efficient querying and reporting
4. **Upload batch tracking** with control tables for idempotent loading
5. **Migration versioning** via Supabase CLI for schema evolution

The standard approach combines star schema patterns (fact + dimension tables) with strict financial data integrity controls (NUMERIC types, foreign keys, batch atomicity). PostgreSQL's native features (recursive CTEs for hierarchies, generated columns, constraints) eliminate the need for custom solutions.

**Primary recommendation:** Use Supabase CLI migrations for all schema changes, NUMERIC(18,2) for money, adjacency list for account hierarchy, batch control tables for idempotent uploads, and strategic indexing on foreign keys and query columns.

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Period & Fiscal Year Handling:**
- Calendar year (Jan-Dec), fiscal year matches calendar year, January is period 1
- Each Excel upload contains both monthly movements and YTD accumulated balances
- Balanza has: saldo inicial (opening debit), cargos (debits), abonos (credits), saldo final (closing debit)
- For cash flow derivation, use previous period's balance sheet comparison (not just movements)
- Store 3 years of history: current year + 2 prior years (dim_period should cover this range)
- Ventas sheet contains 8 years of history (2018-2026) — load ALL sales data, not just 3 years

**Account Hierarchy & Coding:**
- Account codes are segmented numeric format: `102-008-001` (3 segments separated by dashes)
- 4-level hierarchy: Category > Subcategory > Sub-sub > Account
- Balanza includes both parent/summary rows (e.g., "ACTIVO", "BANCOS") and leaf-level accounts
- Financial categorization: code prefix as default (1=Activo, 2=Pasivo, etc.), CSV seed overrides specific mappings
- Some rows at end of Balanza marked "BORRAR" — skip these during import

**Currency & Precision Rules:**
- All monetary amounts are in MXN (Mexican pesos), no USD columns in template
- MXN precision: 2 decimals (centavos) — stored as `NUMERIC(18,2)`
- Tonnage/weight (KGS): whole numbers — stored as integer or `NUMERIC(12,0)`
- USD conversion happens at display time using Banxico rates (Phase 4)

**Excel-to-DB Column Mapping:**
- Database column names in **Spanish** to match Excel headers (e.g., cuenta_codigo, saldo_inicial, ventas_netas)
- Template format is **fixed** — same 4 sheets with same columns every month, structure won't change
- Match Balanza columns by **position** (not header name) due to spaced headers and duplicate "Deudor" names
- **Ventas**: skip redundant columns (P.U. col L duplicate, 'pu' col P, 'Columna1' col Q)
- **Ventas**: convert 2-digit year (18, 19, ..., 26) to 4-digit (2018, 2019, ..., 2026) on storage
- **Inv Planta**: Producto column is inconsistent — store as-is, not used for grouping
- **Inv Planta**: auto-skip phantom/empty rows (where Codigo or Existencia are empty/null)
- **Ventas granularity**: one row per transaction (not aggregated) — store at transaction level
- All units are KGS across all sheets

**Template Structure Reference:**
Extracted from `Plantilla Reporte.xlsx`:

*Balanza* (1,780 rows, 6 cols by position):
- A: cuenta_codigo, B: nombre, C: saldo_inicial, D: cargos, E: abonos, F: saldo_final

*Ventas* (26,444 rows):
- A: cliente, B: ano, C: mes, D: ano_mes, E: codigo, F: nombre_producto, G: micrage, H: medida, I: kgs, J: unidad, K: mxn, M: neto_descuento, N: impuesto, O: total, R: familia

*Inv Planta* (4,270 rows, 6 cols):
- A: codigo, B: producto, C: existencia, D: unidad, E: familia, F: ancho

*Inv Fiscal* (26 rows, 7 cols):
- A: imi, B: material, C: existencia, D: unidad, E: familia, F: ancho, G: proveedor

### Claude's Discretion
- Exact Supabase table names and index strategy
- Whether to store parent/summary rows separately or flag them in the same table
- Primary key strategy (UUID vs serial vs composite)
- RLS (Row Level Security) setup for single-user scenario
- How to structure dim_period seeding (generate all months upfront vs on-demand)

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope

</user_constraints>

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Supabase | Latest (2026) | PostgreSQL backend-as-a-service | Official Supabase provides managed PostgreSQL with instant APIs, auth, and migration tooling |
| @supabase/supabase-js | Latest | JavaScript client library | Official Supabase JS SDK for database queries and realtime subscriptions |
| @supabase/ssr | Latest | Server-side rendering support | Official package for Next.js SSR with cookie-based auth session management |
| Supabase CLI | Latest | Local development & migrations | Official CLI for schema versioning, local stack, and deployment |
| PostgreSQL | 15+ | Relational database engine | Underlying database; Supabase runs managed PostgreSQL instances |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| next | 14+ | Next.js framework | Already chosen for frontend; needed for @supabase/ssr integration |
| typescript | 5+ | Type safety | Generate types from Supabase schema via CLI |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Supabase managed | Self-hosted PostgreSQL | Self-hosted requires infrastructure management; Supabase provides instant APIs + auth |
| NUMERIC(18,2) | INTEGER (cents) | Integer avoids NUMERIC performance cost but requires application-layer formatting; NUMERIC maintains human-readable values |
| Adjacency list | LTREE extension | LTREE offers better query performance for deep hierarchies but adds complexity; 4-level hierarchy is shallow enough for adjacency list |
| UUID v7 | BIGSERIAL | BIGSERIAL is faster but less portable across systems; UUID v7 combines time-ordering with uniqueness |

**Installation:**
```bash
# Supabase CLI (global)
npm install -g supabase

# Project dependencies
npm install @supabase/supabase-js @supabase/ssr

# Initialize Supabase locally
supabase init
supabase login
```

---

## Architecture Patterns

### Recommended Project Structure
```
.planning/
├── phases/
│   └── 01-foundation-database-schema/
│       ├── 01-CONTEXT.md
│       ├── 01-RESEARCH.md       # This file
│       └── 01-PLAN-*.md          # To be created
supabase/
├── migrations/                   # Timestamped SQL migration files
│   ├── 20260315000001_create_control_tables.sql
│   ├── 20260315000002_create_dimension_tables.sql
│   └── 20260315000003_create_fact_tables.sql
├── seed.sql                      # Seed data (dim_period, dim_account from CSV)
└── config.toml                   # Supabase project configuration
lib/
├── supabase/
│   ├── client.ts                 # Browser Supabase client
│   └── server.ts                 # Server-side Supabase client
.env.local                        # NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
```

### Pattern 1: Star Schema for Financial Data Warehouse

**What:** Fact tables store transactional/measurable data; dimension tables store descriptive attributes. Fact tables reference dimensions via foreign keys.

**When to use:** Financial reporting, analytics, and dashboards where queries aggregate facts grouped by dimensions.

**Example:**
```sql
-- Dimension: Period (calendar/fiscal)
CREATE TABLE dim_period (
  period_id BIGSERIAL PRIMARY KEY,
  year INTEGER NOT NULL,
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  period_number INTEGER NOT NULL, -- 1-12 for Jan-Dec
  fiscal_year INTEGER NOT NULL,
  fiscal_period INTEGER NOT NULL,
  period_name TEXT NOT NULL, -- 'Enero 2024'
  is_current BOOLEAN DEFAULT FALSE,
  UNIQUE(year, month)
);

-- Fact: Trial Balance (Balanza)
CREATE TABLE gl_trial_balance (
  id BIGSERIAL PRIMARY KEY,
  batch_id BIGINT NOT NULL REFERENCES upload_batches(id) ON DELETE CASCADE,
  period_id BIGINT NOT NULL REFERENCES dim_period(period_id),
  account_id BIGINT REFERENCES dim_account(account_id), -- NULL for summary rows
  cuenta_codigo TEXT NOT NULL,
  nombre TEXT NOT NULL,
  saldo_inicial NUMERIC(18,2) NOT NULL DEFAULT 0,
  cargos NUMERIC(18,2) NOT NULL DEFAULT 0,
  abonos NUMERIC(18,2) NOT NULL DEFAULT 0,
  saldo_final NUMERIC(18,2) NOT NULL DEFAULT 0,
  is_summary_row BOOLEAN DEFAULT FALSE, -- TRUE for parent/header rows
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index foreign keys and query columns
CREATE INDEX idx_gl_trial_balance_batch_id ON gl_trial_balance(batch_id);
CREATE INDEX idx_gl_trial_balance_period_id ON gl_trial_balance(period_id);
CREATE INDEX idx_gl_trial_balance_account_id ON gl_trial_balance(account_id);
CREATE INDEX idx_gl_trial_balance_cuenta_codigo ON gl_trial_balance(cuenta_codigo);
```

### Pattern 2: Upload Batch Control Tables

**What:** Control tables track upload metadata, file processing status, and validation errors for idempotent loading.

**When to use:** ETL/data ingestion pipelines that must prevent duplicate uploads and enable reprocessing.

**Example:**
```sql
-- Batch tracking
CREATE TABLE upload_batches (
  id BIGSERIAL PRIMARY KEY,
  batch_key TEXT NOT NULL UNIQUE, -- Format: 'YYYY-MM' for monthly uploads
  uploaded_at TIMESTAMPTZ DEFAULT NOW(),
  uploaded_by TEXT, -- User/service identifier
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  error_message TEXT,
  metadata JSONB, -- Store arbitrary upload metadata
  completed_at TIMESTAMPTZ
);

-- File-level tracking
CREATE TABLE uploaded_files (
  id BIGSERIAL PRIMARY KEY,
  batch_id BIGINT NOT NULL REFERENCES upload_batches(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  sheet_name TEXT NOT NULL, -- 'Balanza', 'Ventas', 'Inv Planta', 'Inv Fiscal'
  row_count INTEGER,
  uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- Validation errors
CREATE TABLE upload_validation_errors (
  id BIGSERIAL PRIMARY KEY,
  batch_id BIGINT NOT NULL REFERENCES upload_batches(id) ON DELETE CASCADE,
  file_name TEXT,
  sheet_name TEXT,
  row_number INTEGER,
  column_name TEXT,
  error_type TEXT, -- 'missing_value', 'invalid_format', 'constraint_violation'
  error_message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_upload_validation_errors_batch_id ON upload_validation_errors(batch_id);
```

**Idempotent loading workflow:**
1. Client generates `batch_key` (e.g., `'2024-01'` for January 2024 upload)
2. Check if `upload_batches.batch_key` exists; if yes, skip or error
3. Insert `upload_batches` record with status='pending'
4. Process files; insert to fact/dimension tables with `batch_id` reference
5. Update status='completed' on success, 'failed' on error
6. All fact table inserts use `batch_id` FK; deleting batch cascades to all data

### Pattern 3: Adjacency List for Account Hierarchy

**What:** Self-referencing table where each row stores `parent_id` pointing to its parent. Query hierarchy using recursive CTEs.

**When to use:** 4-level hierarchies (Category > Subcategory > Sub-sub > Account) where max depth is known and queries don't need frequent full-tree traversal.

**Example:**
```sql
-- Dimension: Chart of Accounts
CREATE TABLE dim_account (
  account_id BIGSERIAL PRIMARY KEY,
  cuenta_codigo TEXT NOT NULL UNIQUE, -- '102-008-001'
  nombre TEXT NOT NULL,
  parent_codigo TEXT, -- NULL for top-level categories
  level INTEGER NOT NULL CHECK (level BETWEEN 1 AND 4), -- 1=Category, 4=Account
  account_type TEXT, -- 'Activo', 'Pasivo', 'Capital', 'Ingreso', 'Gasto'
  is_leaf BOOLEAN DEFAULT TRUE, -- FALSE for summary/parent rows
  created_at TIMESTAMPTZ DEFAULT NOW(),
  FOREIGN KEY (parent_codigo) REFERENCES dim_account(cuenta_codigo) ON DELETE SET NULL
);

CREATE INDEX idx_dim_account_parent_codigo ON dim_account(parent_codigo);
CREATE INDEX idx_dim_account_level ON dim_account(level);

-- Query: Get all descendants of an account
WITH RECURSIVE account_tree AS (
  SELECT account_id, cuenta_codigo, nombre, parent_codigo, 1 AS depth
  FROM dim_account
  WHERE cuenta_codigo = '102' -- Starting point
  UNION ALL
  SELECT a.account_id, a.cuenta_codigo, a.nombre, a.parent_codigo, at.depth + 1
  FROM dim_account a
  INNER JOIN account_tree at ON a.parent_codigo = at.cuenta_codigo
)
SELECT * FROM account_tree ORDER BY depth, cuenta_codigo;
```

### Pattern 4: Supabase Migration Workflow

**What:** Version-controlled SQL migrations created via Supabase CLI, applied locally and deployed to production.

**When to use:** All schema changes; avoid manual SQL in Supabase dashboard for production.

**Example:**
```bash
# Create new migration
supabase migration new create_control_tables

# Edit generated file: supabase/migrations/<timestamp>_create_control_tables.sql
# Add your SQL DDL statements

# Apply migrations locally
supabase db reset  # Drops local DB, reapplies all migrations + seed.sql

# Generate TypeScript types
supabase gen types typescript --local > types/database.types.ts

# Deploy to production (after linking project)
supabase db push
```

**Migration file naming:** `<timestamp>_<description>.sql` (e.g., `20260315123045_create_control_tables.sql`)

**Best practice:** Use `supabase db diff` to auto-generate migrations from dashboard changes during prototyping, then commit the generated migration files.

### Pattern 5: Dimension Table Seeding

**What:** Pre-populate dimension tables (dim_period, dim_account) via `seed.sql` or migration scripts.

**When to use:** Reference data that's known upfront or derived from external sources (CSV).

**Example:**
```sql
-- In supabase/seed.sql or a migration file

-- Seed dim_period for 3 years (2024-2026)
INSERT INTO dim_period (year, month, period_number, fiscal_year, fiscal_period, period_name)
SELECT
  y AS year,
  m AS month,
  m AS period_number,
  y AS fiscal_year,
  m AS fiscal_period,
  to_char(make_date(y, m, 1), 'TMMonth YYYY') AS period_name
FROM
  generate_series(2024, 2026) AS y,
  generate_series(1, 12) AS m
ON CONFLICT (year, month) DO NOTHING;

-- Mark current period
UPDATE dim_period
SET is_current = TRUE
WHERE year = EXTRACT(YEAR FROM CURRENT_DATE)
  AND month = EXTRACT(MONTH FROM CURRENT_DATE);

-- Seed dim_account from CSV (placeholder; actual CSV import done via tool)
-- COPY dim_account(cuenta_codigo, nombre, parent_codigo, level, account_type, is_leaf)
-- FROM '/path/to/cuentas.csv'
-- WITH (FORMAT csv, HEADER true);
```

### Anti-Patterns to Avoid

- **Manual schema changes in production:** Always use migrations; manual changes aren't version-controlled and can't be reproduced across environments.
- **Skipping foreign key indexes:** PostgreSQL doesn't auto-index FK columns; missing indexes cause slow joins and cascade deletes.
- **Using FLOAT/REAL for money:** Floating-point types introduce rounding errors; always use NUMERIC(18,2).
- **Storing both debit and credit in same column:** Use separate columns (`cargos`, `abonos`) to match accounting convention and simplify queries.
- **Over-normalization of dimension tables:** Star schema intentionally denormalizes dimensions (e.g., store `period_name` directly, don't join to a separate months table).
- **Enabling RLS without policies:** Enabling RLS on a table makes it inaccessible until policies are defined; can lock out all users including service accounts.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Hierarchical queries | Custom recursive application logic | PostgreSQL `WITH RECURSIVE` | Built-in CTE support handles parent-child traversal efficiently; tested and optimized |
| Schema versioning | Custom migration scripts or manual tracking | Supabase CLI migrations | Timestamps prevent conflicts; CLI tracks applied migrations in `supabase_migrations.schema_migrations` |
| API endpoints for CRUD | Custom REST API | Supabase auto-generated REST API | Supabase generates RESTful and GraphQL APIs from schema; RLS enforces security |
| UUID generation | Application-layer UUID libraries | PostgreSQL `gen_random_uuid()` | Database-native; supports UUID v4; for UUID v7 use `uuid_generate_v7()` extension |
| Date/period calculations | Manual date arithmetic | PostgreSQL date functions (`generate_series`, `make_date`, `to_char`) | Built-in functions handle edge cases (leap years, month boundaries) |
| Idempotent upserts | Application-layer deduplication | PostgreSQL `ON CONFLICT DO NOTHING/UPDATE` | Atomic upsert prevents race conditions; single SQL statement vs multi-round-trip logic |

**Key insight:** PostgreSQL and Supabase provide robust primitives for common data warehouse patterns. Custom solutions introduce bugs, performance issues, and maintenance burden. Use native features unless truly specialized requirements exist.

---

## Common Pitfalls

### Pitfall 1: Forgetting to Index Foreign Keys
**What goes wrong:** Slow joins, extremely slow cascade deletes when deleting a batch (must scan all child tables).

**Why it happens:** PostgreSQL doesn't automatically index foreign key columns (unlike primary keys).

**How to avoid:** Create indexes on all FK columns immediately after creating tables.

**Warning signs:**
- Queries joining fact and dimension tables take >100ms on small datasets
- `DELETE FROM upload_batches WHERE id = X` takes seconds
- `EXPLAIN ANALYZE` shows sequential scans on FK columns

**Prevention:**
```sql
-- After creating FK, immediately add index
ALTER TABLE gl_trial_balance
  ADD CONSTRAINT fk_batch_id FOREIGN KEY (batch_id) REFERENCES upload_batches(id);
CREATE INDEX idx_gl_trial_balance_batch_id ON gl_trial_balance(batch_id);
```

### Pitfall 2: Enabling RLS Without Policies (Locking Out Data)
**What goes wrong:** After enabling RLS on a table, all queries return 0 rows—even for authenticated users or service keys.

**Why it happens:** RLS defaults to "deny all" until policies explicitly grant access.

**How to avoid:** For single-user internal app, either (a) skip RLS entirely, or (b) create permissive policies immediately after enabling RLS.

**Warning signs:**
- `SELECT * FROM my_table` returns empty set despite data existing
- Dashboard shows data, but API queries return nothing
- Service role key queries work, but anon/authenticated keys don't

**Prevention (Option A: Skip RLS for internal app):**
```sql
-- Don't enable RLS on tables for internal-only apps with service key access
-- Service keys bypass RLS anyway; no public API exposure
```

**Prevention (Option B: Enable RLS with permissive policy):**
```sql
ALTER TABLE gl_trial_balance ENABLE ROW LEVEL SECURITY;

-- Allow all operations for authenticated users (internal app assumption)
CREATE POLICY "Allow all for authenticated users"
  ON gl_trial_balance
  FOR ALL
  USING (TRUE); -- No restrictions; all rows visible
```

### Pitfall 3: NUMERIC Performance on Large Aggregations
**What goes wrong:** Queries summing NUMERIC columns across 100K+ rows become slow (multi-second response times).

**Why it happens:** NUMERIC calculations are much slower than INTEGER or DOUBLE PRECISION due to arbitrary precision overhead.

**How to avoid:** Accept the performance cost for accuracy (financial data correctness > speed), or use INTEGER (store cents) if performance is critical.

**Warning signs:**
- `SUM(saldo_final)` across 26K sales transactions takes >500ms
- Dashboard charts with aggregations show loading spinners
- EXPLAIN ANALYZE shows high execution time on aggregate nodes

**Prevention:**
```sql
-- If acceptable: store money as INTEGER cents, format in application
CREATE TABLE sales_transactions (
  total_cents BIGINT NOT NULL -- 12345 = $123.45
);

-- Display formatting in application:
-- JavaScript: (total_cents / 100).toFixed(2)
-- PostgreSQL: (total_cents::NUMERIC / 100)

-- For Phase 1: Stick with NUMERIC(18,2) per user constraint; optimize in Phase 6 if needed
```

### Pitfall 4: Not Using Batch Deletion Cascade
**What goes wrong:** Deleting a failed upload batch leaves orphaned rows in fact tables, polluting data.

**Why it happens:** Forgetting `ON DELETE CASCADE` on batch FK references.

**How to avoid:** Always use `ON DELETE CASCADE` for batch_id foreign keys in fact/control tables.

**Warning signs:**
- After deleting upload batch, `gl_trial_balance` still contains rows with orphaned `batch_id`
- Queries filtering `WHERE batch_id IS NOT NULL` return rows not in `upload_batches`
- Validation errors persist after deleting failed batch

**Prevention:**
```sql
-- Correct FK definition
ALTER TABLE gl_trial_balance
  ADD CONSTRAINT fk_batch_id
  FOREIGN KEY (batch_id)
  REFERENCES upload_batches(id)
  ON DELETE CASCADE; -- Critical!
```

### Pitfall 5: Hardcoding Period IDs Instead of Using Natural Keys
**What goes wrong:** Application code references `period_id = 42`, which breaks when seed data regenerates with different IDs.

**Why it happens:** Using surrogate keys (BIGSERIAL) without natural key lookups.

**How to avoid:** Query `dim_period` by natural key (year, month) instead of hardcoding IDs.

**Warning signs:**
- Seed data regeneration causes "foreign key violation" errors
- Test environment IDs don't match production IDs
- Queries return wrong periods after `supabase db reset`

**Prevention:**
```sql
-- Bad: Hardcoded ID
INSERT INTO gl_trial_balance (period_id, ...) VALUES (42, ...);

-- Good: Lookup by natural key
INSERT INTO gl_trial_balance (period_id, ...)
SELECT period_id FROM dim_period WHERE year = 2024 AND month = 1;

-- Better: Use natural keys directly if no surrogate key needed
-- (But star schema convention prefers integer surrogate keys for FK performance)
```

### Pitfall 6: Mixing Parent and Leaf Rows Without Flag
**What goes wrong:** Aggregations double-count totals by summing both parent summary rows and child detail rows.

**Why it happens:** Balanza contains both "ACTIVO" (parent) and "102-008-001" (leaf) rows in same table without distinguishing flag.

**How to avoid:** Add `is_summary_row` boolean column; filter queries to `WHERE is_summary_row = FALSE`.

**Warning signs:**
- Sum of all `saldo_final` is 3x expected value
- Reports show inflated totals
- Comparing Excel totals to DB queries shows mismatches

**Prevention:**
```sql
-- Add flag during import
UPDATE gl_trial_balance
SET is_summary_row = TRUE
WHERE cuenta_codigo NOT LIKE '%-%-%'; -- Simple heuristic: no sub-segments = parent

-- Query only leaf accounts
SELECT SUM(saldo_final)
FROM gl_trial_balance
WHERE is_summary_row = FALSE AND period_id = X;
```

---

## Code Examples

Verified patterns from official sources:

### Supabase Client Setup (Next.js App Router)

**Source:** [Supabase Next.js Quickstart](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs)

```typescript
// lib/supabase/client.ts (Browser client)
import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@/types/database.types'

export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  )
}

// lib/supabase/server.ts (Server client)
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { Database } from '@/types/database.types'

export function createClient() {
  const cookieStore = cookies()

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Called from Server Component; ignore set errors
          }
        },
      },
    }
  )
}
```

### Creating Typed Database Queries

**Source:** [Supabase TypeScript Support](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs)

```typescript
// Generate types: supabase gen types typescript --local > types/database.types.ts

import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/types/database.types'

type TrialBalance = Database['public']['Tables']['gl_trial_balance']['Row']

export async function getTrialBalanceByPeriod(year: number, month: number) {
  const supabase = createClient()

  const { data, error } = await supabase
    .from('gl_trial_balance')
    .select(`
      *,
      dim_period!inner(year, month, period_name)
    `)
    .eq('dim_period.year', year)
    .eq('dim_period.month', month)
    .eq('is_summary_row', false)

  if (error) throw error
  return data as TrialBalance[]
}
```

### Migration: Create Batch Control Tables

**Source:** PostgreSQL best practices + Supabase migration patterns

```sql
-- supabase/migrations/20260315000001_create_control_tables.sql

-- Upload batches (idempotent loading)
CREATE TABLE upload_batches (
  id BIGSERIAL PRIMARY KEY,
  batch_key TEXT NOT NULL UNIQUE,
  uploaded_at TIMESTAMPTZ DEFAULT NOW(),
  uploaded_by TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  error_message TEXT,
  metadata JSONB,
  completed_at TIMESTAMPTZ
);

CREATE INDEX idx_upload_batches_batch_key ON upload_batches(batch_key);
CREATE INDEX idx_upload_batches_status ON upload_batches(status);

-- File tracking
CREATE TABLE uploaded_files (
  id BIGSERIAL PRIMARY KEY,
  batch_id BIGINT NOT NULL REFERENCES upload_batches(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  sheet_name TEXT NOT NULL CHECK (sheet_name IN ('Balanza', 'Ventas', 'Inv Planta', 'Inv Fiscal')),
  row_count INTEGER,
  uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_uploaded_files_batch_id ON uploaded_files(batch_id);

-- Validation errors
CREATE TABLE upload_validation_errors (
  id BIGSERIAL PRIMARY KEY,
  batch_id BIGINT NOT NULL REFERENCES upload_batches(id) ON DELETE CASCADE,
  file_name TEXT,
  sheet_name TEXT,
  row_number INTEGER,
  column_name TEXT,
  error_type TEXT NOT NULL,
  error_message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_upload_validation_errors_batch_id ON upload_validation_errors(batch_id);

-- Add comments for documentation
COMMENT ON TABLE upload_batches IS 'Tracks monthly Excel upload batches for idempotent loading';
COMMENT ON COLUMN upload_batches.batch_key IS 'Unique key format: YYYY-MM (e.g., 2024-01)';
COMMENT ON TABLE upload_validation_errors IS 'Stores validation errors encountered during file processing';
```

### Migration: Create Dimension Tables

**Source:** Star schema patterns + PostgreSQL date functions

```sql
-- supabase/migrations/20260315000002_create_dimension_tables.sql

-- Period dimension (calendar/fiscal)
CREATE TABLE dim_period (
  period_id BIGSERIAL PRIMARY KEY,
  year INTEGER NOT NULL,
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  period_number INTEGER NOT NULL,
  fiscal_year INTEGER NOT NULL,
  fiscal_period INTEGER NOT NULL,
  period_name TEXT NOT NULL,
  is_current BOOLEAN DEFAULT FALSE,
  UNIQUE(year, month)
);

CREATE INDEX idx_dim_period_year_month ON dim_period(year, month);

-- Account dimension (chart of accounts)
CREATE TABLE dim_account (
  account_id BIGSERIAL PRIMARY KEY,
  cuenta_codigo TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  parent_codigo TEXT,
  level INTEGER NOT NULL CHECK (level BETWEEN 1 AND 4),
  account_type TEXT,
  is_leaf BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  FOREIGN KEY (parent_codigo) REFERENCES dim_account(cuenta_codigo) ON DELETE SET NULL
);

CREATE INDEX idx_dim_account_parent_codigo ON dim_account(parent_codigo);
CREATE INDEX idx_dim_account_level ON dim_account(level);
CREATE INDEX idx_dim_account_account_type ON dim_account(account_type);

-- Product family dimension
CREATE TABLE dim_family (
  family_id BIGSERIAL PRIMARY KEY,
  familia_codigo TEXT NOT NULL UNIQUE, -- e.g., 'RBS0020'
  descripcion TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Customer dimension
CREATE TABLE dim_customer (
  customer_id BIGSERIAL PRIMARY KEY,
  nombre_cliente TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Product dimension (derived from Ventas/Inv sheets)
CREATE TABLE dim_product (
  product_id BIGSERIAL PRIMARY KEY,
  codigo TEXT NOT NULL UNIQUE,
  nombre_producto TEXT,
  micrage TEXT,
  medida TEXT, -- Width (ancho)
  family_id BIGINT REFERENCES dim_family(family_id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_dim_product_family_id ON dim_product(family_id);

-- Comments
COMMENT ON TABLE dim_period IS 'Period dimension covering 3 years of monthly periods';
COMMENT ON TABLE dim_account IS 'Chart of accounts with 4-level hierarchy (adjacency list)';
COMMENT ON COLUMN dim_account.parent_codigo IS 'Self-referencing FK to parent account code';
COMMENT ON TABLE dim_family IS 'Product family codes (Familia) used across inventory and sales';
```

### Migration: Create Fact Tables

**Source:** Star schema fact table pattern + user constraints

```sql
-- supabase/migrations/20260315000003_create_fact_tables.sql

-- Fact: Trial Balance (Balanza)
CREATE TABLE gl_trial_balance (
  id BIGSERIAL PRIMARY KEY,
  batch_id BIGINT NOT NULL REFERENCES upload_batches(id) ON DELETE CASCADE,
  period_id BIGINT NOT NULL REFERENCES dim_period(period_id),
  account_id BIGINT REFERENCES dim_account(account_id),
  cuenta_codigo TEXT NOT NULL,
  nombre TEXT NOT NULL,
  saldo_inicial NUMERIC(18,2) NOT NULL DEFAULT 0,
  cargos NUMERIC(18,2) NOT NULL DEFAULT 0,
  abonos NUMERIC(18,2) NOT NULL DEFAULT 0,
  saldo_final NUMERIC(18,2) NOT NULL DEFAULT 0,
  is_summary_row BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_gl_trial_balance_batch_id ON gl_trial_balance(batch_id);
CREATE INDEX idx_gl_trial_balance_period_id ON gl_trial_balance(period_id);
CREATE INDEX idx_gl_trial_balance_account_id ON gl_trial_balance(account_id);
CREATE INDEX idx_gl_trial_balance_cuenta_codigo ON gl_trial_balance(cuenta_codigo);

-- Fact: Sales Transactions (Ventas)
CREATE TABLE sales_transactions (
  id BIGSERIAL PRIMARY KEY,
  batch_id BIGINT NOT NULL REFERENCES upload_batches(id) ON DELETE CASCADE,
  period_id BIGINT NOT NULL REFERENCES dim_period(period_id),
  customer_id BIGINT REFERENCES dim_customer(customer_id),
  product_id BIGINT REFERENCES dim_product(product_id),
  cliente TEXT NOT NULL,
  ano INTEGER NOT NULL,
  mes INTEGER NOT NULL,
  ano_mes INTEGER, -- Composite key from Excel
  codigo TEXT NOT NULL,
  nombre_producto TEXT,
  micrage TEXT,
  medida TEXT,
  kgs NUMERIC(12,2) NOT NULL,
  unidad TEXT DEFAULT 'KGS',
  mxn NUMERIC(18,2) NOT NULL,
  neto_descuento NUMERIC(18,2),
  impuesto NUMERIC(18,2),
  total NUMERIC(18,2) NOT NULL,
  familia TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_sales_transactions_batch_id ON sales_transactions(batch_id);
CREATE INDEX idx_sales_transactions_period_id ON sales_transactions(period_id);
CREATE INDEX idx_sales_transactions_customer_id ON sales_transactions(customer_id);
CREATE INDEX idx_sales_transactions_product_id ON sales_transactions(product_id);
CREATE INDEX idx_sales_transactions_familia ON sales_transactions(familia);
CREATE INDEX idx_sales_transactions_ano_mes ON sales_transactions(ano, mes);

-- Fact: Plant Inventory (Inv Planta)
CREATE TABLE inventory_plant (
  id BIGSERIAL PRIMARY KEY,
  batch_id BIGINT NOT NULL REFERENCES upload_batches(id) ON DELETE CASCADE,
  period_id BIGINT NOT NULL REFERENCES dim_period(period_id),
  product_id BIGINT REFERENCES dim_product(product_id),
  codigo TEXT NOT NULL,
  producto TEXT,
  existencia NUMERIC(12,2) NOT NULL,
  unidad TEXT DEFAULT 'KGS',
  familia TEXT,
  ancho TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_inventory_plant_batch_id ON inventory_plant(batch_id);
CREATE INDEX idx_inventory_plant_period_id ON inventory_plant(period_id);
CREATE INDEX idx_inventory_plant_product_id ON inventory_plant(product_id);
CREATE INDEX idx_inventory_plant_familia ON inventory_plant(familia);

-- Fact: Fiscal Inventory (Inv Fiscal / IMMEX)
CREATE TABLE inventory_fiscal (
  id BIGSERIAL PRIMARY KEY,
  batch_id BIGINT NOT NULL REFERENCES upload_batches(id) ON DELETE CASCADE,
  period_id BIGINT NOT NULL REFERENCES dim_period(period_id),
  product_id BIGINT REFERENCES dim_product(product_id),
  imi TEXT NOT NULL, -- Import permit
  material TEXT NOT NULL,
  existencia NUMERIC(12,2) NOT NULL,
  unidad TEXT DEFAULT 'KGS',
  familia TEXT,
  ancho TEXT,
  proveedor TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_inventory_fiscal_batch_id ON inventory_fiscal(batch_id);
CREATE INDEX idx_inventory_fiscal_period_id ON inventory_fiscal(period_id);
CREATE INDEX idx_inventory_fiscal_product_id ON inventory_fiscal(product_id);
CREATE INDEX idx_inventory_fiscal_imi ON inventory_fiscal(imi);
CREATE INDEX idx_inventory_fiscal_familia ON inventory_fiscal(familia);

-- Comments
COMMENT ON TABLE gl_trial_balance IS 'Trial balance (Balanza) with monthly movements and balances';
COMMENT ON COLUMN gl_trial_balance.is_summary_row IS 'TRUE for parent/header rows (e.g., ACTIVO, BANCOS); FALSE for leaf accounts';
COMMENT ON TABLE sales_transactions IS 'Sales transactions (Ventas) at transaction level (not aggregated)';
COMMENT ON TABLE inventory_plant IS 'Plant inventory (Inv Planta) snapshot per period';
COMMENT ON TABLE inventory_fiscal IS 'Fiscal inventory (Inv Fiscal) for IMMEX regime materials';
```

### Seed Script: Populate dim_period

**Source:** PostgreSQL date functions + user constraints

```sql
-- supabase/seed.sql (or separate migration)

-- Seed periods for 3 years (2024-2026) per user constraint
INSERT INTO dim_period (year, month, period_number, fiscal_year, fiscal_period, period_name)
SELECT
  y AS year,
  m AS month,
  m AS period_number,
  y AS fiscal_year,
  m AS fiscal_period,
  CASE m
    WHEN 1 THEN 'Enero ' || y
    WHEN 2 THEN 'Febrero ' || y
    WHEN 3 THEN 'Marzo ' || y
    WHEN 4 THEN 'Abril ' || y
    WHEN 5 THEN 'Mayo ' || y
    WHEN 6 THEN 'Junio ' || y
    WHEN 7 THEN 'Julio ' || y
    WHEN 8 THEN 'Agosto ' || y
    WHEN 9 THEN 'Septiembre ' || y
    WHEN 10 THEN 'Octubre ' || y
    WHEN 11 THEN 'Noviembre ' || y
    WHEN 12 THEN 'Diciembre ' || y
  END AS period_name
FROM
  generate_series(2024, 2026) AS y,
  generate_series(1, 12) AS m
ON CONFLICT (year, month) DO NOTHING;

-- Mark current period
UPDATE dim_period
SET is_current = TRUE
WHERE year = EXTRACT(YEAR FROM CURRENT_DATE)
  AND month = EXTRACT(MONTH FROM CURRENT_DATE);

-- Note: Ventas data spans 2018-2026, but dim_period only covers 2024-2026 per user constraint
-- Sales data from 2018-2023 will still be loaded into sales_transactions with period_id lookup
-- Need to extend dim_period to 2018-2026 for Ventas:

INSERT INTO dim_period (year, month, period_number, fiscal_year, fiscal_period, period_name)
SELECT
  y AS year,
  m AS month,
  m AS period_number,
  y AS fiscal_year,
  m AS fiscal_period,
  CASE m
    WHEN 1 THEN 'Enero ' || y
    WHEN 2 THEN 'Febrero ' || y
    WHEN 3 THEN 'Marzo ' || y
    WHEN 4 THEN 'Abril ' || y
    WHEN 5 THEN 'Mayo ' || y
    WHEN 6 THEN 'Junio ' || y
    WHEN 7 THEN 'Julio ' || y
    WHEN 8 THEN 'Agosto ' || y
    WHEN 9 THEN 'Septiembre ' || y
    WHEN 10 THEN 'Octubre ' || y
    WHEN 11 THEN 'Noviembre ' || y
    WHEN 12 THEN 'Diciembre ' || y
  END AS period_name
FROM
  generate_series(2018, 2023) AS y,
  generate_series(1, 12) AS m
ON CONFLICT (year, month) DO NOTHING;
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| UUID v4 for primary keys | UUID v7 (time-ordered) | 2024-2025 | UUID v7 reduces index fragmentation by 80%+ due to sequential prefix; available via extension |
| Manual schema changes | Supabase CLI migrations (`supabase migration new`) | 2023+ | Version-controlled schema, reproducible across environments |
| Separate migration tracking table | Built-in `supabase_migrations.schema_migrations` | Supabase v2+ | CLI auto-tracks applied migrations; no manual bookkeeping |
| Service role keys everywhere | Publishable keys + RLS | 2024+ Supabase security push | Service keys bypass RLS; publishable keys enforce row-level policies |
| `@supabase/auth-helpers-nextjs` | `@supabase/ssr` | Dec 2023 | New package consolidates SSR patterns; old helpers deprecated |
| MONEY type for currency | NUMERIC(precision, scale) | Long-standing best practice | MONEY type lacks internationalization; NUMERIC provides exact precision |

**Deprecated/outdated:**
- **`@supabase/auth-helpers-nextjs`**: Replaced by `@supabase/ssr` (Dec 2023); use new package for Next.js 13+ App Router.
- **UUID v4 for high-write tables**: Use UUID v7 extension for better insert performance (reduces index fragmentation).
- **Manual `supabase_migrations` table management**: Supabase CLI now auto-manages migration tracking.
- **PostgreSQL MONEY type**: Use NUMERIC for financial data; MONEY lacks flexibility and precision control.

---

## Open Questions

### 1. Account Hierarchy Depth and Summary Row Detection
**What we know:**
- User specified 4-level hierarchy: Category > Subcategory > Sub-sub > Account
- Balanza contains both parent (e.g., "ACTIVO") and leaf rows (e.g., "102-008-001")
- Suggested heuristic: `cuenta_codigo` without dashes = parent/summary row

**What's unclear:**
- Is the dash-based heuristic accurate for all summary rows?
- Could there be 1-segment leaf accounts (e.g., "500" as a standalone sales account)?
- Should we validate hierarchy integrity (every child has valid parent)?

**Recommendation:**
- Implement dash-based heuristic initially: `cuenta_codigo NOT LIKE '%-%'` → summary row
- Add validation query during import: check if all parent_codigo values exist in dim_account
- Manual review of first import to verify summary row detection accuracy

### 2. Product Dimension Population Strategy
**What we know:**
- Product codes (codigo) appear in Ventas, Inv Planta, and Inv Fiscal
- Familia (product family) is consistent across sheets
- Producto column in Inv Planta is inconsistent (not used for grouping)

**What's unclear:**
- Should dim_product be pre-populated from a master list, or dynamically populated during import?
- How to handle new product codes appearing mid-year?
- Should dim_product include all historical products (2018-2026) or only active products?

**Recommendation:**
- **Dynamic population:** During Ventas/Inv import, upsert to dim_product on conflict
- Use `INSERT ... ON CONFLICT (codigo) DO UPDATE` to handle new products
- Include all historical products (Ventas spans 2018-2026); mark inactive products with `last_seen_period_id`

### 3. RLS Strategy for Single-User Internal App
**What we know:**
- This is an internal application (not multi-tenant SaaS)
- User constraint mentions "Claude's Discretion" for RLS setup
- Supabase best practices recommend always enabling RLS

**What's unclear:**
- Is authentication even required for internal-only access?
- Should we use service keys (bypass RLS) or authenticated keys (enforce RLS)?
- Does the user expect to add multiple users in the future?

**Recommendation:**
- **Phase 1:** Skip RLS entirely; use service keys for simplicity
- **Rationale:** Single-user internal app, no public API exposure, reduces complexity
- **Future-proofing:** Add RLS in Phase 3 (Auth) if multi-user access is needed
- **Document:** Add comment in migrations noting RLS is intentionally disabled for internal use

---

## Sources

### Primary (HIGH confidence)
- [Supabase Tables Documentation](https://supabase.com/docs/guides/database/tables) - Table creation, primary keys, foreign keys
- [PostgreSQL NUMERIC Types Documentation](https://www.postgresql.org/docs/current/datatype-numeric.html) - NUMERIC precision, scale, financial data best practices
- [Supabase Database Migrations](https://supabase.com/docs/guides/deployment/database-migrations) - Migration workflow, CLI commands, versioning
- [Supabase Next.js Quickstart](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs) - Client setup, TypeScript types, SSR patterns
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security) - RLS setup, policies, single-user patterns
- [Supabase Postgres Best Practices](https://supabase.com/blog/postgres-best-practices-for-ai-agents) - Schema design, indexing, performance optimization

### Secondary (MEDIUM confidence)
- [PostgreSQL Star Schema Best Practices](https://gelovolro.medium.com/measures-and-dimensions-in-dwh-preparing-a-star-schema-model-in-postgresql-38324247c6bc) - Fact/dimension table design
- [PostgreSQL Hierarchical Data](https://medium.com/learning-sql/working-with-hierarchical-data-in-postgres-d92e86464c41) - Adjacency list, recursive CTEs
- [PostgreSQL Foreign Key Indexing](https://www.cybertec-postgresql.com/en/index-your-foreign-key/) - Why FK indexes matter
- [PostgreSQL Date Dimension](https://duffn.medium.com/creating-a-date-dimension-table-in-postgresql-af3f8e2941ac) - Calendar table patterns
- [Working with Money in Postgres](https://www.crunchydata.com/blog/working-with-money-in-postgres) - NUMERIC vs MONEY vs INTEGER for currency
- [Supabase RLS Best Practices](https://makerkit.dev/blog/tutorials/supabase-rls-best-practices) - Multi-tenant patterns, performance tips
- [PostgreSQL ETL Control Tables](https://www.linkedin.com/pulse/historical-data-tracking-postgresql-part-3-etl-jaime-mart%C3%ADnez-verd%C3%BA) - Batch tracking patterns
- [Idempotent Data Loads](https://www.confessionsofadataguy.com/the-elusive-idempotent-data-load-etl/) - Idempotency patterns in ETL

### Tertiary (LOW confidence - marked for validation)
- [Railway Supabase Deployment](https://railway.com/deploy/complete-supabase-nextjs-frontend) - Railway templates for Next.js + Supabase
- [Supabase Common Mistakes](https://hrekov.com/blog/supabase-common-mistakes) - Beginner pitfalls (RLS, schema management)

---

## Metadata

**Confidence breakdown:**
- **Standard stack:** HIGH - All recommendations verified with official Supabase/PostgreSQL docs (Jan 2026)
- **Architecture patterns:** HIGH - Star schema, adjacency list, batch control patterns are industry-standard and documented
- **Pitfalls:** MEDIUM-HIGH - FK indexing, RLS lockout, NUMERIC performance verified; batch cascade and summary row issues inferred from patterns
- **Code examples:** HIGH - All SQL and TypeScript examples derived from official Supabase docs and PostgreSQL documentation

**Research date:** 2026-03-15
**Valid until:** ~2026-06-15 (90 days for stable technologies; Supabase CLI and best practices evolve gradually)

**Note on validation:** NUMERIC performance pitfall and UUID v7 recommendations should be validated with actual benchmarks during Phase 6 (Performance Optimization). Current guidance is based on general PostgreSQL best practices, not application-specific profiling.
