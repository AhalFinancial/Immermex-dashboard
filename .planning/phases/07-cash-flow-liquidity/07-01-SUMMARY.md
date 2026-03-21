---
phase: 07-cash-flow-liquidity
plan: 01
subsystem: cashflow-data-layer
tags: [vitest, tdd, calculations, liquidity, break-even, waterfall, data-fetching]
dependency_graph:
  requires: [kpi-calculations, sales-calculations, supabase-server]
  provides: [cash-flow-calculations, liquidity-metrics, break-even-analysis, waterfall-transform, cash-flow-data-fetching]
  affects: [07-02-ui]
tech_stack:
  added: [vitest@4.1.0]
  patterns: [tdd, pagination, indirect-cash-flow-method, contribution-margin]
key_files:
  created:
    - vitest.config.ts
    - src/lib/cashflow/types.ts
    - src/lib/cashflow/account-ranges.ts
    - src/lib/cashflow/calculations.ts
    - src/lib/cashflow/data-fetching.ts
    - tests/lib/cashflow/cash-flow.test.ts
    - tests/lib/cashflow/liquidity.test.ts
    - tests/lib/cashflow/break-even.test.ts
  modified:
    - package.json (test scripts + vitest dependency)
    - package-lock.json
decisions:
  - title: "Use Vitest for test infrastructure"
    rationale: "Fast, modern, native ESM support, path alias support"
    outcome: "vitest@4.1.0 installed, all tests passing"
  - title: "Indirect method for cash flow"
    rationale: "Trial balance provides balance sheet deltas, not direct CF statement"
    outcome: "Working capital adjustments computed from TB deltas"
  - title: "Prueba acida excludes inventory"
    rationale: "Per D-07 in validation spec, inventory is not liquid"
    outcome: "(Current Assets - Inventory) / Current Liabilities"
  - title: "COGS = variable costs, OpEx = fixed costs"
    rationale: "Per D-09 in validation spec for break-even analysis"
    outcome: "BEP = Fixed Costs / Contribution Margin Ratio"
  - title: "Waterfall uses Spanish labels"
    rationale: "Per UI-SPEC copywriting contract"
    outcome: "Labels: Utilidad Neta, Cuentas por Cobrar, Inventario, Cuentas por Pagar, Inversion, Financiamiento, Flujo Neto de Efectivo"
metrics:
  duration_minutes: 9
  tasks_completed: 3
  files_created: 8
  files_modified: 2
  test_files: 3
  test_cases: 11
  commits: 3
  lines_of_code: ~850
completed_date: 2026-03-21
---

# Phase 07 Plan 01: Cash Flow Data Layer Summary

**One-liner:** Vitest TDD infrastructure with complete cash flow calculations (indirect method, liquidity ratios, break-even MXN/TON, waterfall transform) and paginated data fetching.

## What Was Built

**Test Infrastructure (Task 1):**
- Installed Vitest 4.1.0 as test runner
- Created vitest.config.ts with path alias support (@/ → ./src)
- Added `test` and `test:run` scripts to package.json
- Defined type contracts: CashFlowData, LiquidityMetrics, BreakEvenData, WaterfallBar, CashFlowMonthlyMetric, CashFlowPageData
- Defined account range constants for all cash flow line items (14 ranges)

**Calculation Functions (Task 2 - TDD):**
1. `computeMonthlyCashFlow`: Indirect method cash flow from trial balance deltas
   - Operating activities: Net income adjusted for working capital changes
   - Investing activities: Fixed asset deltas (capex)
   - Financing activities: Debt deltas
   - January edge case: Zero WC adjustments (no prior month)
   - Working capital direction: AR increase = outflow, AP increase = inflow

2. `computeLiquidityMetrics`: Four liquidity ratios from balance sheet
   - Razon Circulante: Current Assets / Current Liabilities
   - Prueba Acida: (Current Assets - Inventory) / Current Liabilities
   - Capital de Trabajo: Current Assets - Current Liabilities (absolute MXN)
   - Capital de Trabajo Ratio: Working Capital / Total Assets
   - Division-by-zero guard: Returns 0 (not Infinity)

3. `computeBreakEven`: Break-even point in MXN and TON
   - Fixed costs = OpEx (600-699)
   - Variable costs = COGS (500-599)
   - Contribution margin ratio = (Revenue - COGS) / Revenue
   - BEP MXN = Fixed Costs / Contribution Margin Ratio
   - BEP TON = Fixed Costs / Contribution per TON
   - Zero contribution margin guard: Returns 0

4. `transformToWaterfall`: Cumulative waterfall data for Recharts
   - 7 bars: Net Income → AR → Inv → AP → Investing → Financing → Net Total
   - Spanish labels per UI-SPEC
   - Cumulative range calculation: Each bar starts where previous ended
   - Final bar type='total', starts from 0

**Data Fetching (Task 3):**
- `fetchCashFlowPageData`: Server-side data fetching for /cashflow page
- Fetches 12-month TB series with pagination (1000-row pages)
- Parallel fetching: Current year + prior year TBs
- Computes cash flow, liquidity, break-even for selected month
- Builds monthly series (CashFlowMonthlyMetric[]) for time series charts
- Sales query uses ano/mes columns directly
- Graceful handling of missing prior year data

## Deviations from Plan

None - plan executed exactly as written. All tasks completed with full TDD workflow (RED → GREEN). All 11 tests passing.

## Key Insights

**Financial Logic:**
- Financial result in TB is added to net income (not subtracted) - this is income/expense net result
- Trial balance is cumulative YTD - monthly P&L requires delta calculation
- Working capital adjustments follow indirect method: asset increase = cash outflow, liability increase = cash inflow

**Testing:**
- TDD workflow caught initial test data errors (net income calculation, account code ranges)
- Explicit test for January edge case ensures no prior month baseline issues
- Division-by-zero guards critical for liquidity and break-even calculations

**Performance:**
- Pagination required for TB queries (exceeds 1000-row Supabase limit)
- Parallel fetching reduces latency (current + prior year in one Promise.all)
- Sales aggregation uses ano/mes columns (not period_id) for efficiency

## Known Stubs

None. All calculation functions are fully implemented with passing tests. Data fetching layer retrieves real data from Supabase.

## Testing Coverage

**cash-flow.test.ts (3 tests):**
- February cash flow with correct WC adjustment direction
- January returns zero WC adjustments (no prior month)
- Working capital direction validation (AR increase = outflow, AP increase = inflow)

**liquidity.test.ts (3 tests):**
- Correct liquidity ratio calculations
- Zero current liabilities returns 0 (not Infinity)
- Prueba acida excludes inventory (per D-07)

**break-even.test.ts (5 tests):**
- BEP in MXN and TON with correct formulas
- Zero contribution margin returns 0 (not Infinity)
- isAboveBreakEven correctly identifies when revenue > BEP
- Waterfall produces correct cumulative ranges
- Waterfall handles negative net cash flow

All tests use realistic trial balance data with 3-segment account codes (AAA-BBB-CCC).

## Next Steps

**Immediate (07-02):**
- UI components for cash flow page
- Waterfall chart component
- Liquidity metrics cards
- Break-even indicator
- Monthly cash flow comparison table

**Future:**
- Add budget comparison to cash flow metrics
- Scenario analysis (base/optimista/pesimista)
- Cash flow forecasting based on budget

## Self-Check: PASSED

**Created files verified:**
- ✓ vitest.config.ts exists
- ✓ src/lib/cashflow/types.ts exists (9 interfaces exported)
- ✓ src/lib/cashflow/account-ranges.ts exists (ACCOUNT_RANGES with 14 ranges)
- ✓ src/lib/cashflow/calculations.ts exists (4 functions exported)
- ✓ src/lib/cashflow/data-fetching.ts exists (fetchCashFlowPageData exported)
- ✓ tests/lib/cashflow/cash-flow.test.ts exists (3 tests)
- ✓ tests/lib/cashflow/liquidity.test.ts exists (3 tests)
- ✓ tests/lib/cashflow/break-even.test.ts exists (5 tests)

**Commits verified:**
- ✓ c08f886: chore(07-01): install Vitest and create cash flow types/account-ranges
- ✓ 8d931f8: feat(07-01): implement cash flow calculations with passing tests
- ✓ c3b057b: feat(07-01): add data fetching layer for cash flow page

**Tests verified:**
```
Test Files  3 passed (3)
     Tests  11 passed (11)
  Duration  420ms
```

All files created, all commits exist, all tests passing.
