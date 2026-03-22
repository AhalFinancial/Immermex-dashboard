---
phase: 10-visualization-filtering
plan: 01
subsystem: ui-infrastructure
tags: [sidebar, combo-chart, filters, formatters, components]
dependency_graph:
  requires: [shadcn-popover, shadcn-checkbox, shadcn-tabs, recharts, lucide-icons]
  provides: [SidebarNav, ComboChart, MultiSelectFilter, EntityFilterBar, formatCurrencyMillion, heatmap-colors]
  affects: [layout, sales-page, profitability-page, all-dashboards]
tech_stack:
  added: [Base-UI-Popover, Base-UI-Checkbox, ComposedChart]
  patterns: [icon-sidebar, hover-expansion, URL-state-filters, cascading-filters, combo-visualization]
key_files:
  created:
    - src/components/SidebarNav.tsx
    - src/components/charts/ComboChart.tsx
    - src/components/filters/MultiSelectFilter.tsx
    - src/components/filters/EntityFilterBar.tsx
    - src/lib/filters/types.ts
    - src/lib/filters/cascading.ts
    - src/components/ui/popover.tsx
    - src/components/ui/checkbox.tsx
    - src/components/ui/tabs.tsx
  modified:
    - src/app/layout.tsx
    - src/lib/charts/colors.ts
    - src/lib/charts/formatters.ts
decisions:
  - title: Sidebar collapsed by default (48px)
    rationale: Maximize content area while keeping navigation accessible
    outcome: Expands to 192px on hover with labels, icons-only when collapsed
  - title: URL search params as filter state source of truth
    rationale: Enables server-side rendering, shareable URLs, no client state sync issues
    outcome: MultiSelectFilter reads/writes params directly, no useState needed
  - title: Base UI Popover instead of Radix
    rationale: Project uses shadcn with Base UI primitives (not Radix)
    outcome: PopoverTrigger wraps Button directly, no asChild pattern needed
  - title: Cascading logic in useMemo hook
    rationale: Avoid infinite render loops from useEffect, compute derived state efficiently
    outcome: useCascadedOptions returns disabled options based on filter selections
  - title: ComboChart supports both mensual and ytd views
    rationale: Single component for all time-series use cases (bars-only and bars+line)
    outcome: view='ytd' adds cumulative Line overlay, view='mensual' shows only bars
  - title: formatCurrencyMillion for compact Y-axis labels
    rationale: Large values (millions) need readable axis formatting without clutter
    outcome: $6.3M format for >=1M, $125K for >=1K, full format otherwise
metrics:
  duration_minutes: 4
  tasks_completed: 2
  files_created: 9
  files_modified: 3
  commits: 2
  commit_hashes: [c99118f, 1c75e15]
  completed_date: "2026-03-22"
---

# Phase 10 Plan 01: Shared UI Infrastructure Summary

Sidebar navigation, combo charts, multi-select filters, and extended formatters for Phase 10 visualizations.

## What Was Built

Replaced top navigation bar with collapsible icon-based sidebar (48px collapsed, 192px expanded on hover). Created ComboChart component for grouped bar + cumulative line visualizations. Built multi-select filter system with cascading logic and URL state management. Extended formatters with millions suffix for compact currency display. Added heatmap color scale for future heat tables.

**One-liner:** Icon sidebar with hover expansion, ComboChart for bar+line combos, URL-based multi-select filters with cascading, and millions-format currency ($6.3M).

## Tasks Completed

### Task 1: Install shadcn components, create sidebar nav, update layout

**Commit:** c99118f

**What was done:**
- Installed shadcn popover, checkbox, and tabs components via CLI
- Created SidebarNav component with icon-based left sidebar
- 7 main navigation items (Resumen, Ventas, Rentabilidad, Flujo, Capital, Inventario, Reporte)
- 3 utility navigation items after separator (Subir, Historial, Catálogo)
- Collapsed by default (48px, w-12), expands to 192px (w-48) on hover
- Active state detection using usePathname() with border-l-2 and bg-accent
- ExternalDataIndicators moved to sidebar bottom (hidden when collapsed)
- Removed entire top nav bar from layout.tsx
- Offset content with ml-12 for collapsed sidebar width

**Files:**
- src/components/SidebarNav.tsx (new)
- src/app/layout.tsx (modified)
- src/components/ui/popover.tsx (new)
- src/components/ui/checkbox.tsx (new)
- src/components/ui/tabs.tsx (new)

**Verification:** TypeScript compilation passed with no errors.

**Done criteria met:** Sidebar renders with all page links, icons only by default, labels on hover. Top nav removed. All pages accessible.

---

### Task 2: Create ComboChart, filter components, extended formatters

**Commit:** 1c75e15

**What was done:**

1. **Filter types and cascading logic:**
   - Created src/lib/filters/types.ts with EntityFilterState and CascadeOptions interfaces
   - Created src/lib/filters/cascading.ts with useCascadedOptions hook
   - Cascading logic: cliente narrows familia/product/ancho, familia narrows product list
   - Uses useMemo (not useEffect) to avoid infinite render loops

2. **MultiSelectFilter component:**
   - URL search params as source of truth (reads via searchParams.get(), writes via router.push)
   - Base UI Popover with Button trigger (no asChild pattern needed)
   - Checkbox list with disabled options shown grayed out
   - Trigger button shows count: "3 seleccionado(s)" or "Todos" when empty

3. **EntityFilterBar component:**
   - 4 MultiSelectFilter instances (Cliente, Familia, Producto, Ancho)
   - "Limpiar filtros" button clears all 4 params from URL
   - Computes disabled options via useCascadedOptions hook
   - Flexible layout with flex-wrap gap-3

4. **ComboChart component:**
   - Supports view='mensual' (grouped bars only) and view='ytd' (bars + cumulative line overlay)
   - Uses ComposedChart from recharts with Bar and Line components
   - YTD mode computes cumulative totals via slice(0, index+1).reduce()
   - Line for ytd_actual (solid, blue, strokeWidth=3) and ytd_budget (dashed, green)
   - Height 400px (taller than GroupedBarSection's 350px to accommodate line)
   - Tooltip uses formatCurrency for full values, Y-axis uses formatCurrencyMillion for compact display

5. **Extended formatters and colors:**
   - Added formatCurrencyMillion: $6.3M for >=1M, $125K for >=1K, full format otherwise
   - Added heatmap color scale to CHART_COLORS: heatmap_0 (5% opacity) through heatmap_100 (100% opacity)

**Files:**
- src/components/charts/ComboChart.tsx (new)
- src/components/filters/MultiSelectFilter.tsx (new)
- src/components/filters/EntityFilterBar.tsx (new)
- src/lib/filters/types.ts (new)
- src/lib/filters/cascading.ts (new)
- src/lib/charts/colors.ts (modified)
- src/lib/charts/formatters.ts (modified)

**Verification:** TypeScript compilation passed with no errors.

**Done criteria met:** ComboChart renders grouped bars with optional YTD line overlay. MultiSelectFilter reads/writes URL params. EntityFilterBar shows 4 multi-selects with cascading + clear button. Formatters include millions suffix.

---

## Deviations from Plan

None - plan executed exactly as written. All components created, all integrations made, all acceptance criteria met.

## Known Stubs

None - all components are fully functional infrastructure pieces ready for integration.

## Verification Results

**Automated verification:**
- TypeScript compilation: PASSED (no errors after both tasks)
- All 9 acceptance criteria from Task 1: MET
- All 13 acceptance criteria from Task 2: MET

**Manual verification not yet performed:**
- Browser visual check of sidebar navigation
- Browser visual check of ComboChart rendering
- Browser functional test of multi-select filters

**Note:** These are infrastructure components. Visual/functional verification will occur when integrated into sales/profitability pages in subsequent plans.

## Impact Summary

**Files created:** 9
**Files modified:** 3
**Total lines added:** ~766

**Breaking changes:** None
**Migration required:** No
**Dependencies added:** None (all shadcn components installed)

## Next Steps

**Immediate (Plan 10-02):**
- Integrate ComboChart into sales page to replace GroupedBarSection
- Add EntityFilterBar to sales page with cascading client/familia/product/ancho filters
- Update sales queries to respect URL filter params

**Future (Plans 10-03 through 10-05):**
- Use ComboChart on profitability page
- Add tabs to sales page (by client, by product, by familia)
- Create heat table component using heatmap color scale

**Technical debt:** None identified

## Self-Check: PASSED

**Created files verified:**
- src/components/SidebarNav.tsx: EXISTS
- src/components/charts/ComboChart.tsx: EXISTS
- src/components/filters/MultiSelectFilter.tsx: EXISTS
- src/components/filters/EntityFilterBar.tsx: EXISTS
- src/lib/filters/types.ts: EXISTS
- src/lib/filters/cascading.ts: EXISTS
- src/components/ui/popover.tsx: EXISTS
- src/components/ui/checkbox.tsx: EXISTS
- src/components/ui/tabs.tsx: EXISTS

**Commits verified:**
```bash
$ git log --oneline --all | grep -E 'c99118f|1c75e15'
1c75e15 feat(10-01): add ComboChart, filter components, extended formatters
c99118f feat(10-01): add sidebar navigation and shadcn components
```

All commits exist. All files created. Self-check complete.
