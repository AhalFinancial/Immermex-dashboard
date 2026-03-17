# Phase 5: Overview Dashboard - Context

**Gathered:** 2026-03-16
**Status:** Ready for planning

<domain>
## Phase Boundary

Executive KPI overview showing 8 financial metrics with traffic light indicators, budget scenario comparisons, year-over-year deltas, and automated narrative insights. This phase delivers the main dashboard view — detailed drill-downs, charts, and filtering are separate phases (6-10).

</domain>

<decisions>
## Implementation Decisions

### KPI card layout & content
- 4-column grid layout: 8 KPIs in 2 rows of 4
- Each card shows: main value, traffic light indicator, budget delta (%), and YoY delta (%)
- Deltas shown as percentage only (no absolute values) — cleaner, less cluttered
- KPI set as defined in roadmap: Ventas TON, Ventas MXN, Utilidad Bruta, Margen Bruto %, Precio Promedio/kg, Liquidez, Razon de Endeudamiento, Inventario Total
- Mobile responsive: 2-column grid on small screens

### Traffic light thresholds
- Hardcoded per KPI — each metric has its own green/yellow/red ranges
- Claude proposes reasonable manufacturing-sector defaults (user can adjust later)
- Config-only for now (defined in code/config file), UI editing deferred to a future phase
- Each KPI config specifies direction (higher-is-better or lower-is-better) for auto-inversion of traffic light logic (e.g., Endeudamiento: lower is better)

### Budget & YoY comparison display
- Budget scenario selector placed at top of page, next to period selector — global, changes all KPIs at once
- Default scenario: Optimista (not Base)
- Positive deltas shown in green with up arrow, negative in red with down arrow (respecting KPI direction)

### Narrative insights
- Dedicated section below the KPI grid with bullet points
- Professional/formal tone in Spanish — e.g., "Las ventas disminuyeron 37% respecto al presupuesto"
- Exception-based: only show insights when a KPI is yellow or red — silence means things are fine
- All text in Spanish only

### Claude's Discretion
- Exact threshold values per KPI (research manufacturing benchmarks)
- Card visual design (shadows, spacing, typography)
- Loading states and error handling
- Insight generation algorithm and ordering
- Period selector design and behavior

</decisions>

<specifics>
## Specific Ideas

- Default to Optimista scenario (not Base) — reflects user's planning perspective
- Traffic light should feel immediately scannable — user glances and knows status
- Insights section should be quiet when everything is green — no noise

</specifics>

<deferred>
## Deferred Ideas

- UI-editable traffic light thresholds — future phase (settings page)

</deferred>

---

*Phase: 05-overview-dashboard*
*Context gathered: 2026-03-16*
