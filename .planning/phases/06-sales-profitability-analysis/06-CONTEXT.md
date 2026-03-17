# Phase 6: Sales & Profitability Analysis - Context

**Gathered:** 2026-03-17
**Status:** Ready for planning

<domain>
## Phase Boundary

User can analyze sales performance in TON and MXN with profitability metrics and pricing trends. Includes YoY comparisons, budget comparisons, and basic client/product breakdowns. Advanced filtering and cross-dashboard interactions are Phase 10.

</domain>

<decisions>
## Implementation Decisions

### Page layout
- Single scrollable page with all metric sections stacked vertically
- KPI summary cards at the top (key numbers: total sales TON, MXN, margin %, etc.) before detailed sections
- Each section: chart on top, data table below
- Section ordering: Ventas TON → Ventas MXN → Precio Promedio/kg → Utilidad Bruta → Márgenes (Operating, EBITDA, Net) → Resultado Financiero
- Top N client/product breakdown tables at the bottom of the page

### Chart & table design
- YoY comparison charts (Sales TON, Sales MXN, Gross Profit): grouped bars with three series — current year, prior year, and budget
- Trend metrics (Precio/kg, Operating margin, EBITDA margin, Net margin): line chart with area fill
- Tables show full comparison columns: Month | Actual | Budget | Δ Budget | % | Prior Year | Δ YoY | %
- Currency values with no decimals (per user preference)
- Inventory/weight values in TON

### Time range & selectors
- Reuse same period (month/year) and budget scenario selectors from overview dashboard
- Monthly/YTD toggle carries over from overview dashboard — YTD shows cumulative values
- Charts show January through selected month (YTD window), only months with uploaded data
- URL search params for selector state (consistent with overview dashboard pattern)

### Drill-down scope
- Top 10 clients by sales (TON and MXN) — ranked tables
- Top 10 products by volume — ranked tables
- Top N tables include YoY columns: Client | Current TON | Prior Year TON | Δ%
- Tables placed at the bottom of the page, after all aggregate metric sections
- No expandable/nested drill-down — full filtering deferred to Phase 10

### Claude's Discretion
- Exact KPI card selection for the summary strip (subset of key numbers)
- Chart color palette and styling
- Responsive layout breakpoints
- Loading states and empty state handling
- Whether to show a YTD totals row in comparison tables

</decisions>

<specifics>
## Specific Ideas

- Follow the same visual language as the overview dashboard (Phase 5) for consistency
- Grouped bars should clearly distinguish the three series (current, prior year, budget) with distinct colors
- Area-filled line charts for margin/pricing trends should feel lightweight, not heavy
- Top N tables are simple ranked lists, not interactive data grids

</specifics>

<deferred>
## Deferred Ideas

- Full client/product filtering with sort/search — Phase 10
- Expandable product family drill-down — Phase 10
- Cross-dashboard filtering (click client on sales page, filter all views) — Phase 10

</deferred>

---

*Phase: 06-sales-profitability-analysis*
*Context gathered: 2026-03-17*
