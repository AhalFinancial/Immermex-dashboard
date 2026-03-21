---
phase: 07-cash-flow-liquidity
plan: 03
subsystem: cashflow-enhancements
tags: [ui, financial-statement, stacked-bars, rolling-liquidity, ad-hoc]
dependency_graph:
  requires: [cashflow-data-layer, cashflow-ui]
  provides: [cash-flow-statement-table, stacked-bar-chart, rolling-liquidity, prior-year-full-data]
  affects: [cashflow-page, data-fetching]
tech_stack:
  added: []
  patterns: [financial-statement-table, stacked-bar-chart, rolling-window]
key_files:
  created:
    - src/app/cashflow/components/CashFlowStatement.tsx
  modified:
    - src/app/cashflow/components/MonthlyCashFlowSection.tsx
    - src/app/cashflow/components/LiquiditySection.tsx
    - src/app/cashflow/page.tsx
    - src/lib/cashflow/data-fetching.ts
    - src/lib/cashflow/types.ts
decisions:
  - title: "Financial statement table format (not chart) for cash flow"
    rationale: "User requested estado de flujo de efectivo in traditional financial statement layout — rows as line items, columns as months + total"
    outcome: "CashFlowStatement component with month-by-month columns, yearly total, and activity breakdown"
  - title: "Stacked columns by activity type replace net cash flow bars"
    rationale: "User requested breakdown by operating/investing/financing instead of single net bar"
    outcome: "MonthlyCashFlowSection uses stacked Bar components with color-coded activity types"
  - title: "12-month rolling window for liquidity trend"
    rationale: "User requested 12-month rolling instead of current-year-only view"
    outcome: "LiquiditySeries built from prior year months (month+1..12) + current year (1..month)"
  - title: "Full prior year data fetch (all 12 months)"
    rationale: "Prior year was limited to months <= current month, missing March-December for YoY comparison"
    outcome: "priorAllPeriods fetches all 12 months; priorRollingTBs derived as subset for liquidity"
  - title: "Remove YoY comparison table"
    rationale: "User determined it doesn't add value — financial statement table supersedes it"
    outcome: "Table removed from MonthlyCashFlowSection, only stacked bar chart remains"
  - title: "No + sign on positive values in statement"
    rationale: "Financial statement convention — only negatives carry sign"
    outcome: "fmt() uses default signDisplay instead of 'exceptZero'"
metrics:
  duration_minutes: ~30
  tasks_completed: 5
  files_created: 1
  files_modified: 5
  commits: 1
  lines_of_code: ~354
completed_date: 2026-03-21
---

# Phase 07 Plan 03: Cash Flow Enhancements (Ad-hoc Session)

**One-liner:** User-driven enhancements to /cashflow page — financial statement table, stacked activity bars with prior year, 12-month rolling liquidity, and UI polish.

## What Was Built

**1. CashFlowStatement component (new file)**
- Financial statement table format: rows = line items, columns = 12 months + yearly total
- Activity sections: Actividades de Operacion, Inversion, Financiamiento
- Line items: Utilidad Neta, Cuentas por Cobrar, Inventario, Cuentas por Pagar, Activos Fijos, Deuda
- Subtotal rows (Flujo de Operacion/Inversion/Financiamiento) with slate-100 shading
- Total row (Flujo Neto de Efectivo) with slate-200 shading
- Values in miles MXN, negatives in red, no + sign on positives
- Sticky first column for horizontal scrolling
- Placed below the monthly bar chart on /cashflow page

**2. Stacked bar chart (rewrite of MonthlyCashFlowSection)**
- Replaced single net cash flow bars with stacked columns:
  - Operating (blue-500), Investing (amber-500), Financing (violet-500)
  - Prior year: lighter variants (blue-300, amber-300, violet-300)
- Added KPI summary cards above chart: Flujo Neto, Operacion, Inversion, Financiamiento
- X-axis labels: 3-letter Spanish abbreviations with interval={0}
- ReferenceLine at y=0 for clarity

**3. 12-month rolling liquidity chart**
- Changed from current-year-only to rolling 12-month window
- Series: prior year months after current month + current year months up to current month
- Labels show month abbreviation + 2-digit year (e.g., "Abr 25")
- Added `year` and `label` fields to LiquiditySeriesPoint type

**4. Full prior year data fetch**
- Changed `priorYTDPeriods` (months 1..current) to `priorAllPeriods` (all 12 months)
- Enables full year-over-year comparison in stacked chart
- priorRollingTBs derived as subset (months > current) for liquidity rolling window
- Added `cashFlowSeries` and `priorYearCashFlowSeries` to CashFlowPageData type

**5. Removed YoY comparison table**
- Deleted table from MonthlyCashFlowSection (replaced by CashFlowStatement)
- Removed unused Table component imports

## Deviations from Plan

This was an ad-hoc enhancement session (no formal PLAN.md). All changes were user-directed iteratively.

## Self-Check: PASSED

- CashFlowStatement.tsx created and renders on /cashflow
- MonthlyCashFlowSection shows stacked bars with prior year
- LiquiditySection uses 12-month rolling data
- All pages return 200, no compilation errors
- Commit 3a57d0a captures all changes
