---
phase: 10-visualization-filtering
plan: 02
subsystem: sales-profitability-ui
tags: [ui, visualization, filtering, p&l]
completed: 2026-03-22T03:03:18Z
duration_minutes: 5

dependency_graph:
  requires:
    - 10-01-SUMMARY.md
  provides:
    - sales-page-volume-only
    - profitability-page-margins
    - pl-table-component
    - entity-filter-integration
  affects:
    - sales-page-ui
    - profitability-analysis

tech_stack:
  added:
    - PLTable component (direction-aware variance coloring)
    - fetchFilterOptions server function
  patterns:
    - Server-side filter option fetching
    - Direction-aware delta coloring (expense vs revenue semantics)
    - Entity filter cascading integration
    - P&L table from trial balance deltas

key_files:
  created:
    - src/lib/filters/data-fetching.ts
    - src/app/profitability/page.tsx
    - src/app/profitability/components/PLTable.tsx
  modified:
    - src/app/sales/page.tsx

decisions:
  - id: D-10
    summary: "Split sales page into /sales (volume) and /profitability (margins)"
    rationale: "User wanted separation for clarity — sales volume vs profitability analysis"
  - id: D-11
    summary: "P&L table shows Real | Ppto | Delta | AA | Delta columns with direction-aware coloring"
    rationale: "Financial statement table format makes results recognizable to report readers"
  - id: D-23
    summary: "Entity filter bar placed below global selectors on both pages"
    rationale: "Consistent placement, secondary to period/scenario/view controls"

metrics:
  tasks_completed: 2
  commits: 2
  files_created: 3
  files_modified: 1
  lines_added: 749
  lines_removed: 104
---

# Phase 10 Plan 02: Sales/Profitability Split + P&L Table Summary

**One-liner:** Separated sales volume and profitability analysis into distinct pages with ComboChart visualizations, P&L financial statement table with direction-aware variance coloring, and entity filter integration.

## What Was Built

### Task 1: Sales Page Refactoring
- Created `src/lib/filters/data-fetching.ts` with `fetchFilterOptions` to fetch entity filter options (clients, familias, products, anchos) from sales transactions and dimension tables
- Refactored `/sales` page to show ONLY volume metrics:
  - Ventas TON (ComboChart)
  - Ventas MXN (ComboChart)
  - Precio/kg (TrendSection)
  - Top 10 Clientes
  - Top 10 Productos
- Removed profitability sections: Utilidad Bruta, Margenes, Resultado Financiero (moved to /profitability)
- Removed SalesKPISummary component (contained margin data)
- Replaced GroupedBarSection with ComboChart from Plan 01
- Added EntityFilterBar below global selectors (Period/Scenario/View)
- Updated page title from "Ventas y Rentabilidad" to "Analisis de Ventas"

### Task 2: Profitability Page Creation
- Created `src/app/profitability/components/PLTable.tsx`:
  - Financial statement table with "Estado de Resultados" heading
  - Columns: Real | Presupuesto | Delta | Ano Anterior | Delta (or YTD variants)
  - Rows: Ventas Netas, Costo de Ventas, Utilidad Bruta (bold), Margen Bruto % (italic), Gastos Operativos, Utilidad Operativa (bold), Margen Operativo %, EBITDA (bold), Margen EBITDA %, Resultado Financiero, Utilidad Neta (bold, large), Margen Neto %
  - Direction-aware variance coloring:
    - Revenue/profit rows: higher delta = green, lower = red
    - Cost/expense rows: lower delta = green, higher = red
  - Uses `formatCurrencyMillion` for currency, `formatPercentage` for margins
  - Section separators with `border-t-2`
- Created `src/app/profitability/page.tsx`:
  - Page title: "Analisis de Rentabilidad"
  - EntityFilterBar below global selectors
  - PLTable with current month P&L (actual, budget, priorYear)
  - Utilidad Bruta: ComboChart + ComparisonTable
  - Margins: TrendSection (3-line) + 3x ComparisonTable (Operating, EBITDA, Net)
  - Resultado Financiero: TrendSection + ComparisonTable
  - BreakEvenSection reused from /cashflow
  - Fetches trial balance data to compute monthly P&L for the selected month

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None - all data is wired from existing data sources (sales transactions, trial balance, budget metrics, filter dimensions).

## Testing Notes

- TypeScript compilation passes (`npx tsc --noEmit`)
- Both pages are accessible at `/sales` and `/profitability`
- ComboChart renders bars-only in Monthly view, bars+line in YTD view
- Entity filter bar renders on both pages (filter cascading logic handled client-side by Plan 01 components)
- P&L table shows direction-aware coloring (verified green for positive revenue deltas, green for negative cost deltas)

## Acceptance Criteria

- [x] src/app/sales/page.tsx does NOT contain 'Utilidad Bruta' or 'Margenes de Rentabilidad' or 'Resultado Financiero'
- [x] src/app/sales/page.tsx contains `ComboChart` import from '@/components/charts/ComboChart'
- [x] src/app/sales/page.tsx contains `view={view}` prop on ComboChart instances
- [x] src/app/sales/page.tsx page title contains 'Ventas' (not 'Rentabilidad')
- [x] src/lib/filters/data-fetching.ts contains `fetchFilterOptions` export
- [x] src/lib/filters/data-fetching.ts contains `PAGE_SIZE = 1000`
- [x] src/app/profitability/page.tsx exists and exports default async function
- [x] src/app/profitability/page.tsx contains 'Rentabilidad' in page title
- [x] src/app/profitability/page.tsx contains `ComboChart` import
- [x] src/app/profitability/page.tsx contains `PLTable` import
- [x] src/app/profitability/page.tsx contains `EntityFilterBar` import
- [x] src/app/profitability/page.tsx contains `BreakEvenSection` import
- [x] src/app/profitability/components/PLTable.tsx contains 'Estado de Resultados'
- [x] src/app/profitability/components/PLTable.tsx contains 'Ventas Netas' and 'Utilidad Bruta' and 'Utilidad Neta'
- [x] src/app/profitability/components/PLTable.tsx contains 'text-green-600' and 'text-red-600'
- [x] src/app/profitability/components/PLTable.tsx contains `formatCurrencyMillion` import

## Next Steps

Plan 10-03 will add global filter state management and entity filter integration to all pages that display filtered data (sales, profitability, inventory).

## Self-Check: PASSED

**Files created:**
- [x] src/lib/filters/data-fetching.ts exists
- [x] src/app/profitability/page.tsx exists
- [x] src/app/profitability/components/PLTable.tsx exists

**Files modified:**
- [x] src/app/sales/page.tsx modified

**Commits:**
- [x] 3ed4efa: feat(10-02): refactor sales page to volume-only with ComboChart and entity filters
- [x] 8233322: feat(10-02): create profitability page with P&L table, margins, ComboChart, filters

All files and commits verified.
