# Phase 8: Capital Structure & Balance Sheet - Context

**Gathered:** 2026-03-21
**Status:** Ready for planning

<domain>
## Phase Boundary

User can view financial balance sheet mapped from trial balance (Activo/Pasivo/Capital), liabilities detail breakdown, and solvency indicators with 12-month historical trends. This phase delivers the `/capital` page. Advanced filtering and cross-dashboard interactions are Phase 10.

</domain>

<decisions>
## Implementation Decisions

### Balance sheet format
- **D-01:** Financial statement table format (like Phase 7's cash flow statement) — rows for major categories at 2 hierarchy levels, with category headers and subcategory rows
- **D-02:** 2 levels deep: major categories (Activo Circulante, Activo Fijo, Pasivo CP, Pasivo LP, Capital) with their immediate subcategories
- **D-03:** Two columns: selected period + same period prior year (side-by-side YoY comparison). Balance sheet is a snapshot, not a flow — month-by-month less meaningful
- **D-04:** Include stacked horizontal composition bars: one bar for Activo composition (Circulante vs Fijo), one bar for Pasivo+Capital composition (CP, LP, Capital). Shows proportions at a glance

### Liabilities detail
- **D-05:** Use account range convention for corto/largo plazo classification: 200-209 = corto plazo (proveedores, acreedores), 210-299 = largo plazo (deuda bancaria, otros pasivos). No schema change needed — infer from existing account codes
- **D-06:** Full account detail in a flat list — all individual Pasivo accounts sorted by code, showing current period + prior year comparison (same 2-column pattern as balance sheet)
- **D-07:** No category grouping headers in the liabilities table — flat list sorted by account code

### Solvency indicators
- **D-08:** 5 ratios: Razón de Endeudamiento (Liab/Assets), Apalancamiento (Liab/Capital), Cobertura de Intereses (EBIT/Interest Expense), Deuda/EBITDA, Capital de Trabajo Neto
- **D-09:** Display as cards with traffic light indicators + inline sparklines, plus a combined 12-month trend chart below showing all ratios together
- **D-10:** Traffic lights with manufacturing-sector thresholds (Endeudamiento already defined in kpi/thresholds.ts, Claude proposes defaults for the other 4)

### Page layout & sections
- **D-11:** Section ordering: KPI strip (5 solvency ratios with traffic lights) → Balance sheet table → Composition bars → Liabilities detail → Solvency cards + 12-month trend chart
- **D-12:** KPI strip shows all 5 solvency ratios at the top with traffic light indicators
- **D-13:** Only PeriodSelector used — no ScenarioSelector (no budget comparison for BS) or ViewToggle (not applicable to balance sheet snapshots)

### Claude's Discretion
- Exact account range boundaries for corto/largo plazo classification within 200-299
- Traffic light thresholds for Apalancamiento, Cobertura de Intereses, Deuda/EBITDA, Capital de Trabajo Neto
- Stacked bar chart styling (colors, labels, proportions)
- Composition bar placement relative to balance sheet table
- Loading states and empty state handling
- Whether to include delta/variation columns in the balance sheet table
- 12-month trend chart styling (line colors, legend placement)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Capital structure requirements
- `.planning/REQUIREMENTS.md` — CAPT-01 through CAPT-03 define the three deliverables
- `.planning/ROADMAP.md` §Phase 8 — Success criteria and dependency (depends on Phase 5)

### Account structure & ranges
- `src/lib/cashflow/account-ranges.ts` — Existing account range constants (current_assets, current_liabilities, total_assets, total_liabilities, debt, etc.)
- `supabase/migrations/00006_account_mapping_enhancements.sql` — Account classification RPC, dim_account schema with account_type field, hierarchy levels

### Prior phase patterns (reuse)
- `src/lib/kpi/calculations.ts` — `sumAccountRange` function for account-range aggregation, `TrialBalanceRow` type, Razón de Endeudamiento calculation at line 172
- `src/lib/kpi/thresholds.ts` — Existing traffic light thresholds (Endeudamiento: green <=0.5, yellow 0.5-0.8, red >0.8)
- `src/lib/cashflow/calculations.ts` — Cash flow calculation patterns, EBIT derivation approach
- `src/lib/sales/data-fetching.ts` — Paginated trial balance fetching pattern
- `src/lib/charts/colors.ts` — `CHART_COLORS` constant for consistent chart styling
- `src/lib/charts/formatters.ts` — Spanish month names, currency formatting

### Reusable UI components
- `src/app/cashflow/components/` — Phase 7 page components (financial statement table pattern, KPI cards with sparklines)
- `src/app/dashboard/components/PeriodSelector.tsx` — Period selector (route-aware)
- `src/app/sales/components/ComparisonTable.tsx` — Comparison table with YoY columns
- `src/app/sales/components/TrendSection.tsx` — Line/area trend chart

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `sumAccountRange(tb, start, end)`: Aggregates trial balance by first-segment account ranges with parent dedup — directly reusable for all balance sheet line items and solvency ratio numerators/denominators
- `ACCOUNT_RANGES` constant: Already defines current_assets, current_liabilities, total_assets, total_liabilities, debt ranges — extend with corto/largo plazo ranges
- `fetchTrialBalancePaginated`: Paginated TB fetching — reuse for multi-month solvency trend queries
- `getTrafficLight` + `KPI_CONFIGS`: Traffic light system — extend with solvency-specific thresholds
- Phase 7 financial statement table component: Reuse/adapt for balance sheet table format
- Phase 7 liquidity cards with sparklines: Reuse pattern for solvency ratio cards

### Established Patterns
- Data layer in `src/lib/{domain}/` with `types.ts`, `calculations.ts`, `data-fetching.ts`
- UI components in `src/app/{page}/components/`
- Monthly P&L = current_month_TB - prior_month_TB (for EBIT calculation needed by solvency ratios)
- Paginated Supabase queries in 1000-row pages
- Currency values formatted with no decimals
- Chart colors: actual=blue, prior_year=slate, budget=green
- 12-month rolling window for trend charts (established in Phase 7)

### Integration Points
- New route: `/capital` with page.tsx
- Nav link added to layout.tsx (same pattern as /cashflow and /sales)
- Shared PeriodSelector import from `@/app/dashboard/components/`
- New data layer: `src/lib/capital/` following cashflow/sales pattern
- Extend ACCOUNT_RANGES with corto/largo plazo boundaries

</code_context>

<specifics>
## Specific Ideas

- Balance sheet table should follow the same financial statement table aesthetic as Phase 7's cash flow statement — familiar format for financial users
- Stacked horizontal bars should be compact, not dominant — supporting visualization alongside the table, not replacing it
- Solvency trend chart should use the same 12-month rolling window pattern established in Phase 7 liquidity
- Traffic lights on solvency cards give immediate "health check" scanability — consistent with Overview dashboard philosophy

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 08-capital-structure-balance-sheet*
*Context gathered: 2026-03-21*
