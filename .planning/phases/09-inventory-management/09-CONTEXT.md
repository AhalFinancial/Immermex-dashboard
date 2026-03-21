# Phase 9: Inventory Management - Context

**Gathered:** 2026-03-21
**Status:** Ready for planning

<domain>
## Phase Boundary

User can view current inventory levels in plant and fiscal warehouse with breakdowns by family and product, search/filter capabilities, and stagnant inventory tracking (ancho < 200mm). This phase delivers the `/inventory` page. Advanced filtering and cross-dashboard interactions are Phase 10.

</domain>

<decisions>
## Implementation Decisions

### KPI strip
- **D-01:** 4 KPI cards: Inventario Planta (TON), Inventario Fiscal (TON), Inventario Total (TON), Inventario Estancado (TON)
- **D-02:** All KPI cards show YoY delta (variation vs same period prior year, delta + percentage)
- **D-03:** No traffic light indicators on inventory KPIs — just values and YoY deltas
- **D-04:** Stagnant inventory = items with ancho < 200mm, applies to both plant and fiscal inventory combined

### Plant inventory section
- **D-05:** Summary table grouped by familia with expandable rows to see product detail
- **D-06:** Familia summary columns: Familia, Total TON, Stagnant TON (ancho < 200mm), Product Count
- **D-07:** Product detail columns (expanded): Codigo, Producto, TON, Ancho
- **D-08:** Donut chart by familia showing TON proportions alongside the table
- **D-09:** All weights displayed in TON (converted from KGS), consistent with Overview dashboard

### Fiscal inventory section
- **D-10:** Grouped by familia (consistent with plant section), expandable rows for detail
- **D-11:** Donut chart by familia for fiscal inventory, matching plant section layout
- **D-12:** Stagnant rule (ancho < 200mm) applies to fiscal inventory same as plant

### Page layout
- **D-13:** Stacked sections (not tabs): KPI strip → Global filter bar → Plant section (donut + table) → Fiscal section (donut + table)
- **D-14:** Only PeriodSelector used — no ScenarioSelector or ViewToggle (inventory is a snapshot, no budget comparison)

### Search & filter
- **D-15:** Global filter bar below KPI strip, filters both plant and fiscal sections simultaneously
- **D-16:** Filter criteria: ancho, familia, free-text search, TON range
- **D-17:** Filters apply to individual products; familia summary rows recalculate totals based on matched products; families with 0 matches hide
- **D-18:** Dedicated "Show stagnant only" toggle to quickly isolate ancho < 200mm items

### Drill-down interaction
- **D-19:** Chevron icon button at start of each familia row to expand/collapse product detail (not click-anywhere)

### Claude's Discretion
- Donut chart styling (colors, legend placement, responsive sizing)
- Filter bar component design (inline filters vs collapsible panel)
- Expanded row styling and animation
- Loading states and empty state handling
- Sort order within familia summary (alphabetical vs by TON descending)
- Detail table sorting within expanded familia
- How to handle products with null/missing ancho values for stagnant classification

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Inventory requirements
- `.planning/REQUIREMENTS.md` — INVT-01 and INVT-02 define the two deliverables
- `.planning/ROADMAP.md` §Phase 9 — Success criteria and dependency (depends on Phase 5)

### Data schema
- `types/database.types.ts` lines 387-460 — `inventory_plant` and `inventory_fiscal` table types (columns, types, nullability)
- `supabase/migrations/00003_create_fact_tables.sql` — Fact table DDL for inventory tables

### Prior phase patterns (reuse)
- `src/lib/kpi/data-fetching.ts` — `fetchSumPaginated` function already fetches inventory totals; `fetchKPIData` fetches inventoryPlant/inventoryFiscal for current and prior year
- `src/lib/kpi/calculations.ts` — `sumAccountRange` patterns, `TrialBalanceRow` type
- `src/lib/charts/colors.ts` — `CHART_COLORS` constant for consistent chart styling
- `src/lib/charts/formatters.ts` — Spanish month names, currency/number formatting

### Reusable UI components
- `src/app/dashboard/components/PeriodSelector.tsx` — Period selector (route-aware)
- `src/app/dashboard/components/KPICard.tsx` — KPI card component (adapt for no-traffic-light variant)
- `src/app/cashflow/components/` — Phase 7 page component patterns
- `src/app/capital/` — Phase 8 page component patterns (financial statement table with expandable rows)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `fetchSumPaginated(supabase, table, column, filter)`: Paginated aggregation — already used for inventory totals in KPI data fetching
- `PeriodSelector`: Route-aware period selector — reuse directly
- `KPICard`: Existing KPI card component — adapt for inventory (no traffic lights, just value + YoY delta)
- Recharts `PieChart`/`Cell`: Available in Recharts for donut charts (already installed)

### Established Patterns
- Data layer in `src/lib/{domain}/` with `types.ts`, `calculations.ts`, `data-fetching.ts`
- UI components in `src/app/{page}/components/`
- Paginated Supabase queries in 1000-row pages (inventory_plant has 4,481 rows)
- KGS to TON conversion: divide by 1000 (established in Phase 5 overview)
- Currency/number values formatted with no decimals

### Integration Points
- New route: `/inventory` with page.tsx
- Nav link added to layout.tsx (same pattern as /cashflow, /sales, /capital)
- Shared PeriodSelector import from `@/app/dashboard/components/`
- New data layer: `src/lib/inventory/` following cashflow/sales/capital pattern
- Inventory data already loaded by Phase 2 ETL pipeline (inventory_plant, inventory_fiscal tables)

</code_context>

<specifics>
## Specific Ideas

- Donut charts by familia give visual proportion of inventory composition at a glance
- Stagnant inventory (ancho < 200mm) is a key business metric — hard to sell narrow rolls, needs monitoring
- Filter bar should feel lightweight and integrated, not a separate "advanced search" panel
- Plant section is the primary focus (4,481 rows vs 27 fiscal rows) — should have more visual prominence
- Expandable familia rows with chevron keep the page scannable while allowing drill-down

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 09-inventory-management*
*Context gathered: 2026-03-21*
