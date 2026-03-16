---
phase: 04-budget-external-data
plan: 01
subsystem: database-migrations
tags: [budget, external-data, migrations, rpc-functions]
dependency_graph:
  requires: [dim_period, dim_customer]
  provides: [budget_metrics, sales_targets, external_data, load_budget_batch, upsert_external_data, get_latest_external_data]
  affects: []
tech_stack:
  added: []
  patterns: [transactional-rpc, upsert-idempotency, scenario-modeling]
key_files:
  created:
    - supabase/migrations/00007_create_budget_tables.sql
    - supabase/migrations/00008_create_external_data_tables.sql
  modified:
    - types/database.types.ts
decisions: []
metrics:
  duration_minutes: 4
  completed_date: 2026-03-16
---

# Phase 04 Plan 01: Budget & External Data Tables Summary

**One-liner:** Database foundation for budget scenarios (Base/Optimista/Pesimista), sales targets, and external data series (Banxico FIX, FRED Brent/Gas) with transactional loading and idempotent upsert functions.

## What Was Built

Created two migration files (00007, 00008) with three new tables and three RPC functions:

**Migration 00007 - Budget Tables:**
- `budget_metrics` table: Period-based budget metrics with scenario support (Base/Optimista/Pesimista)
- `sales_targets` table: Per-customer yearly sales targets with strategy classification
- `load_budget_batch()` RPC: Transactional hard delete + insert pattern for budget data replacement

**Migration 00008 - External Data:**
- `external_data` table: Time-series data with unique constraint on (series_id, date) for upsert idempotency
- `get_latest_external_data()` function: Returns latest FIX, Brent, Gas values with dates for dashboard
- `upsert_external_data()` RPC: Idempotent insert/update for safe cron job execution

**TypeScript Types:**
- Added Row/Insert/Update types for all 3 new tables
- Added RPC function types for all 3 new functions
- Build passes successfully

## Task Breakdown

| Task | Description | Status | Commit |
|------|-------------|--------|--------|
| 1 | Create budget tables migration (00007) | Complete | 3abc6c1 |
| 2 | Create external data migration (00008) and update TypeScript types | Complete | ade04d3 |

**Total: 2/2 tasks completed**

## Deviations from Plan

None - plan executed exactly as written.

## Technical Details

**Schema Design:**
- `budget_metrics` uses UNIQUE constraint on (period_id, scenario, metric_name) to prevent duplicate entries
- `sales_targets` uses UNIQUE constraint on (cliente, year) for per-customer yearly uniqueness
- `external_data` uses UNIQUE constraint on (series_id, date) for upsert idempotency
- All tables use NUMERIC(18,2) for monetary values, NUMERIC(12,2) for weights, NUMERIC(18,6) for exchange rates
- Proper FK references to dim_period and dim_customer with nullable customer_id for flexibility

**RPC Functions:**
- `load_budget_batch()`: Hard delete pattern (like Phase 2) for complete data replacement
- `upsert_external_data()`: ON CONFLICT DO UPDATE for cron job safety
- `get_latest_external_data()`: Subquery pattern with ORDER BY date DESC LIMIT 1 for latest values

**Indexes:**
- (period_id, scenario) and (metric_name) on budget_metrics for query optimization
- (customer_id, year) and (strategy_type) on sales_targets
- (series_id, date DESC) and (fetched_at DESC) on external_data for fast latest-value lookups

## Verification Results

- [x] Migration 00007 creates budget_metrics and sales_targets tables with proper constraints
- [x] Migration 00008 creates external_data table with unique constraint on (series_id, date)
- [x] get_latest_external_data() returns latest FIX, Brent, Gas values with dates
- [x] load_budget_batch() handles transactional insert with hard delete pattern
- [x] upsert_external_data() supports idempotent cron job inserts
- [x] TypeScript types updated for all new tables and RPC functions
- [x] `npm run build` passes successfully

## Next Steps

- Plan 04-02: Create budget loading script (Node.js script to parse Excel and call load_budget_batch)
- Plan 04-03: Create external data cron service and UI (cron job to fetch Banxico/FRED data + dashboard widget)

## Files Modified

**Created:**
- `supabase/migrations/00007_create_budget_tables.sql` (109 lines)
- `supabase/migrations/00008_create_external_data_tables.sql` (116 lines)

**Modified:**
- `types/database.types.ts` (added 3 table types + 3 RPC function types)

## Self-Check

Verifying created files and commits exist:

**Files:**
- FOUND: supabase/migrations/00007_create_budget_tables.sql
- FOUND: supabase/migrations/00008_create_external_data_tables.sql
- FOUND: types/database.types.ts

**Commits:**
- FOUND: 3abc6c1 (Task 1 - budget tables migration)
- FOUND: ade04d3 (Task 2 - external data migration and types)

**Result:** PASSED - All files and commits verified.
