---
phase: 05-overview-dashboard
plan: 01
subsystem: kpi-engine
tags: [kpi, calculations, data-fetching, insights, backend-logic]

dependency-graph:
  requires:
    - phase: 04
      plan: 01
      reason: "Budget metrics table for scenario comparisons"
    - phase: 03
      plan: 03
      reason: "Account classification for trial balance filtering"
    - phase: 01
      plan: 02
      reason: "Core database schema (dim_period, fact tables)"
  provides:
    - capability: "KPI calculation engine"
      consumers: ["05-02 (dashboard UI)", "future reporting phases"]
    - capability: "Traffic light threshold evaluation"
      consumers: ["dashboard KPI cards"]
    - capability: "Spanish narrative insight generation"
      consumers: ["dashboard insights section"]
  affects:
    - subsystem: "dashboard-ui"
      impact: "Provides complete backend logic for all KPI displays"

tech-stack:
  added:
    - library: "None (pure TypeScript utilities)"
      reason: "No external dependencies needed for calculation logic"
  patterns:
    - "Pure functions for KPI calculations (testable, reusable)"
    - "Parallel data fetching with Promise.all (performance optimization)"
    - "Rule-based narrative generation (deterministic, no LLM needed)"

key-files:
  created:
    - path: "src/lib/kpi/types.ts"
      purpose: "Shared type definitions for all KPI modules"
      exports: ["KPIKey", "KPIResult", "KPIConfig", "ThresholdDirection", "TrafficLight", "KPIUnit"]
    - path: "src/lib/kpi/thresholds.ts"
      purpose: "Traffic light threshold configuration and evaluation logic"
      exports: ["KPI_CONFIGS", "KPI_ORDER", "getTrafficLight"]
    - path: "src/lib/kpi/calculations.ts"
      purpose: "Pure calculation functions for all 8 financial KPIs"
      exports: ["calculateAllKPIs", "sumAccountRange"]
    - path: "src/lib/kpi/data-fetching.ts"
      purpose: "Supabase data fetching for dashboard KPI calculation"
      exports: ["fetchDashboardData", "fetchAvailablePeriods", "fetchPriorYearPeriodId"]
    - path: "src/lib/kpi/insights.ts"
      purpose: "Rule-based Spanish narrative insight generator"
      exports: ["generateInsights"]
  modified: []

decisions:
  - summary: "Use manufacturing-sector benchmarks as default thresholds"
    rationale: "Research-based defaults (25% gross margin, 1.5 liquidity ratio, 0.5 debt ratio) provide sensible starting points; user can adjust later via config"
    alternatives: "Could have left thresholds empty or used generic values; manufacturing-specific defaults are more immediately useful"
  - summary: "Support both budget-relative and absolute threshold KPIs"
    rationale: "Some KPIs are % of budget (ventas_ton, ventas_mxn), others use raw values (margen_bruto_pct, liquidez); getTrafficLight handles both patterns"
    alternatives: "Could have forced all KPIs to use budget %; absolute thresholds are more intuitive for ratios"
  - summary: "Implement target-based direction for inventory KPI"
    rationale: "Inventory variance in both directions is problematic (too low = stockouts, too high = working capital tied up); requires special threshold logic"
    alternatives: "Could have used asymmetric higher/lower-is-better; target-based explicitly models the 'Goldilocks zone' requirement"
  - summary: "Exception-based insight generation (yellow/red KPIs only)"
    rationale: "User decision from CONTEXT.md: silence = good news; reduces noise, focuses attention on problems"
    alternatives: "Could generate insights for all KPIs; exception-based aligns with executive dashboard best practices"
  - summary: "Fetch prior year data conditionally (null if unavailable)"
    rationale: "First year of operation won't have YoY comparisons; gracefully handle missing data with null deltas rather than errors"
    alternatives: "Could have required prior year data; conditional fetching supports phased rollout"

metrics:
  duration: "4 minutes"
  tasks-completed: 2
  files-created: 5
  commits: 2
  typescript-errors: 0
  build-status: "success"
  completed: "2026-03-16"
---

# Phase 05 Plan 01: KPI Calculation Engine Summary

**One-liner:** Complete backend logic for 8 executive KPIs with traffic light evaluation, budget/YoY deltas, and Spanish narrative insights

## What Was Built

Created the foundational KPI calculation engine that the dashboard UI (Plan 05-02) will consume. This includes:

1. **Type system** (`types.ts`): Shared types for KPI keys, results, configs, traffic lights, and units
2. **Threshold configuration** (`thresholds.ts`): All 8 KPIs with manufacturing-sector default thresholds and traffic light evaluation logic
3. **Calculation functions** (`calculations.ts`): Pure functions computing all 8 KPIs from trial balance, sales, and inventory data
4. **Data fetching** (`data-fetching.ts`): Parallel Supabase queries for current period, budget scenario, and prior year data
5. **Insight generation** (`insights.ts`): Rule-based Spanish narrative generator for yellow/red KPIs

### The 8 KPIs

| KPI                  | Formula                                      | Threshold Type | Default Green     |
| -------------------- | -------------------------------------------- | -------------- | ----------------- |
| Ventas TON           | total_kgs / 1000                             | Budget-relative | ≥95% of budget    |
| Ventas MXN           | total_mxn                                    | Budget-relative | ≥95% of budget    |
| Utilidad Bruta       | Revenue (400-499) - COGS (500-599)           | Budget-relative | ≥90% of budget    |
| Margen Bruto %       | (Utilidad Bruta / Revenue) × 100             | Absolute       | ≥25%              |
| Precio Promedio/kg   | total_mxn / total_kgs                        | Budget-relative | ≥98% of budget    |
| Liquidez             | Current Assets (102-119) / Current Liabilities (201-210) | Absolute | ≥1.5 |
| Razón Endeudamiento  | Total Liabilities (200-299) / Total Assets (100-199) | Absolute (lower-is-better) | ≤0.5 |
| Inventario Total     | sum(plant + fiscal inventory in KGS)         | Target-based   | 90-110% of budget |

### Traffic Light Logic

**Three direction types:**

1. **Higher-is-better** (ventas, utilidad, precio, liquidez): Higher actual vs budget = green
2. **Lower-is-better** (razon_endeudamiento): Lower actual = green (inverted logic)
3. **Target-based** (inventario_total): On target = green, both high and low variance = bad

### Data Fetching Architecture

**Parallel queries with Promise.all:**
- Trial balance (current + prior year)
- Sales transactions aggregates (sum kgs, sum mxn)
- Inventory totals (plant + fiscal)
- Budget metrics (filtered by scenario)

**Result:** Single `DashboardData` object with all inputs for `calculateAllKPIs()`

### Insight Generation

**Rule-based Spanish narratives:**
- Budget variance ≥5%: "Las ventas disminuyeron 37% respecto al presupuesto."
- YoY variance ≥10%: "El margen bruto cayó 15% vs. el año anterior."
- Special insight for utilidad_bruta: "La utilidad bruta alcanzó el 41% de la meta."

**Professional tone, exception-based** (only non-green KPIs generate text)

## Deviations from Plan

**Auto-fixed Issues:**

None - plan executed exactly as written. TypeScript compilation required type assertions for Supabase query results (standard pattern for PostgREST type inference), but this was anticipated and resolved inline.

## Verification Results

- ✅ `npx tsc --noEmit` passes with zero errors
- ✅ `npm run build` succeeds (4.9s compile time)
- ✅ All 8 KPI configs defined with correct thresholds and directions
- ✅ `getTrafficLight` handles all 3 direction types
- ✅ `calculateAllKPIs` returns 8 KPIResult entries in KPI_ORDER
- ✅ `fetchDashboardData` uses Promise.all for parallel fetching
- ✅ `generateInsights` produces Spanish text for yellow/red KPIs only

## Commits

| Hash    | Type | Description                                         |
| ------- | ---- | --------------------------------------------------- |
| 2cae4f7 | feat | Create KPI types and threshold configuration        |
| 562a2a7 | feat | Create KPI calculation, data fetching, and insights |

## Testing Notes

**Unit testing recommended for:**
- `sumAccountRange` with various account code formats
- `getTrafficLight` for all 3 direction types and edge cases (null budget, zero values)
- `calculateAllKPIs` with mock data covering all 8 KPIs
- `generateInsights` with different traffic light combinations

**Integration testing:**
- Verify Supabase queries return expected shapes
- Test with real production data (trial balance, sales, inventory)
- Validate Spanish text output matches formal tone requirements

## Next Steps

**Immediate (Plan 05-02):**
- Build dashboard UI consuming these KPI calculation functions
- Create KPICard component displaying traffic light + deltas
- Implement period/scenario selectors triggering re-fetch

**Future:**
- Add UI-editable threshold configuration (deferred to later phase per user decision)
- Expand insight generation rules based on user feedback
- Consider caching KPI calculations for performance optimization

## Self-Check: PASSED

**Files created verification:**
- ✅ src/lib/kpi/types.ts exists
- ✅ src/lib/kpi/thresholds.ts exists
- ✅ src/lib/kpi/calculations.ts exists
- ✅ src/lib/kpi/data-fetching.ts exists
- ✅ src/lib/kpi/insights.ts exists

**Commits verification:**
- ✅ 2cae4f7 exists in git log
- ✅ 562a2a7 exists in git log

**Exports verification:**
- ✅ types.ts exports KPIKey, KPIResult, KPIConfig, ThresholdDirection, TrafficLight, KPIUnit
- ✅ thresholds.ts exports KPI_CONFIGS (8 entries), KPI_ORDER (8 keys), getTrafficLight
- ✅ calculations.ts exports calculateAllKPIs, sumAccountRange
- ✅ data-fetching.ts exports fetchDashboardData, fetchAvailablePeriods, fetchPriorYearPeriodId
- ✅ insights.ts exports generateInsights

All claims verified. Plan 05-01 complete.
