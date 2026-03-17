---
phase: 06-sales-profitability-analysis
plan: 01
subsystem: sales-data-layer
tags: [data-fetching, calculations, types, charts, recharts, date-fns]
dependencies:
  requires: [SALE-01, SALE-02, SALE-03, SALE-04, SALE-05, SALE-06]
  provides: [SalesTimeSeriesData, MonthlyPL, TopClient, TopProduct, CHART_COLORS, formatters]
  affects: [src/lib/sales/*, src/lib/charts/*]
tech_stack:
  added: [recharts@3.8.0, date-fns@4.1.0]
  patterns: [Supabase pagination, monthly P&L delta from cumulative YTD TB, time-series aggregation]
key_files:
  created:
    - src/lib/sales/types.ts
    - src/lib/sales/data-fetching.ts
    - src/lib/sales/calculations.ts
    - src/lib/charts/colors.ts
    - src/lib/charts/formatters.ts
  modified:
    - package.json
    - package-lock.json
decisions:
  - Budget metric mapping: toneladas_vendidas, ventas_mxn, utilidad_bruta, precio_material
  - EBITDA uses Operating Income as proxy (depreciation not tracked separately)
  - All sales queries use pagination to handle 1000-row Supabase limit
  - Chart colors centralized for consistency across all Phase 6 components
metrics:
  duration: 297 seconds
  tasks: 2
  files: 7
  commits: 2
completed: 2026-03-17
---

# Phase 6 Plan 01: Sales Data Layer Summary

Complete data infrastructure for Phase 6 sales and profitability analysis with time-series fetching, monthly P&L calculations from cumulative YTD trial balance, centralized chart utilities, and top N rankings.

## Tasks Completed

### Task 1: Install dependencies and create types + chart utilities
**Commit:** bc9f613

- Installed recharts (^3.8.0) and date-fns (^4.1.0)
- Created comprehensive type definitions (MonthlyMetric, SalesTimeSeriesData, MonthlyPL, TopClient, TopProduct)
- Created CHART_COLORS with centralized palette for actual/budget/prior_year and margin series
- Created formatters: Spanish month names (full and abbreviation), currency (no decimals), weight (TON), percentage (1 decimal), number formatting

**Key Files:**
- src/lib/sales/types.ts — 5 type definitions (72 lines)
- src/lib/charts/colors.ts — Color palette with 13 constants
- src/lib/charts/formatters.ts — 6 formatting functions with es-MX locale

### Task 2: Create time-series data fetching and monthly P&L calculations
**Commit:** 9e2d338

- Implemented computeMonthlyPLSeries: computes single-month P&L by subtracting prior month YTD from current month YTD TB
- Implemented fetchSalesTimeSeries: fetches 9 metric time-series (ventas_ton, ventas_mxn, gross_profit, gross_margin_pct, precio_kg, operating_margin, ebitda_margin, net_margin, financial_result) with budget and YoY comparisons
- Implemented fetchTopClients: top 10 clients by revenue with YoY delta percentages
- Implemented fetchTopProducts: top 10 products by volume with YoY delta percentages
- Created pagination helpers: fetchTrialBalancePaginated and fetchSalesRowsPaginated (handles 1000-row Supabase limit)
- Created aggregateSalesByMonth: GROUP BY mes aggregation for sales data
- Reused sumAccountRange from existing kpi/calculations (no duplication)

**Key Files:**
- src/lib/sales/calculations.ts — Monthly P&L computation (75 lines)
- src/lib/sales/data-fetching.ts — Time-series and top N queries (545 lines)

**Technical Details:**
- All sales queries use fetchSalesRowsPaginated (full-year queries exceed 1000 rows)
- Trial balance queries use fetchTrialBalancePaginated (inherited pattern from Phase 5)
- Budget metric mapping: toneladas_vendidas (sales ton), ventas_mxn (revenue), utilidad_bruta (gross profit), precio_material (unit price)
- Margins (operating, EBITDA, net) have no budget values (budget_metrics only has absolute values)
- EBITDA computed as Operating Income (depreciation not tracked separately in chart of accounts)
- Monthly P&L delta: current_month_TB - prior_month_TB for single-month figures (TB is cumulative YTD)

## Deviations from Plan

None - plan executed exactly as written.

## Verification Results

- [x] `npm run build` succeeds with zero errors
- [x] `npx tsc --noEmit` passes
- [x] recharts and date-fns in package.json dependencies
- [x] All 6 files exist under src/lib/sales/ and src/lib/charts/
- [x] sumAccountRange is correctly imported from existing kpi/calculations.ts (not duplicated)

All exports verified:
- `fetchSalesTimeSeries`, `fetchTopClients`, `fetchTopProducts` from data-fetching.ts
- `computeMonthlyPLSeries` from calculations.ts
- `CHART_COLORS` from colors.ts
- `getSpanishMonthName`, `formatCurrency`, `formatWeight`, `formatPercentage`, `formatNumber` from formatters.ts

## Success Criteria

- [x] Data layer is complete and type-safe for all 9 monthly metrics + Top N queries
- [x] Monthly P&L delta logic correctly handles cumulative YTD trial balance
- [x] Chart colors are centralized in one file
- [x] Formatters handle Spanish month names, currency, weight, and percentage
- [x] No runtime dependency on UI components (pure data/calculation logic)

## Next Steps

Ready for Plan 02: Build sales overview charts (time-series line/area charts, margin comparison chart, top clients/products tables).

All chart components will consume this data layer for consistent calculations and formatting.

## Self-Check: PASSED

### Files Created
- [x] src/lib/sales/types.ts (exists)
- [x] src/lib/sales/data-fetching.ts (exists)
- [x] src/lib/sales/calculations.ts (exists)
- [x] src/lib/charts/colors.ts (exists)
- [x] src/lib/charts/formatters.ts (exists)
- [x] package.json (modified, exists)
- [x] package-lock.json (modified, exists)

### Commits Created
- [x] bc9f613 (Task 1: types and chart utilities)
- [x] 9e2d338 (Task 2: data fetching and calculations)
