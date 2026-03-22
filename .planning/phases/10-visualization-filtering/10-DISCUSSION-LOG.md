# Phase 10: Visualization & Filtering - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-03-21
**Phase:** 10-visualization-filtering
**Areas discussed:** Chart enhancements, Drill-down & report view, Cross-dashboard filtering, Filter architecture, Navigation & page structure, Data tables & formatting, Print/export capability, Performance & data volume

---

## Chart Enhancements

| Option | Description | Selected |
|--------|-------------|----------|
| All dashboards | Add Real vs Budget vs PY bars to Cash Flow, Capital, and Inventory pages too | ✓ |
| Cash Flow + Capital only | Inventory is volume-based, skip it | |
| Sales only (already done) | Other dashboards keep their current chart types | |

**User's choice:** All dashboards
**Notes:** Consistent experience across all views

---

| Option | Description | Selected |
|--------|-------------|----------|
| Overlay on bars | Add a cumulative line on top of grouped bar chart — combo chart pattern | ✓ |
| Separate chart below | Keep bars and trend lines as distinct charts | |
| Toggle between them | User switches between bar view and trend view via a toggle | |

**User's choice:** Overlay on bars (combo chart)

---

| Option | Description | Selected |
|--------|-------------|----------|
| 2-series bars (Real vs PY) | Consistent bar chart pattern, just without the budget series | ✓ |
| You decide | Claude picks best chart type per dashboard | |

**User's choice:** 2-series bars for dashboards without budget data

---

| Option | Description | Selected |
|--------|-------------|----------|
| Real vs PY only | No target inventory data exists | ✓ |
| Include budget if available | Use budget_metrics inventory targets if they exist | |

**User's choice:** Real vs PY only for Inventory

---

| Option | Description | Selected |
|--------|-------------|----------|
| Respect toggle | Monthly view = bars only, YTD view = bars + cumulative line overlay | ✓ |
| Always show both | Both bars and cumulative line visible regardless of toggle | |
| You decide | Claude picks based on chart readability | |

**User's choice:** Respect toggle

---

| Option | Description | Selected |
|--------|-------------|----------|
| Add comparison bars + keep existing | Add Real vs PY grouped bars for key BS items, keep existing visualizations | ✓ |
| Replace composition bars | Swap composition bars for comparison bar pattern | |
| Keep as-is | Capital page already has meaningful visualizations | |

**User's choice:** Add comparison bars + keep existing for Capital page

---

| Option | Description | Selected |
|--------|-------------|----------|
| Extend stacked bars with PY | Add prior year as grouped bar alongside stacked bars | |
| Add separate comparison bars | New grouped bar section for net cash flow | |
| You decide | Claude picks cleanest approach | ✓ |

**User's choice:** Claude's discretion for Cash Flow comparison approach

---

**Report reference:** User provided monthly financial report PDF (`C-IMM-Informe Financiero ENE 26`). Key decisions from reviewing the report:
- Separate Sales and Profitability into two separate pages
- Add full P&L report table
- Add cash conversion cycle (Dias CxC, Inventario, CxP, Ciclo de Efectivo) to Cash Flow page
- Keep 3-series (not multi-year like report's 4-year bars)

---

## Drill-down & Report View

| Option | Description | Selected |
|--------|-------------|----------|
| Include pre-built charts + filters | Build specific chart views as pre-defined options, not custom axis builder | ✓ |
| Include custom axis builder | Full configurable chart where user picks x/y/grouping/stacking | |
| Defer all to v2 | Sales analysis tool is v2 | |

**User's choice:** Pre-built charts + filters
**Notes:** Custom axis builder deferred to v2

---

**Chart views selected (all three):**
1. Client monthly (stacked by ancho) — months x-axis, tons y-axis, stacked by ancho
2. Family monthly (stacked by client) — months x-axis, current + prior year, stacked by client
3. Client by familia/ancho heatmap — ancho x-axis, familia y-axis, cell color = tons

---

| Option | Description | Selected |
|--------|-------------|----------|
| Dedicated /report page | Separate page rendering full monthly report, print-friendly | ✓ |
| Export/print button on each page | Each page has a 'Report view' toggle | |
| Defer to v2 | Individual dashboard pages cover all content | |

**User's choice:** Dedicated /report page

---

| Option | Description | Selected |
|--------|-------------|----------|
| Scrollable single page | All sections stacked vertically, CSS page breaks | ✓ |
| Slide-style pagination | Navigate between pages like the PDF | |
| You decide | Claude picks best format | |

**User's choice:** Scrollable single page

---

## Cross-dashboard Filtering

| Option | Description | Selected |
|--------|-------------|----------|
| Just need FILT-03 | Period/scenario/toggle already exist, gap is entity filters | |
| Filters need to sync | Navigation should preserve filter state | |
| Both | Add FILT-03 + sync filters across pages | ✓ |

**User's choice:** Both — add entity filters AND sync across pages

---

| Option | Description | Selected |
|--------|-------------|----------|
| Sales + Profitability only | Client/family/product filters only where transaction data exists | ✓ |
| All pages | Add entity filters everywhere | |
| Sales + Profitability + Inventory | Include Inventory since it has product data | |

**User's choice:** Sales + Profitability only

---

| Option | Description | Selected |
|--------|-------------|----------|
| Multi-select | Pick multiple clients/families to compare | ✓ |
| Single-select | One entity at a time | |
| You decide | Claude picks | |

**User's choice:** Multi-select

---

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, add ancho filter | Include ancho/medida as filter dimension | ✓ |
| Only in sales analysis | Ancho filter only in dedicated tool | |
| Skip ancho filter | Ancho as chart dimension only | |

**User's choice:** Yes, add ancho filter globally on Sales/Profitability

---

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, cascade filters | Selecting family narrows products, client narrows families | ✓ |
| Independent filters | Each filter shows all options | |
| You decide | Claude picks | |

**User's choice:** Cascade filters

---

## Filter Architecture

| Option | Description | Selected |
|--------|-------------|----------|
| URL params | Carry current params via links when navigating | ✓ |
| Global client state | React context or zustand for global filter state | |
| URL params + localStorage | URL primary, localStorage fallback | |

**User's choice:** URL params (established pattern)

---

| Option | Description | Selected |
|--------|-------------|----------|
| Below global selectors | Secondary filter bar below Period/Scenario/View | ✓ |
| Sidebar panel | Collapsible sidebar with all filters | |
| Inline with each section | Per-section filter controls | |

**User's choice:** Below global selectors

---

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, clear all button | Resets entity filters, keeps period/scenario | ✓ |
| Individual clear per filter | Each dropdown has its own 'x' | |
| Both | Individual + global clear | |

**User's choice:** Clear all button

---

## Navigation & Page Structure

**User's choice (free text):** Flat nav with icons, collapsed labels that expand on hover. Page order matches report order.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Left sidebar | Vertical sidebar with icons, expand on hover | ✓ |
| Top bar | Horizontal nav at top | |
| You decide | Claude picks | |

**User's choice:** Left sidebar

---

## Data Tables & Formatting

| Option | Description | Selected |
|--------|-------------|----------|
| Match report colors | Red/green background fill for variance cells | |
| Text color only | Colored text without background fill | ✓ |
| You decide | Claude picks | |

**User's choice:** Text color only

---

| Option | Description | Selected |
|--------|-------------|----------|
| Match report structure | Monthly + Acumulado dual sections with full columns | |
| Simplified | Real, Budget, Delta, PY, Delta for selected view (monthly/YTD) | ✓ |
| You decide | Claude picks | |

**User's choice:** Simplified P&L columns

---

| Option | Description | Selected |
|--------|-------------|----------|
| M suffix for millions | '$6.3M' for large values | ✓ |
| Full numbers, no decimals | '$6,309,145' | |
| Context-dependent | Charts use M, tables show full | |

**User's choice:** M suffix for millions

---

## Print/Export Capability

| Option | Description | Selected |
|--------|-------------|----------|
| Print CSS only | CSS @media print for browser native print/save as PDF | ✓ |
| PDF export button | Dedicated button with html2pdf/puppeteer | |
| Both | Print CSS + PDF export | |
| Skip for now | Web view sufficient | |

**User's choice:** Print CSS only

---

## Performance & Data Volume

| Option | Description | Selected |
|--------|-------------|----------|
| Server-side | Filter params sent to Supabase | |
| Client-side | Fetch all data once, filter in-browser | |
| Hybrid | Server for initial/period/client, client for family/product/ancho | ✓ |

**User's choice:** Hybrid filtering

---

| Option | Description | Selected |
|--------|-------------|----------|
| Loading spinners | Clear skeleton/spinner feedback | |
| Optimistic with indicator | Keep current charts with 'updating...' badge | |
| You decide | Claude picks based on interaction pattern | ✓ |

**User's choice:** Claude's discretion

---

## Claude's Discretion

- Cash Flow comparison chart approach (extend stacked bars vs separate grouped bars)
- Loading UX pattern (spinners vs optimistic)
- Sidebar nav icon selection
- Chart tooltip formatting
- Heatmap color scale
- Mobile responsive sidebar behavior
- Print CSS page break placement

## Deferred Ideas

- Custom axis builder for sales analysis (Monday.com-style) — v2
- PDF export button — v2
- Multi-year (4+) historical bars — 3-series sufficient
- Inventory heatmap by product code with width buckets — future enhancement
- GETTEL projected flow timeline — v2 (GTTL-01/02)
