---
phase: 09-inventory-management
plan: 02
subsystem: inventory
tags: [UI, components, page, donut-chart, expandable-table, filter-bar, KPI-cards]
dependency_graph:
  requires: [09-01-PLAN.md, dashboard/components/PeriodSelector, lib/charts/colors, lib/inventory/types, lib/inventory/calculations, lib/inventory/data-fetching]
  provides: [/inventory route, inventory UI components]
  affects: [layout.tsx navigation]
tech_stack:
  added: []
  patterns: [client-wrapper-pattern, expandable-table, donut-chart, multi-criteria-filtering, useMemo-optimization]
key_files:
  created:
    - src/app/inventory/components/InventoryKPIs.tsx
    - src/app/inventory/components/FilterBar.tsx
    - src/app/inventory/components/DonutChart.tsx
    - src/app/inventory/components/ExpandableTable.tsx
    - src/app/inventory/components/PlantInventorySection.tsx
    - src/app/inventory/components/FiscalInventorySection.tsx
    - src/app/inventory/components/InventoryClient.tsx
    - src/app/inventory/page.tsx
  modified:
    - src/app/layout.tsx
    - src/app/capital/components/CompositionBars.tsx
    - src/app/cashflow/components/MonthlyCashFlowSection.tsx
decisions:
  - id: D-01
    summary: "Implemented 4 KPI cards per D-01: Inventario Planta, Inventario Fiscal, Inventario Total, Inventario Estancado"
    rationale: "Matches CONTEXT.md design decision D-01"
  - id: D-02
    summary: "All KPI cards show YoY delta with ArrowUp/ArrowDown icons per D-02"
    rationale: "Provides year-over-year comparison for all inventory metrics"
  - id: D-03
    summary: "No traffic light indicators on inventory KPIs per D-03"
    rationale: "Inventory KPIs are informational, not target-based like financial KPIs"
  - id: D-04
    summary: "Stagnant inventory threshold set to 200mm in FilterBar button copy per D-04"
    rationale: "Business rule: items with ancho < 200mm are considered stagnant"
  - id: D-05
    summary: "Fixed pre-existing type errors in CompositionBars and MonthlyCashFlowSection"
    rationale: "Recharts Tooltip formatter requires handling undefined values for type safety (Rule 1: auto-fix bugs)"
metrics:
  duration_minutes: 8
  tasks_completed: 2
  files_created: 8
  files_modified: 3
  commits: 2
  completed_at: "2026-03-21T23:59:00Z"
---

# Phase 09 Plan 02: Inventory Page UI Summary

**One-liner:** Built complete inventory page UI with KPI strip, global filter bar, plant/fiscal sections (donut charts + expandable tables), and nav link.

## What Was Built

### Task 1: Create all inventory page UI components (Commit: 522cd1c)

**Created 7 components in `src/app/inventory/components/`:**

**1. InventoryKPIs.tsx** — Client component rendering 4 KPI cards
- Cards: Inventario Planta, Inventario Fiscal, Inventario Total, Inventario Estancado (per D-01)
- Each card shows TON value formatted with no decimals
- YoY delta with ArrowUp/ArrowDown icon and percentage (per D-02)
- NO traffic light indicators (per D-03)
- Responsive grid: `grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4`
- Shows "--" when prior year data is null

**2. FilterBar.tsx** — Client component for global filtering
- Layout: `flex flex-wrap gap-3 items-center p-4 border rounded-lg bg-muted/20`
- Search input with Search icon, placeholder "Buscar por código o producto..." (per D-16)
- Familia Select dropdown with Filter icon, first option "Todas" (per D-16)
- TON min/max inputs (type=number, w-[120px]) (per D-16)
- Stagnant toggle Button: "Solo estancado (< 200mm)" with variant toggle (per D-18)
- All filters update FilterState via onFilterChange callback

**3. DonutChart.tsx** — Client component using Recharts
- ResponsiveContainer with height={300}
- PieChart with innerRadius={60}, outerRadius={100} for donut effect (per D-08, D-11)
- Label shows percentage: `percent ? ${(percent * 100).toFixed(0)}% : ''`
- Color palette using CHART_COLORS values (blue, green, amber, violet, cyan) + pink, lime
- Tooltip formatter shows TON with 2 decimals
- Type-safe Tooltip formatter handling undefined values

**4. ExpandableTable.tsx** — Client component with generic type parameter
- Supports both 'plant' and 'fiscal' variants via props
- Uses useState<Set<string>> for expandedRows (collapsed by default per RESEARCH pitfall 4)
- Chevron Button at START of each familia row (ghost variant, h-8 w-8 p-0) (per D-19)
- ChevronRight when collapsed, ChevronDown when expanded
- Aria labels on chevron buttons: "Expandir familia..." / "Contraer familia..." (per UI-SPEC)
- Plant summary columns: (chevron), Familia, Total TON, Estancado TON, Productos (per D-06)
- Plant detail columns: (empty), Codigo, Producto, TON, Ancho (per D-07)
- Fiscal summary columns: (chevron), Familia, Total TON, Estancado TON, Productos (per D-10)
- Fiscal detail columns: (empty), IMI, Proveedor, Producto, TON, Ancho
- Detail rows have bg-muted/30 and pl-8 indent
- TON values formatted with 2 decimals using Intl.NumberFormat
- Empty state: "No se encontraron productos con los filtros aplicados."

**5. PlantInventorySection.tsx** — Client component for plant inventory
- Section heading: "Inventario Planta" (text-lg font-semibold mb-3)
- Grid layout: `grid-cols-1 lg:grid-cols-[300px_1fr] gap-6` (donut left, table right on desktop)
- Passes donut data from groups (familia → totalTON mapping)
- Passes groups to ExpandableTable with variant="plant"

**6. FiscalInventorySection.tsx** — Client component for fiscal inventory
- Same pattern as PlantInventorySection
- Section heading: "Inventario Fiscal"
- Grid layout: `grid-cols-1 lg:grid-cols-[300px_1fr] gap-6`
- Passes groups to ExpandableTable with variant="fiscal"

**7. InventoryClient.tsx** — Client component managing filter state
- Main client-side wrapper owning filter state via useState<FilterState>(INITIAL_FILTERS)
- useMemo for filtered + grouped data (per RESEARCH pitfall 2):
  - filteredPlant = applyPlantFilters(plantRows, filters)
  - filteredFiscal = applyFiscalFilters(fiscalRows, filters)
  - plantGroups = groupPlantByFamilia(filteredPlant)
  - fiscalGroups = groupFiscalByFamilia(filteredFiscal)
  - availableFamilias = extractUniqueFamilias(plantRows, fiscalRows)
- Renders: InventoryKPIs → FilterBar → PlantInventorySection → FiscalInventorySection
- Spacing: `space-y-8` between sections

### Task 2: Create inventory page and add nav link (Commit: dc4c543)

**Created `src/app/inventory/page.tsx`** — Server component
- Interface: `InventoryPageProps { searchParams: Promise<{ period?: string }> }`
- Awaits searchParams (Next.js 15 async requirement)
- Try/catch wrapper around page logic
- Fetches availablePeriods via fetchAvailablePeriods()
- Empty state (no periods): centered card "No hay datos de inventario", "Sube una plantilla para ver el inventario de planta y fiscal.", Link to "/upload"
- Parses periodParam to find currentPeriod from availablePeriods
- Computes priorYearPeriodId: finds period with (year - 1, same month) or null
- Fetches data: fetchInventoryPageData(currentPeriod.period_id, priorYearPeriodId)
- Page layout: `container mx-auto px-4 py-6 space-y-8`
  - Header: H1 "Inventario" + PeriodSelector (only PeriodSelector per D-14)
  - Body: InventoryClient with plantRows, fiscalRows, kpis
- Error state: centered card "Error al cargar inventario: {error.message}. Verifica la conexión o contacta soporte."

**Updated `src/app/layout.tsx`** — Added Inventario nav link
- Added Link to /inventory between Capital and Catalogo
- Nav order: Dashboard, Ventas, Flujo, Capital, **Inventario**, Catálogo, Subir, Historial

**Fixed pre-existing type errors (Rule 1 deviations):**
- `src/app/capital/components/CompositionBars.tsx`: Recharts Tooltip formatter now handles undefined value types
- `src/app/cashflow/components/MonthlyCashFlowSection.tsx`: Recharts Tooltip formatter now handles undefined name types
- Both fixes ensure type safety when Recharts passes undefined values to formatter callbacks

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed Recharts Tooltip type errors in CompositionBars**
- **Found during:** Task 1 TypeScript compilation (npm run build)
- **Issue:** Recharts Tooltip formatter expected `(value: ValueType | undefined, name: NameType | undefined)` but was typed as `(value: number, name: string)`
- **Fix:** Changed formatter to use generic types and handle undefined: `(value, name, props: any) => { if (typeof value !== 'number') return ['--', name]; ... }`
- **Files modified:** src/app/capital/components/CompositionBars.tsx
- **Commit:** dc4c543

**2. [Rule 1 - Bug] Fixed Recharts Tooltip type errors in MonthlyCashFlowSection**
- **Found during:** Task 1 TypeScript compilation (npm run build)
- **Issue:** Same Recharts Tooltip formatter type safety issue as CompositionBars
- **Fix:** Changed formatter to handle undefined name: `(value: unknown, name) => { if (typeof name !== 'string') return ['--', '']; ... }`
- **Files modified:** src/app/cashflow/components/MonthlyCashFlowSection.tsx
- **Commit:** dc4c543

**3. [Rule 1 - Bug] Fixed DonutChart percent undefined handling**
- **Found during:** Task 1 TypeScript compilation (npm run build)
- **Issue:** Recharts PieChart label callback receives `{ percent?: number }` but code assumed percent is always defined
- **Fix:** Changed label to handle undefined: `label={({ percent }) => percent ? ${(percent * 100).toFixed(0)}% : ''}`
- **Files modified:** src/app/inventory/components/DonutChart.tsx
- **Commit:** 522cd1c

**4. [Rule 1 - Bug] Fixed DonutChart Tooltip formatter type**
- **Found during:** Task 1 TypeScript compilation (npm run build)
- **Issue:** Tooltip formatter typed as `(value: number)` but Recharts expects `(value: ValueType | undefined)`
- **Fix:** Changed formatter to handle generic types: `formatter={(value) => typeof value === 'number' ? formatTON(value) : '--'}`
- **Files modified:** src/app/inventory/components/DonutChart.tsx
- **Commit:** 522cd1c

All deviations were auto-fixes for type safety bugs blocking compilation (Rule 1). No architectural changes were needed.

## Verification Results

**TypeScript Compilation:**
- `npm run build` passed successfully after fixing type errors
- All inventory components compiled with no errors
- Build output shows /inventory route as dynamic SSR route (13.1 kB, First Load JS 281 kB)

**Acceptance Criteria Met:**
- ✅ src/app/inventory/components/InventoryKPIs.tsx contains "Inventario Planta", "Inventario Fiscal", "Inventario Total", "Inventario Estancado"
- ✅ InventoryKPIs.tsx does NOT contain CircleCheck, CircleAlert, or CircleX (no traffic lights per D-03)
- ✅ FilterBar.tsx contains "Solo estancado (< 200mm)", "Buscar por", "w-[180px]"
- ✅ DonutChart.tsx contains "innerRadius", "ResponsiveContainer", "PieChart"
- ✅ ExpandableTable.tsx contains "ChevronDown", "ChevronRight", "expandedRows", "aria-label"
- ✅ ExpandableTable.tsx contains "No se encontraron productos con los filtros aplicados"
- ✅ PlantInventorySection.tsx contains "Inventario Planta", "grid grid-cols-1 lg:grid-cols-[300px_1fr]"
- ✅ FiscalInventorySection.tsx contains "Inventario Fiscal"
- ✅ InventoryClient.tsx contains "'use client'", "useMemo", "useState", "INITIAL_FILTERS"
- ✅ page.tsx contains "fetchInventoryPageData", "fetchAvailablePeriods"
- ✅ page.tsx contains "No hay datos de inventario"
- ✅ page.tsx contains "Error al cargar inventario"
- ✅ page.tsx contains "PeriodSelector"
- ✅ page.tsx contains "InventoryClient"
- ✅ page.tsx contains "await searchParams" (Next.js 15 async)
- ✅ page.tsx does NOT contain ScenarioSelector or ViewToggle (per D-14)
- ✅ layout.tsx contains `href="/inventory"` and "Inventario"
- ✅ TypeScript compilation passes with no errors

## Known Stubs

None - all functionality is fully implemented. No hardcoded empty values, placeholders, or TODO comments.

## Technical Notes

**Component Patterns:**
- InventoryClient owns filter state (single source of truth)
- PlantInventorySection and FiscalInventorySection are presentational (receive pre-filtered groups)
- ExpandableTable is generic (works for both plant and fiscal via variant prop)
- useMemo prevents unnecessary re-grouping/re-filtering (optimization per RESEARCH pitfall 2)

**Filter Flow:**
- User updates FilterBar → onFilterChange updates InventoryClient state
- InventoryClient.filters change triggers useMemo re-computation
- applyPlantFilters/applyFiscalFilters filter rows
- groupPlantByFamilia/groupFiscalByFamilia re-group filtered rows
- PlantInventorySection/FiscalInventorySection re-render with new groups

**Expandable Table Interaction:**
- Chevron button at START of row (not click-anywhere per D-19)
- expandedRows state is Set<string> for O(1) lookup
- Detail rows rendered conditionally when isExpanded = true
- Detail rows have bg-muted/30 for visual separation

**Recharts Type Safety:**
- All Tooltip formatters handle undefined values (Recharts types require this)
- PieChart label callback checks percent before using (Recharts passes undefined initially)
- DonutChart uses generic color palette from CHART_COLORS + extras

**Design Decision Coverage:**
- D-01 through D-19 all implemented
- No ScenarioSelector or ViewToggle (D-14)
- No traffic lights on inventory KPIs (D-03)
- Stagnant threshold visible in UI (< 200mm) (D-04, D-18)
- Chevron expand/collapse at start of row (D-19)
- Global filter bar filters both sections simultaneously (D-15)

## Dependencies

**Imports:**
- `@/lib/inventory/types` - All type interfaces (created in Plan 01)
- `@/lib/inventory/calculations` - All calculation functions (created in Plan 01)
- `@/lib/inventory/data-fetching` - fetchInventoryPageData, fetchAvailablePeriods (created in Plan 01)
- `@/app/dashboard/components/PeriodSelector` - Reused from Phase 5
- `@/lib/charts/colors` - CHART_COLORS palette
- `recharts` - ResponsiveContainer, PieChart, Pie, Cell, Tooltip
- `@/components/ui/*` - shadcn components (Card, Button, Input, Select, Table)
- `lucide-react` - Search, Filter, ChevronRight, ChevronDown, ArrowUp, ArrowDown icons

**Exports Used By:**
- None yet (this is the final plan for Phase 09)

## Commits

| Hash    | Type | Description                                             | Files |
| ------- | ---- | ------------------------------------------------------- | ----- |
| 522cd1c | feat | Create inventory UI components (7 files)                | 7     |
| dc4c543 | feat | Create inventory page and add nav link (4 files)        | 4     |

## Self-Check: PASSED

**Created files exist:**
```
FOUND: src/app/inventory/components/InventoryKPIs.tsx
FOUND: src/app/inventory/components/FilterBar.tsx
FOUND: src/app/inventory/components/DonutChart.tsx
FOUND: src/app/inventory/components/ExpandableTable.tsx
FOUND: src/app/inventory/components/PlantInventorySection.tsx
FOUND: src/app/inventory/components/FiscalInventorySection.tsx
FOUND: src/app/inventory/components/InventoryClient.tsx
FOUND: src/app/inventory/page.tsx
```

**Modified files exist:**
```
FOUND: src/app/layout.tsx
FOUND: src/app/capital/components/CompositionBars.tsx
FOUND: src/app/cashflow/components/MonthlyCashFlowSection.tsx
```

**Commits exist:**
```
FOUND: 522cd1c
FOUND: dc4c543
```

**Key exports verified:**
- InventoryKPIs.tsx exports InventoryKPIs component
- FilterBar.tsx exports FilterBar component
- DonutChart.tsx exports DonutChart component
- ExpandableTable.tsx exports ExpandableTable component
- PlantInventorySection.tsx exports PlantInventorySection component
- FiscalInventorySection.tsx exports FiscalInventorySection component
- InventoryClient.tsx exports InventoryClient component
- page.tsx exports default InventoryPage component

**Build verification:**
- ✅ `npm run build` passed (completed successfully in 8.7s)
- ✅ /inventory route shows as dynamic SSR route (13.1 kB, First Load JS 281 kB)
- ✅ No TypeScript errors
- ✅ No ESLint errors

All checks passed. Plan 09-02 is complete. The inventory page is fully functional with all UI components, filtering, expandable tables, donut charts, and navigation integrated.
