# Phase 7: Cash Flow & Liquidity - Context

**Gathered:** 2026-03-20
**Status:** Ready for planning

<domain>
## Phase Boundary

User can view cash flow analysis derived from trial balance movements (indirect method), liquidity metrics with trends, break-even analysis with gauge visualization, and a waterfall chart showing inflows/outflows. This phase delivers the `/cashflow` page. Advanced filtering and cross-dashboard interactions are Phase 10.

</domain>

<decisions>
## Implementation Decisions

### Cash flow derivation
- **D-01:** Use indirect method — start from net income, add back non-cash items, adjust for working capital changes (delta in receivables, payables, inventory)
- **D-02:** Full detail breakdown in 3 sections: Operating (net income + individual WC line items), Investing (fixed asset changes), Financing (debt/equity changes)
- **D-03:** Two cash flow visualizations:
  - (A) Category waterfall for selected month: net income → individual WC adjustments → investing items → financing items → closing cash
  - (B) Monthly bar chart showing each month's net cash flow as individual bars with a cumulative total as the final column
- **D-04:** Cash flow comparison table is YoY only (no budget columns) — cash flow is not budgeted line-by-line in this system

### Liquidity metrics display
- **D-05:** Cards + 12-month trend chart for razón circulante, prueba ácida, capital de trabajo
- **D-06:** Liquidity cards show raw ratio values with inline 12-month sparklines (NOT YoY deltas like overview dashboard)
- **D-07:** Prueba ácida excludes inventory accounts from current assets (standard acid test formula)
- **D-08:** Capital de trabajo shown as both absolute MXN value AND WC/Total Assets ratio

### Break-even analysis
- **D-09:** Cost classification: COGS (500-599) = variable costs, OpEx (600-699) = fixed costs
- **D-10:** Break-even calculated in both MXN (revenue-based) and TON (volume-based)
- **D-11:** Gauge/thermometer visualization showing break-even point as threshold line with current revenue position as filled bar
- **D-12:** No margin of safety percentage — the gauge communicates position visually

### Page layout & sections
- **D-13:** Section ordering: KPI summary strip → Category waterfall (hero) → Monthly cash flow bars + table → Liquidity cards + trend chart → Break-even gauge
- **D-14:** KPI summary strip at top showing: Net Cash Flow (month), Razón Circulante, Prueba Ácida, Capital de Trabajo
- **D-15:** Reuse same selectors (PeriodSelector + ScenarioSelector + ViewToggle) from dashboard/sales for consistency

### Claude's Discretion
- Exact account ranges for cash/bank accounts, receivables, payables, fixed assets within the chart of accounts
- Waterfall chart styling (colors for inflows vs outflows, connector lines)
- Gauge/thermometer design and color coding
- Sparkline styling within liquidity cards
- Loading states and empty state handling
- Whether to show a data table below the category waterfall

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Cash flow requirements
- `.planning/REQUIREMENTS.md` — CASH-01 through CASH-04 define the four deliverables
- `.planning/ROADMAP.md` §Phase 7 — Success criteria and dependency (depends on Phase 5)

### Prior phase patterns (reuse)
- `src/lib/kpi/calculations.ts` — `sumAccountRange` function for account-range aggregation, `TrialBalanceRow` type
- `src/lib/sales/calculations.ts` — `computeMonthlyPLSeries` for monthly P&L from cumulative YTD trial balance
- `src/lib/sales/data-fetching.ts` — Paginated trial balance fetching pattern, time-series data loading
- `src/lib/charts/colors.ts` — `CHART_COLORS` constant for consistent chart styling
- `src/lib/charts/formatters.ts` — Spanish month names, currency formatting

### Reusable UI components
- `src/app/sales/components/ComparisonTable.tsx` — Comparison table with YoY columns
- `src/app/sales/components/GroupedBarSection.tsx` — Bar chart with Recharts
- `src/app/sales/components/TrendSection.tsx` — Line/area trend chart
- `src/app/dashboard/components/PeriodSelector.tsx` — Period selector (route-aware)
- `src/app/dashboard/components/ScenarioSelector.tsx` — Budget scenario selector
- `src/app/dashboard/components/ViewToggle.tsx` — Monthly/YTD toggle

### Account structure
- `src/lib/kpi/thresholds.ts` — Existing liquidity threshold (razón circulante: green >=1.5, yellow 1.0-1.5, red <1.0)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `sumAccountRange(tb, start, end)`: Aggregates trial balance by first-segment account ranges with parent dedup — directly reusable for cash flow line items
- `computeMonthlyPLSeries`: Computes monthly P&L deltas from cumulative YTD trial balances — extend/adapt for cash flow derivation
- `fetchTrialBalancePaginated`: Paginated TB fetching — reuse for multi-month cash flow queries
- `GroupedBarSection` / `TrendSection` / `ComparisonTable`: Recharts-based chart components — reuse for monthly bars and liquidity trends
- `PeriodSelector` / `ScenarioSelector` / `ViewToggle`: Already route-aware with URL search params

### Established Patterns
- Data layer in `src/lib/{domain}/` with `types.ts`, `calculations.ts`, `data-fetching.ts`
- UI components in `src/app/{page}/components/`
- Monthly P&L = current_month_TB - prior_month_TB (cumulative YTD delta pattern)
- Paginated Supabase queries in 1000-row pages
- Currency values formatted with no decimals
- Chart colors: actual=blue, prior_year=slate, budget=green

### Integration Points
- New route: `/cashflow` with page.tsx
- Nav link added to layout.tsx (same pattern as /sales)
- Shared selectors import from `@/app/dashboard/components/`
- New data layer: `src/lib/cashflow/` following sales pattern

</code_context>

<specifics>
## Specific Ideas

- Category waterfall should clearly distinguish inflows (green/positive) from outflows (red/negative) with connector lines between bars
- Monthly bars chart has individual months as stepping bars with a final total column — not a simple bar chart
- Liquidity sparklines should be subtle inline elements within the cards, not full charts
- Break-even gauge should make it immediately obvious whether the company is above or below break-even

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 07-cash-flow-liquidity*
*Context gathered: 2026-03-20*
