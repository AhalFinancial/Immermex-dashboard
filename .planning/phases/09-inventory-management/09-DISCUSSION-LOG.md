# Phase 9: Inventory Management - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-03-21
**Phase:** 09-inventory-management
**Areas discussed:** Summary & KPIs, Plant inventory layout, Fiscal inventory layout, Drill-down & interaction

---

## Summary & KPIs

| Option | Description | Selected |
|--------|-------------|----------|
| 3 cards: Planta, Fiscal, Total | Three KPI cards showing total KGS (or TON) for plant, fiscal, and combined | |
| 5+ cards with families | Total + Planta + Fiscal + top 2-3 product families as individual cards | |
| You decide | Claude picks the best KPI strip layout | |

**User's choice:** 3 cards: Planta, Fiscal, Total (later expanded to 4 cards with Stagnant)
**Notes:** User added stagnant inventory as a 4th KPI card during plant layout discussion.

### YoY Comparison

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, YoY delta | Show variation vs same month prior year | ✓ |
| No comparison | Just current period values | |
| You decide | Claude decides | |

**User's choice:** Yes, YoY delta

### Units

| Option | Description | Selected |
|--------|-------------|----------|
| TON (converted) | Convert KGS to TON, consistent with Overview | ✓ |
| KGS (raw) | Keep original KGS | |
| Both | Primary TON with KGS in parentheses | |

**User's choice:** TON (converted)

### Traffic Lights

| Option | Description | Selected |
|--------|-------------|----------|
| No traffic lights | Inventory lacks natural good/bad thresholds | ✓ |
| Yes, target-based | Deviation in either direction is yellow/red | |
| You decide | Claude determines | |

**User's choice:** No traffic lights

---

## Plant Inventory Layout

### Organization

| Option | Description | Selected |
|--------|-------------|----------|
| Summary table by familia | One row per familia, click/expand for products | ✓ |
| Full detail table | All products in flat table | |
| Dual view: summary + detail | Both visible without interaction | |

**User's choice:** Summary table by familia

### Familia Summary Columns

| Option | Description | Selected |
|--------|-------------|----------|
| Familia + Total TON + Product count | Three columns | ✓ |
| Familia + Total TON + YoY delta | With prior year variation | |
| All of the above | Full picture per familia row | |

**User's choice:** Familia + Total TON + Product count (Stagnant TON column added later)

### Product Detail Columns

| Option | Description | Selected |
|--------|-------------|----------|
| Codigo + Producto + TON | Minimal and clean | |
| Codigo + Producto + TON + Ancho | Add width for product spec context | ✓ |
| Codigo + Producto + TON + Ancho + Unidad | Full detail | |

**User's choice:** Codigo + Producto + TON + Ancho

### Chart Type

**User's choice:** Donut chart by familia (user-initiated clarification — rejected bar chart suggestion and specified donut)

### Stagnant Inventory (user-initiated)

User added two important requirements during plant discussion:
1. Search/filter section with filters: ancho, familia, custom search, TON available
2. Stagnant inventory concept: ancho < 200mm = stagnant, monitor in KPIs and familia breakdowns

### Stagnant KPI Placement

| Option | Description | Selected |
|--------|-------------|----------|
| 4th KPI card | Add Inventario Estancado card to KPI strip | ✓ |
| Separate section | Dedicated section below plant table | |
| Both | KPI card + dedicated section | |

**User's choice:** 4th KPI card

### Stagnant Column in Familia Table

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, add Stagnant TON column | Each familia shows stagnant portion | ✓ |
| No, KPI card is enough | Don't clutter familia table | |
| Stagnant % column instead | Percentage rather than absolute | |

**User's choice:** Yes, add Stagnant TON column

### Filter Scope

| Option | Description | Selected |
|--------|-------------|----------|
| Filter products, update familia totals | Filters apply to products, familia recalculates | ✓ |
| Filter products only (detail level) | Familia summary stays unchanged | |
| You decide | Claude picks | |

**User's choice:** Filter products, update familia totals

---

## Fiscal Inventory Layout

### Display Format

| Option | Description | Selected |
|--------|-------------|----------|
| Flat table, all rows visible | All 27 rows in single table | |
| Grouped by proveedor | Group by supplier with subtotals | |
| Grouped by familia | Same grouping as plant for consistency | ✓ |

**User's choice:** Grouped by familia

### Chart

| Option | Description | Selected |
|--------|-------------|----------|
| Donut chart too | Donut by familia, matching plant section | ✓ |
| Table only | No chart for 27 rows | |
| You decide | Claude decides | |

**User's choice:** Donut chart too

### Stagnant Rule

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, same rule | Ancho < 200mm applies to both plant and fiscal | ✓ |
| Plant only | Stagnant tracking only for plant | |
| You decide | Claude determines | |

**User's choice:** Yes, same rule

---

## Drill-down & Interaction

### Page Organization

| Option | Description | Selected |
|--------|-------------|----------|
| Tabs: Planta / Fiscal | Tabbed interface | |
| Stacked sections | Both visible on one scrollable page | ✓ |
| You decide | Claude picks | |

**User's choice:** Stacked sections

### Expand Interaction

| Option | Description | Selected |
|--------|-------------|----------|
| Click row to toggle | Click anywhere on familia row | |
| Chevron icon button | Small expand/collapse chevron at row start | ✓ |
| You decide | Claude picks | |

**User's choice:** Chevron icon button

### Global vs Per-Section Filters

| Option | Description | Selected |
|--------|-------------|----------|
| Global filter bar | One filter bar for both sections | ✓ |
| Per-section filters | Independent filters per section | |
| You decide | Claude decides | |

**User's choice:** Global filter bar

### Stagnant Toggle

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, toggle filter | Dedicated toggle to isolate ancho < 200mm | ✓ |
| No, use ancho filter | Manual ancho range filter | |
| You decide | Claude decides | |

**User's choice:** Yes, toggle filter

---

## Claude's Discretion

- Donut chart styling (colors, legend, responsive sizing)
- Filter bar component design
- Expanded row styling and animation
- Loading states and empty state handling
- Sort order within familia summary
- Detail table sorting within expanded familia
- Handling of null/missing ancho values for stagnant classification

## Deferred Ideas

None — discussion stayed within phase scope
