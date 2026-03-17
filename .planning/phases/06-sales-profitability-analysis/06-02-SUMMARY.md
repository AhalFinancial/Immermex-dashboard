---
phase: 06-sales-profitability-analysis
plan: 02
subsystem: sales-page-ui
tags: [sales-page, charts, recharts, ui, comparison-tables, top-n-rankings]
dependencies:
  requires: [SALE-01, SALE-02, SALE-03, SALE-04, SALE-05, SALE-06, 06-01]
  provides: [SalesPage, SalesKPISummary, GroupedBarSection, ComparisonTable, TrendSection, TopClientsTable, TopProductsTable]
  affects: [src/app/sales/*, src/app/layout.tsx, src/app/dashboard/components/*]
tech_stack:
  added: []
  patterns: [Recharts grouped bars, area+line trends, multi-series line charts, YTD cumulative totals, route-aware selectors]
key_files:
  created:
    - src/app/sales/page.tsx
    - src/app/sales/components/SalesKPISummary.tsx
    - src/app/sales/components/GroupedBarSection.tsx
    - src/app/sales/components/ComparisonTable.tsx
    - src/app/sales/components/TrendSection.tsx
    - src/app/sales/components/TopClientsTable.tsx
    - src/app/sales/components/TopProductsTable.tsx
  modified:
    - src/app/layout.tsx
    - src/app/dashboard/components/PeriodSelector.tsx
    - src/app/dashboard/components/ScenarioSelector.tsx
    - src/app/dashboard/components/ViewToggle.tsx
decisions:
  - Section ordering follows LOCKED decision: Ventas TON, Ventas MXN, Precio/kg, Utilidad Bruta, Margenes, Resultado Financiero
  - YTD view computes cumulative totals for absolute metrics (ventas_ton, ventas_mxn, gross_profit, financial_result) while keeping margins as period values
  - ComparisonTable includes YTD Total row by default (shows aggregate deltas and percentages)
  - Made selectors route-aware using usePathname() for reusability across /dashboard and /sales
  - Margins section uses multi-line TrendSection followed by 3 separate ComparisonTables (one per margin type)
metrics:
  duration: 487 seconds
  tasks: 2
  files: 11
  commits: 2
completed: 2026-03-17
---

# Phase 6 Plan 02: Sales & Profitability Analysis Page Summary

Complete user-facing Sales & Profitability Analysis page at /sales with all 6 metric sections, KPI summary, comparison tables, top N rankings, and full integration with period/scenario/view selectors.

## Tasks Completed

### Task 1: Create reusable chart and table components
**Commit:** 51e5774

Created 6 reusable components for sales analysis visualization:

1. **SalesKPISummary.tsx** — KPI summary cards strip (6 metrics: Ventas TON, Ventas MXN, Margen Bruto, Precio/kg, Margen Operativo, Margen Neto)
2. **GroupedBarSection.tsx** — Grouped bar chart with 3 series (actual blue, prior year gray, budget green), CartesianGrid, formatted tooltips, responsive container
3. **ComparisonTable.tsx** — Full comparison table with 8 columns (Mes, Actual, Presupuesto, Delta Ppto, % Ppto, Año Anterior, Delta YoY, % YoY), color-coded deltas, YTD Total row with aggregate calculations
4. **TrendSection.tsx** — Dual-mode trend chart: single-series (area fill + dashed line for budget) or multi-series (multiple lines for margin comparison)
5. **TopClientsTable.tsx** — Top 10 clients ranked by revenue with YoY deltas for both TON and MXN
6. **TopProductsTable.tsx** — Top 10 products ranked by volume with YoY delta percentages

All components use CHART_COLORS constants and formatters from lib/charts/ for consistency. Handle null/empty data gracefully with em dashes and fallback messages.

**TypeScript Fixes:**
- Fixed Recharts Tooltip formatter type signature (value: unknown instead of value: number)
- Fixed TrendSection multi-series data transformation (destructure month_name to avoid key collision)

### Task 2: Create sales page with all sections assembled and add nav link
**Commit:** ab8b309

Built complete /sales page with full data integration:

**Page Structure (LOCKED ordering):**
1. Header with title "Ventas y Rentabilidad" and selector row (ViewToggle, PeriodSelector, ScenarioSelector)
2. KPI Summary Cards — latest month's key numbers
3. **Ventas TON** — GroupedBarSection + ComparisonTable (SALE-01)
4. **Ventas MXN** — GroupedBarSection + ComparisonTable (SALE-02)
5. **Precio Promedio/kg** — TrendSection (single series) + ComparisonTable (SALE-05)
6. **Utilidad Bruta** — GroupedBarSection + ComparisonTable (SALE-03)
7. **Margenes de Rentabilidad** — TrendSection (multi-series: Operating, EBITDA, Net) + 3 separate ComparisonTables (SALE-06)
8. **Resultado Financiero** — TrendSection + ComparisonTable (SALE-04)
9. **Top 10 Clientes** — TopClientsTable
10. **Top 10 Productos** — TopProductsTable

**YTD View Support:**
- Implemented computeYTD() helper to compute running totals for absolute metrics (ventas_ton, ventas_mxn, gross_profit, financial_result)
- Margins and ratios kept as period values (not cumulative)
- YTD Total row in ComparisonTable shows aggregate deltas for full visibility

**Selector Reusability:**
- Made PeriodSelector, ScenarioSelector, ViewToggle route-aware using usePathname()
- Selectors now preserve current page context (work on both /dashboard and /sales)
- No duplication — components fully reused from dashboard

**Navigation:**
- Added "Ventas" link in layout.tsx after "Dashboard"
- Link navigates to /sales with same selector pattern

**Data Fetching:**
- Parallel fetch: fetchSalesTimeSeries, fetchTopClients, fetchTopProducts
- Same searchParams pattern as dashboard (period, scenario, view)
- Same no-data empty state and error handling

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical Functionality] Made selectors route-aware**
- **Found during:** Task 2 implementation
- **Issue:** PeriodSelector, ScenarioSelector, ViewToggle hardcoded `/dashboard` in router.push(), breaking navigation on /sales page
- **Fix:** Added usePathname() import and replaced hardcoded path with pathname variable in all 3 selectors
- **Files modified:** PeriodSelector.tsx, ScenarioSelector.tsx, ViewToggle.tsx
- **Commit:** ab8b309
- **Reason:** Critical for sales page functionality — plan required "selectors reused from overview dashboard" but existing implementation was not reusable

## Verification Results

- [x] `npm run build` succeeds with /sales route in output (135 kB)
- [x] `npx tsc --noEmit` passes with zero errors
- [x] All 6 chart components created and export their named exports
- [x] All chart components import CHART_COLORS (not hardcoded colors)
- [x] ComparisonTable shows 8 columns: Mes | Actual | Presupuesto | Delta Ppto | % Ppto | Ano Anterior | Delta YoY | % YoY
- [x] Section ordering matches LOCKED decision from plan
- [x] Selectors reused from dashboard (not duplicated)
- [x] Nav link to /sales exists in layout.tsx (after Dashboard)
- [x] Route-aware selectors work correctly on both /dashboard and /sales

## Success Criteria

- [x] User navigates to /sales and sees KPI summary strip, 6 chart+table sections in correct order, and Top N tables
- [x] Charts display 3 series (actual blue, prior year gray, budget green) for bar charts
- [x] Trend charts display area+line for single series (Precio/kg, Resultado Financiero)
- [x] Trend charts display multi-line for margins section (Operating, EBITDA, Net)
- [x] Tables show full comparison columns with formatted deltas and color-coding
- [x] Top 10 clients and products show ranked tables with YoY columns
- [x] Period, scenario, and view selectors work correctly (update URL params, trigger re-render, stay on current page)
- [x] Currency values have no decimals per user preference
- [x] Weights displayed in TON (data stored in KGS, divided by 1000)
- [x] YTD view shows cumulative totals for absolute metrics, period values for margins

## Next Steps

Phase 6 Plan 02 complete. All SALE-01 through SALE-06 requirements delivered in production-ready Sales & Profitability Analysis page.

Next plan (if any) would be Plan 03 in this phase, or move to Phase 7 per roadmap.

## Self-Check: PASSED

### Files Created
- [x] src/app/sales/page.tsx (exists, 301 lines)
- [x] src/app/sales/components/SalesKPISummary.tsx (exists, 48 lines)
- [x] src/app/sales/components/GroupedBarSection.tsx (exists, 100 lines)
- [x] src/app/sales/components/ComparisonTable.tsx (exists, 203 lines)
- [x] src/app/sales/components/TrendSection.tsx (exists, 132 lines)
- [x] src/app/sales/components/TopClientsTable.tsx (exists, 82 lines)
- [x] src/app/sales/components/TopProductsTable.tsx (exists, 60 lines)

### Files Modified
- [x] src/app/layout.tsx (modified, exists)
- [x] src/app/dashboard/components/PeriodSelector.tsx (modified, exists)
- [x] src/app/dashboard/components/ScenarioSelector.tsx (modified, exists)
- [x] src/app/dashboard/components/ViewToggle.tsx (modified, exists)

### Commits Created
- [x] 51e5774 (Task 1: reusable chart and table components)
- [x] ab8b309 (Task 2: sales page with all sections and nav link)
