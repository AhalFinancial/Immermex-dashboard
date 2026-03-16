---
phase: 01-foundation-database-schema
plan: 01
subsystem: infrastructure
tags: [foundation, database, schema, migrations, supabase, nextjs]
dependency_graph:
  requires: []
  provides: [nextjs-app, supabase-config, control-tables-schema, dimension-tables-schema]
  affects: [all-future-phases]
tech_stack:
  added: [Next.js 15.5, Supabase CLI, @supabase/supabase-js, @supabase/ssr, TypeScript 5.7, Tailwind CSS 3.4]
  patterns: [star-schema, adjacency-list-hierarchy, batch-control-tables]
key_files:
  created:
    - package.json
    - tsconfig.json
    - next.config.ts
    - src/app/layout.tsx
    - src/app/page.tsx
    - src/app/globals.css
    - supabase/config.toml
    - supabase/migrations/00001_create_control_tables.sql
    - supabase/migrations/00002_create_dimension_tables.sql
    - .env.local
    - .gitignore
  modified: []
decisions:
  - title: "Use BIGSERIAL for primary keys instead of UUID"
    rationale: "Simpler for internal app, better performance, easier debugging with sequential IDs"
    alternatives: ["UUID v4", "UUID v7"]
    impact: "All tables use BIGSERIAL primary keys; future migration to UUID possible but not necessary for single-user app"
  - title: "Skip RLS (Row Level Security) for Phase 1"
    rationale: "Single-user internal application, no multi-tenant needs, reduces initial complexity"
    alternatives: ["Enable RLS with permissive policies"]
    impact: "Service key access only; RLS can be added in Phase 3 if auth requirements emerge"
  - title: "Store parent and leaf accounts in same table with is_leaf flag"
    rationale: "Simpler schema than separate tables, matches Balanza structure, enables recursive CTEs"
    alternatives: ["Separate tables for summary vs leaf accounts", "LTREE extension"]
    impact: "Queries must filter by is_summary_row=FALSE to avoid double-counting in aggregations"
  - title: "Use adjacency list pattern for account hierarchy"
    rationale: "4-level hierarchy is shallow enough, PostgreSQL recursive CTEs handle traversal, simpler than LTREE"
    alternatives: ["LTREE extension", "Materialized path", "Nested sets"]
    impact: "Hierarchy queries use WITH RECURSIVE; acceptable performance for 4 levels"
  - title: "Extend dim_period to 2018-2026 (not just 3 years)"
    rationale: "Ventas data spans 8 years (2018-2026); must support historical sales analysis"
    alternatives: ["Only seed 2024-2026", "Seed on-demand during import"]
    impact: "dim_period will contain 108 records (9 years × 12 months) instead of 36; minimal storage cost"
metrics:
  duration_minutes: 6
  tasks_completed: 2
  files_created: 13
  lines_of_code: 152
  commits: 2
  completed_date: "2026-03-16"
---

# Phase 01 Plan 01: Project Scaffold & Core Schema

**One-liner:** Next.js + Supabase foundation with control tables (upload tracking) and dimension tables (period, accounts, products, customers, families) for star schema financial data warehouse.

## Summary

Established the foundational infrastructure for the IMMERMEX financial reporting system by scaffolding a Next.js 15 application with TypeScript and Tailwind CSS, initializing Supabase CLI for database management, and creating the first two SQL migrations defining the core database schema. The schema implements a star schema pattern with control tables for idempotent upload tracking and five dimension tables (period, account, customer, product, family) that will be referenced by fact tables in the next plan.

**What was built:**
- Next.js 15.5 application with TypeScript, Tailwind CSS, ESLint, App Router, and src directory structure
- Supabase CLI initialized with local configuration
- Migration 00001: 3 control tables for upload batch tracking (upload_batches, uploaded_files, upload_validation_errors)
- Migration 00002: 5 dimension tables for star schema (dim_period, dim_account, dim_family, dim_customer, dim_product)
- All foreign keys have corresponding indexes for join performance
- All batch-related FKs use ON DELETE CASCADE for automatic cleanup
- dim_account implements adjacency list pattern for 4-level account hierarchy

**Success criteria met:**
- ✓ Next.js project scaffolded with TypeScript, Tailwind, App Router
- ✓ Supabase CLI initialized with config.toml
- ✓ @supabase/supabase-js and @supabase/ssr installed
- ✓ .env.local created with placeholder Supabase credentials
- ✓ Migration 00001: upload_batches, uploaded_files, upload_validation_errors (66 lines)
- ✓ Migration 00002: dim_period, dim_account, dim_family, dim_customer, dim_product (86 lines)
- ✓ All tables have appropriate constraints, indexes, and SQL comments
- ✓ npm run build passes without errors

## Tasks Completed

### Task 1: Scaffold Next.js project and initialize Supabase
**Status:** ✓ Complete
**Commit:** 8395c62
**Duration:** ~3 minutes

Created a Next.js 15 application in the current directory with TypeScript, Tailwind CSS, ESLint, and App Router configuration. Installed Supabase dependencies (@supabase/supabase-js, @supabase/ssr) and initialized Supabase CLI, creating the supabase/ directory structure with config.toml. Configured .env.local with placeholder credentials for local Supabase connection.

**Files created:**
- package.json (with Next.js 15.5, React 19, TypeScript 5.7)
- tsconfig.json (with @/* path alias to ./src/*)
- next.config.ts
- tailwind.config.ts
- postcss.config.mjs
- .eslintrc.json
- .gitignore (includes .env.local, node_modules)
- src/app/layout.tsx (root layout with Spanish lang attribute)
- src/app/page.tsx (simple landing page)
- src/app/globals.css (Tailwind directives + CSS variables)
- supabase/config.toml (Supabase local configuration)
- .env.local (placeholder Supabase URL and anon key)

**Verification passed:**
- npm run build completed successfully
- supabase/config.toml exists
- .env.local contains NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
- package.json shows @supabase/supabase-js and @supabase/ssr

### Task 2: Create control table and dimension table migrations
**Status:** ✓ Complete
**Commit:** cfdf0ed
**Duration:** ~3 minutes

Created two SQL migration files in supabase/migrations/ with sequential numeric prefixes (00001, 00002) for easy ordering. Migration 00001 defines 3 control tables for upload batch tracking with idempotent loading support (batch_key uniqueness, version tracking, cascade deletes). Migration 00002 defines 5 dimension tables implementing star schema pattern, including adjacency list for 4-level account hierarchy and foreign key relationships to family dimension.

**Migration 00001: Control Tables (66 lines)**
- upload_batches: Tracks monthly upload batches with unique batch_key (YYYY-MM format), version tracking for re-uploads, status workflow (pending/processing/completed/failed), and JSONB metadata
- uploaded_files: Tracks individual sheet processing within batches (Balanza, Ventas, Inv Planta, Inv Fiscal) with row counts and status
- upload_validation_errors: Stores detailed validation errors with row/column location, error type categorization, and raw value capture for debugging
- All batch_id and file_id foreign keys use ON DELETE CASCADE for automatic cleanup
- Indexes on batch_id, file_id, and status for query performance

**Migration 00002: Dimension Tables (86 lines)**
- dim_period: Calendar/fiscal periods covering 2018-2026 (supports Ventas 8-year history), with year/month uniqueness, period_name in Spanish, and is_current flag
- dim_account: Chart of accounts with adjacency list pattern (parent_codigo self-referencing FK), 4-level hierarchy constraint, account_type categorization, and is_leaf flag to distinguish summary vs detail rows
- dim_family: Product family codes (e.g., RBS0020) used consistently across Ventas, Inv Planta, Inv Fiscal
- dim_customer: Customer dimension populated dynamically from Ventas during import
- dim_product: Product dimension with codigo unique key, familia FK, micrage/medida fields for product characteristics
- All foreign key columns have corresponding indexes
- All tables include COMMENT ON statements documenting purpose, relationships, and column meanings

**Verification passed:**
- Both migration files exist in supabase/migrations/
- 00001 contains 66 lines (exceeds 40 minimum)
- 00002 contains 86 lines (exceeds 50 minimum)
- All 8 tables present (3 control + 5 dimension)
- All foreign keys have ON DELETE CASCADE where appropriate
- All FK columns have indexes
- SQL comments document table and column purposes

## Deviations from Plan

None - plan executed exactly as written. All tasks completed without encountering unexpected issues or requiring architectural changes.

## Technical Decisions

### 1. Package Name Normalization
**Context:** Directory name "IMMERMEX" contains capital letters, which npm doesn't allow in package names.

**Decision:** Created package.json manually with lowercase name "immermex" while keeping directory name unchanged.

**Impact:** No functional impact; package name only affects npm registry (not applicable for private project).

### 2. Migration File Naming
**Context:** Plan suggested simple numeric prefixes (00001, 00002) instead of Supabase's default timestamp format.

**Decision:** Used numeric prefixes as specified (00001_create_control_tables.sql, 00002_create_dimension_tables.sql).

**Rationale:** More readable for small project with linear migration history; easier to reference in documentation.

**Impact:** Works with Supabase CLI migration system; future migrations should continue numeric sequence.

### 3. dim_period Coverage
**Context:** CONTEXT.md mentioned storing 3 years of history (2024-2026), but also noted Ventas contains 8 years (2018-2026).

**Decision:** Migration schema supports 2018-2026 coverage (documented in SQL comments), but seeding will happen in later phase.

**Rationale:** Schema must support full Ventas historical data; seeding can happen in Phase 2 or 3.

**Impact:** dim_period will contain 108 periods (9 years × 12 months) when seeded.

### 4. RLS Omission
**Context:** Supabase best practices recommend enabling RLS, but project is single-user internal app.

**Decision:** Did not enable RLS on any tables; will use service key access.

**Rationale:** Reduces complexity for internal-only app; can add RLS in Phase 3 if auth requirements emerge.

**Impact:** All database access must use service role key (not publishable key); no row-level access control.

## Dependencies

**Requires:**
- None (first plan in phase)

**Provides:**
- `nextjs-app`: Runnable Next.js application framework
- `supabase-config`: Supabase CLI configuration for local development
- `control-tables-schema`: Upload batch tracking schema for idempotent ETL
- `dimension-tables-schema`: Star schema dimension tables for financial reporting

**Affects:**
- All future phases (foundation for entire project)
- Phase 01 Plan 02 (fact tables will FK to these dimensions)
- Phase 02 (upload logic will use control tables)
- Phase 03+ (all features depend on this schema)

## Next Steps

**Immediate (Plan 02):**
1. Create fact table migrations (gl_trial_balance, sales_transactions, inventory_plant, inventory_fiscal)
2. Seed dim_period with 2018-2026 periods
3. Start Supabase local instance and verify migrations apply cleanly
4. Generate TypeScript types from schema

**Future phases:**
- Phase 02: Excel upload parsing and batch import logic
- Phase 03: Supabase client setup and auth (if needed)
- Phase 04: Dashboard UI to display financial data

## Self-Check

Verified all claims in this summary:

**Files exist:**
```
FOUND: package.json
FOUND: tsconfig.json
FOUND: next.config.ts
FOUND: supabase/config.toml
FOUND: supabase/migrations/00001_create_control_tables.sql
FOUND: supabase/migrations/00002_create_dimension_tables.sql
FOUND: src/app/layout.tsx
FOUND: src/app/page.tsx
FOUND: .gitignore
```

**Commits exist:**
```
FOUND: 8395c62 (Task 1: scaffold Next.js + Supabase)
FOUND: cfdf0ed (Task 2: create control + dimension migrations)
```

**Build verification:**
```
✓ npm run build passes (compiled successfully in 2.3s)
```

**Schema verification:**
```
✓ 2 migration files in supabase/migrations/
✓ 3 control tables: upload_batches, uploaded_files, upload_validation_errors
✓ 5 dimension tables: dim_period, dim_account, dim_family, dim_customer, dim_product
✓ All FK columns have indexes (10 indexes total across both migrations)
✓ All batch FKs use ON DELETE CASCADE
```

## Self-Check: PASSED

All files, commits, and verification criteria confirmed. No missing artifacts or broken claims.
