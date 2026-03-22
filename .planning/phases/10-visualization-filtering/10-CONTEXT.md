# Phase 10: Visualization & Filtering - Context

**Gathered:** 2026-03-21
**Status:** Ready for planning

<domain>
## Phase Boundary

Advanced charting, cross-dashboard filtering, and new page structure to enable deep financial analysis across all views. Includes: splitting Sales into Sales + Profitability pages, adding a full P&L report table, creating a sales analysis tool with pre-built chart views, adding a scrollable /report page mirroring the monthly financial report format, extending comparison charts to all dashboards, implementing cross-page filter sync, adding client/family/product/ancho filters, adding cash conversion cycle to Cash Flow, and restructuring navigation as an icon sidebar.

</domain>

<decisions>
## Implementation Decisions

### Chart enhancements
- **D-01:** Add Real vs Budget vs PY grouped bars to ALL dashboards (Sales, Profitability, Cash Flow, Capital, Inventory)
- **D-02:** Dashboards without budget data (Cash Flow, Inventory) show 2-series bars (Real vs PY only)
- **D-03:** Inventory comparison bars are Real vs PY only (no target inventory data exists)
- **D-04:** Cumulative trend lines overlaid on bar charts as combo charts (bars + line), not separate charts
- **D-05:** Combo chart respects YTD/Monthly toggle: Monthly view = bars only, YTD view = bars + cumulative line overlay
- **D-06:** Capital Structure: add Real vs PY comparison bars for key BS items (Total Assets, Total Liabilities, Equity) while keeping existing composition bars and solvency trends
- **D-07:** Cash Flow comparison chart approach is Claude's discretion (extend stacked bars with PY or add separate grouped bars)
- **D-08:** Keep 3-series pattern (current year, prior year, budget) — not multi-year (4+ years) bars
- **D-09:** Add cash conversion cycle section to Cash Flow page (Dias CxC, Dias Inventario, Dias CxP, Ciclo de Efectivo) with waterfall chart, matching report page 15

### Page restructuring
- **D-10:** Split current Sales page into two pages: **Sales** (Ventas TON, Ventas MXN, Precio/kg, Top clients/products) and **Profitability** (P&L table, Utilidad Bruta, Margins, Resultado Financiero, Break-even)
- **D-11:** P&L table uses simplified columns: Real | Budget | Delta | PY | Delta for the selected view (monthly or YTD based on toggle), not the full report dual-section format
- **D-12:** New dedicated /report page — scrollable single page with all report sections stacked vertically, matching the monthly financial report format (Resultados, Flujo, Estructura de Capital, Inventarios). Print-friendly with CSS @media print page breaks.

### Sales analysis tool
- **D-13:** Pre-built chart views (not custom axis builder): 3 chart types available as tabs/options
- **D-14:** Chart view 1: Client monthly — for a selected client, months on x-axis, tons on y-axis, bars stacked by ancho. Tooltip shows detail per ancho.
- **D-15:** Chart view 2: Family monthly — for a selected family, months on x-axis, tons sold current + prior year, stacked by client. Tooltip with full breakdown.
- **D-16:** Chart view 3: Client by familia/ancho heatmap — for a selected client, ancho on x-axis, familia on y-axis, cell color intensity = tons sold. Cross-tabulation view.
- **D-17:** Sales analysis section placed at the bottom of the Sales page with its own filter bar

### Cross-dashboard filtering
- **D-18:** Filter state syncs across pages via URL search params (carry current params when navigating). Established pattern, SSR-friendly, shareable URLs.
- **D-19:** Client/family/product/ancho filters appear only on Sales and Profitability pages (not Cash Flow, Capital, Inventory)
- **D-20:** All entity filters are multi-select (pick multiple clients, families, products, or anchos simultaneously)
- **D-21:** Filters cascade: selecting a family narrows product list, selecting a client narrows families/products to that client's purchases
- **D-22:** "Clear all filters" button resets all entity filters (client/family/product/ancho) back to "All". Period/scenario stay as-is.
- **D-23:** Secondary filter bar positioned below the global selectors (Period/Scenario/View stay at top)

### Navigation
- **D-24:** Left sidebar navigation with icons. Collapsed by default, labels expand on hover.
- **D-25:** Page order matches report order: Overview, Sales, Profitability, Cash Flow, Capital, Inventory, Sales Analysis, Report

### Data tables & formatting
- **D-26:** Variance text color only (red for negative, green for positive) — no background fill. Direction-aware (lower debt = green).
- **D-27:** Currency formatting uses 'M' suffix for millions (e.g., '$6.3M'). Replaces current full-number formatting.

### Performance
- **D-28:** Hybrid filtering: server-side for initial load and period/client. Client-side for family/product/ancho within the loaded dataset.
- **D-29:** Print/export: CSS @media print only on /report page — no PDF export library

### Claude's Discretion
- Cash Flow comparison chart approach (extend stacked bars with PY vs separate grouped bars)
- Loading UX pattern (spinners vs optimistic UI with indicator)
- Exact icon selection for sidebar nav items
- Chart tooltip formatting and interaction details
- Heatmap color scale and breakpoints
- Mobile responsive behavior for sidebar nav
- Print CSS page break placement

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Financial report reference
- `C:\Users\eduar\Downloads\C-IMM-Informe Financiero ENE 26 (15-02-26).pdf` — The monthly financial report this dashboard replicates. Defines section order, chart types, table formats, and P&L structure. Pages: 4-6 (YoY bars), 7 (P&L table + narrative), 8 (Precio/Costo charts + PE), 10 (Balance), 11 (Pasivos detail + pie), 12 (Solvencia trends), 14 (Cash flow statement), 15 (Liquidity indicators + cash cycle waterfall), 17 (Inventory heatmap)
- `_report_pages/` — Extracted page images from the report PDF for visual reference

### Existing chart infrastructure
- `src/lib/charts/colors.ts` — Centralized CHART_COLORS constant (actual=blue, budget=green, prior_year=slate)
- `src/lib/charts/formatters.ts` — Number formatting utilities

### Existing selectors and filter patterns
- `src/app/dashboard/components/PeriodSelector.tsx` — Period selector (reused across pages)
- `src/app/dashboard/components/ScenarioSelector.tsx` — Budget scenario selector
- `src/app/dashboard/components/ViewToggle.tsx` — YTD/Monthly toggle
- `src/app/inventory/components/FilterBar.tsx` — Existing filter bar pattern (family/product filters)

### Data layer patterns
- `src/lib/sales/data-fetching.ts` — Sales time series fetching, top clients/products queries
- `src/lib/sales/types.ts` — MonthlyMetric and sales data types
- `src/lib/kpi/data-fetching.ts` — Paginated data fetching pattern (1000-row pages)
- `src/lib/cashflow/` — Cash flow calculations and data fetching
- `src/lib/capital/` — Capital structure calculations

### Page structure
- `src/app/sales/page.tsx` — Current Sales page (will be split into Sales + Profitability)
- `src/app/sales/components/` — GroupedBarSection, ComparisonTable, TrendSection, TopClientsTable, TopProductsTable
- `src/app/cashflow/page.tsx` — Cash Flow page (will add cash conversion cycle)
- `src/app/capital/page.tsx` — Capital page (will add comparison bars)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `GroupedBarSection` component: Already renders grouped bars with Recharts — extend for combo chart (add Line overlay)
- `ComparisonTable` component: Shows Real vs Budget vs PY columns — adapt for P&L statement format
- `TrendSection` component: Line charts with area fill — reuse for margin trends on Profitability page
- `FilterBar` (inventory): Multi-select filter bar pattern — adapt for sales entity filters with cascading
- `CHART_COLORS`: Centralized color palette — extend with heatmap scale colors
- `PeriodSelector`, `ScenarioSelector`, `ViewToggle`: Already shared across 5 pages via URL params

### Established Patterns
- URL search params for filter state (all pages use this consistently)
- Server-side data fetching with `async` page components (Next.js App Router)
- Paginated Supabase queries with 1000-row page loop
- Monthly P&L computed as delta between current and prior month cumulative YTD trial balance
- `computeYTD()` function for cumulative totals in YTD view

### Integration Points
- Navigation: Currently uses top nav links in layout.tsx — will replace with sidebar
- Sales page split: Move Utilidad Bruta, Margins, Resultado Financiero sections to new /profitability route
- Cash Flow page: Add cash conversion cycle section after existing liquidity section
- Capital page: Add comparison bars section before or after existing composition bars
- Report page: New /report route aggregating data from all existing data fetching functions

</code_context>

<specifics>
## Specific Ideas

- Match the chart styles from the monthly financial report PDF (grouped bars with value labels on top, line charts for trends)
- The sidebar nav should feel modern — icons only by default, expand on hover to show labels
- P&L table should be immediately recognizable to someone who reads the current Excel report
- Sales analysis tooltips should show "full data analysis in depth" — not just a single value but the complete breakdown per data point
- Cash conversion cycle waterfall should match the report's style (Dias CxC, Dias Inventario, Dias CxP bars bridging to Ciclo de Efectivo)
- User specifically wants to separate sales volume analysis from profitability analysis for clarity

</specifics>

<deferred>
## Deferred Ideas

- Custom axis builder for sales analysis (Monday.com-style drag-and-drop chart configuration) — v2 feature
- PDF export button (beyond browser print) — v2
- Multi-year (4+ years) historical bar comparison — current 3-series is sufficient
- Inventory heatmap by product code with width buckets (report p.17 style) — could be a future enhancement
- GETTEL projected flow timeline (report p.18) — already out of scope per PROJECT.md (v2 requirement GTTL-01/02)

</deferred>

---

*Phase: 10-visualization-filtering*
*Context gathered: 2026-03-21*
