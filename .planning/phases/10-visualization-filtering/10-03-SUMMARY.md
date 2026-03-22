---
phase: 10-visualization-filtering
plan: 03
subsystem: visualization
tags: [comparison-charts, cash-cycle, waterfall, real-vs-py]
dependency_graph:
  requires: [10-01]
  provides: [cash-flow-comparison, capital-comparison, inventory-comparison, cash-cycle-waterfall]
  affects: [cash-flow-page, capital-page, inventory-page]
tech_stack:
  added: []
  patterns: [waterfall-chart, grouped-bar-chart, recharts-custom-shape]
key_files:
  created:
    - src/app/cashflow/components/CashCycleWaterfall.tsx
    - src/app/cashflow/components/CashFlowComparisonBars.tsx
    - src/app/capital/components/CapitalComparisonBars.tsx
    - src/app/inventory/components/InventoryComparisonBars.tsx
  modified:
    - src/lib/cashflow/types.ts
    - src/lib/cashflow/calculations.ts
    - src/lib/cashflow/account-ranges.ts
    - src/lib/cashflow/data-fetching.ts
    - src/app/cashflow/page.tsx
    - src/app/capital/page.tsx
    - src/app/inventory/components/InventoryClient.tsx
decisions:
  - key: cash-cycle-calculation
    summary: Use YTD annual totals for revenue/COGS in days calculation (not annualized)
    rationale: YTD data available, extrapolation not needed for partial-year periods
  - key: cash-cycle-account-ranges
    summary: Use first segment 105 for Clientes (CxC), 115 for Inventory, 201 for Proveedores (CxP)
    rationale: Matches chart of accounts structure per STATE.md
  - key: no-budget-comparison
    summary: Cash Flow and Inventory pages show only Real vs PY (no budget bars per D-02/D-03)
    rationale: Cash flow has no budget data, inventory budget not in scope
  - key: capital-page-structure
    summary: Capital page already fetched prior year data, no data-fetching changes needed
    rationale: Prior year balance sheet already computed in fetchCapitalPageData
metrics:
  duration_minutes: 4
  tasks_completed: 2
  files_created: 4
  files_modified: 7
  commits: 2
  completed_date: 2026-03-22
---

# Phase 10 Plan 03: Comparison Charts & Cash Cycle Summary

**One-liner:** Cash Flow, Capital, and Inventory pages now show Real vs PY comparison bars; Cash Flow includes cash conversion cycle waterfall (Dias CxC/Inv/CxP bridging to Ciclo de Efectivo).

## What Was Built

### Task 1: Cash Flow Page Enhancements
- **CashCycleData interface:** Added `diasCxC`, `diasInventario`, `diasCxP`, `cicloEfectivo` fields
- **computeCashCycle function:** Calculates working capital days using AR/Inventory/AP balances and annual revenue/COGS totals
- **CashCycleWaterfall component:** 4-bar waterfall chart showing:
  - Bar 1: Dias CxC (positive, accounts receivable days)
  - Bar 2: Dias Inventario (positive, inventory days)
  - Bar 3: Dias CxP (negative, accounts payable days)
  - Bar 4: Ciclo de Efectivo (total bar, net cash conversion cycle)
  - 4 KPI cards grid below chart displaying each metric
- **CashFlowComparisonBars component:** Grouped bars comparing Real vs PY for net cash flow (no budget per D-02)
- **Cash Flow page integration:** Added both components to page with proper data passing

### Task 2: Capital & Inventory Page Enhancements
- **CapitalComparisonBars component:** Grouped bars comparing 3 BS items (Activo Total, Pasivo Total, Capital Contable) Real vs PY
- **InventoryComparisonBars component:** Grouped bars comparing 3 inventory totals (Planta, Fiscal, Total) in TON Real vs PY
- **Capital page integration:** Added comparison bars after SolvencySummary and before BalanceSheetTable
- **Inventory page integration:** Added comparison bars to InventoryClient component after KPIs

## Technical Implementation

### Cash Conversion Cycle Calculation
```typescript
// Account ranges used:
clientes: { start: '105', end: '105' }     // Accounts Receivable
inventory: { start: '115', end: '119' }    // Inventory
accounts_payable: { start: '201', end: '201' } // Accounts Payable

// Formula:
diasCxC = accountsReceivable / (annualRevenue / 365)
diasInventario = inventory / (annualCOGS / 365)
diasCxP = accountsPayable / (annualCOGS / 365)
cicloEfectivo = diasCxC + diasInventario - diasCxP
```

Annual revenue and COGS are computed as sum of YTD monthly P&L values (not annualized).

### Waterfall Chart Pattern
- Custom shape renderer (`WaterfallBarShape`) for per-bar coloring:
  - Positive bars: `CHART_COLORS.actual` (blue)
  - Negative bars: `CHART_COLORS.budget` (green)
  - Total bar: `CHART_COLORS.operating` (amber)
- Range dataKey pattern from existing WaterfallSection (array of [start, end] for each bar)
- Spanish labels: "Dias CxC", "Dias Inventario", "Dias CxP", "Ciclo de Efectivo"
- Tooltip shows value in days and cumulative total

### Grouped Bar Charts
- All comparison charts use Recharts BarChart with categorical x-axis
- Two bars per category: "Actual" (blue) and "Año Anterior" (slate)
- No budget bars (per D-02/D-03)
- Capital chart uses `formatCurrencyMillion` for y-axis labels
- Inventory chart uses `formatWeight` for TON values

## Deviations from Plan

None - plan executed exactly as written.

## Verification Results

**TypeScript:** Passed (`npx tsc --noEmit`)

**Manual Checks:**
- CashCycleData interface added to types.ts ✓
- computeCashCycle export in calculations.ts ✓
- CashCycleWaterfall contains 'Ciclo de Conversion' and 'Dias CxC/Inventario/CxP' ✓
- CashFlowComparisonBars uses ComboChart with showBudget={false} ✓
- CapitalComparisonBars contains 'Activo Total', 'Pasivo Total', 'Capital Contable' ✓
- CapitalComparisonBars uses formatCurrencyMillion ✓
- InventoryComparisonBars contains 'Planta', 'Fiscal', 'Total' ✓
- All components imported in respective pages ✓

## Known Issues

None.

## Known Stubs

None - all data wired from existing data fetching functions.

## Next Steps

- Plan 10-04: Client-side filtering components (familia/producto/cliente/ancho filters)
- Plan 10-05: Advanced visualization (drill-down, heatmaps, time-series enhancements)

## Self-Check: PASSED

### Files Created
- [x] src/app/cashflow/components/CashCycleWaterfall.tsx exists
- [x] src/app/cashflow/components/CashFlowComparisonBars.tsx exists
- [x] src/app/capital/components/CapitalComparisonBars.tsx exists
- [x] src/app/inventory/components/InventoryComparisonBars.tsx exists

### Commits
- [x] d1ef2a1: Task 1 (cash flow enhancements)
- [x] e22b71b: Task 2 (capital and inventory comparison bars)

All files and commits verified present.
