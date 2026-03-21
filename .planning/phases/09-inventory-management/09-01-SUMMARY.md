---
phase: 09-inventory-management
plan: 01
subsystem: inventory
tags: [data-layer, types, calculations, pagination, stagnant-detection]
dependency_graph:
  requires: [kpi/calculations, kpi/data-fetching, supabase/server]
  provides: [inventory-types, inventory-calculations, inventory-data-fetching]
  affects: [09-02-PLAN.md]
tech_stack:
  added: []
  patterns: [pagination, KPI-calculation, familia-grouping, multi-criteria-filtering]
key_files:
  created:
    - src/lib/inventory/types.ts
    - src/lib/inventory/calculations.ts
    - src/lib/inventory/data-fetching.ts
  modified: []
decisions:
  - id: D-01
    summary: "STAGNANT_THRESHOLD set to 200mm per D-04 decision from 09-RESEARCH.md"
    rationale: "Items with ancho < 200mm are considered stagnant inventory"
  - id: D-02
    summary: "All KGS to TON conversions use centralized kgsToTon() function"
    rationale: "Ensures consistency with Overview dashboard and prevents conversion errors"
  - id: D-03
    summary: "Pagination uses 1000-row pages for both plant and fiscal inventory"
    rationale: "inventory_plant has 4,481 rows exceeding PostgREST 1000-row limit"
  - id: D-04
    summary: "Familia grouping handles null familia as 'Sin Familia'"
    rationale: "Ensures all products are grouped and displayed, no orphan records"
metrics:
  duration_minutes: 2
  tasks_completed: 2
  files_created: 3
  commits: 2
  completed_at: "2026-03-21T23:54:00Z"
---

# Phase 09 Plan 01: Inventory Data Layer Summary

**One-liner:** Created inventory data layer with types, calculations (grouping, filtering, stagnant detection), and paginated server-side data fetching for plant and fiscal inventory tables.

## What Was Built

### Task 1: Types and Calculations (Commit: e22555f)

**Created:**
- `src/lib/inventory/types.ts` - Type definitions for raw rows, grouped data, filter state, KPIs, and page data
- `src/lib/inventory/calculations.ts` - Pure calculation functions for grouping, filtering, and stagnant detection

**Key Exports:**

Types:
- `PlantInventoryRow`, `FiscalInventoryRow` - Raw row types from Supabase
- `FamiliaGroup<T>` - Generic grouped data for UI rendering (familia, totalTON, stagnantTON, productCount, products)
- `PlantProduct`, `FiscalProduct` - Product detail types for UI display
- `FilterState` - Multi-criteria filter state (search, familia, TON range, stagnant toggle)
- `InventoryKPIData` - KPI data with current and prior year values
- `InventoryPageData` - Complete page data contract

Calculations:
- `kgsToTon()` - Centralized KGS to TON conversion (consistent with Overview dashboard)
- `groupPlantByFamilia()`, `groupFiscalByFamilia()` - Group rows by familia, sort by totalTON descending
- `calculateStagnantTotal()` - Compute stagnant inventory total in TON (ancho < 200mm threshold)
- `applyPlantFilters()`, `applyFiscalFilters()` - Multi-criteria filtering (search, familia, TON range, stagnant toggle)
- `extractUniqueFamilias()` - Extract unique familia names for filter dropdown

**Stagnant Detection Logic:**
- Threshold: 200mm (const STAGNANT_THRESHOLD)
- Check: ancho is numeric AND < 200
- Handles null/empty ancho values (returns false for non-numeric)

### Task 2: Server-side Data Fetching (Commit: a26dfd2)

**Created:**
- `src/lib/inventory/data-fetching.ts` - Server-side paginated data fetching for inventory page

**Key Functions:**

- `fetchPlantInventoryPaginated()` - Fetches all plant inventory rows with pagination (4,481 rows exceed 1000-row limit)
- `fetchFiscalInventoryPaginated()` - Fetches all fiscal inventory rows with pagination (27 rows, paginated for consistency)
- `fetchInventoryPageData()` - Main data fetching function:
  - Takes periodId and priorYearPeriodId parameters
  - Fetches plant/fiscal rows for current and prior year in parallel
  - Computes KPIs: plantTON, fiscalTON, totalTON, stagnantTON
  - Returns InventoryPageData with rows and KPIs
- Re-exports `fetchAvailablePeriods` from kpi/data-fetching

**Pagination Pattern:**
- PAGE_SIZE = 1000
- Uses `.range(offset, offset + PAGE_SIZE - 1)` pattern from capital/data-fetching
- Loops until `rows.length < PAGE_SIZE`
- Handles 4,481-row inventory_plant dataset efficiently

**KPI Computation:**
- plantTON: sum of all plant existencia / 1000
- fiscalTON: sum of all fiscal existencia / 1000
- totalTON: plantTON + fiscalTON
- stagnantTON: calculateStagnantTotal([...plantRows, ...fiscalRows])
- Prior year KPIs computed identically for YoY comparison

## Deviations from Plan

None - plan executed exactly as written.

## Verification Results

**TypeScript Compilation:**
- All three files pass TypeScript compilation with no errors
- Type safety confirmed for all exports and imports

**Acceptance Criteria Met:**
- ✅ All type interfaces exported (PlantInventoryRow, FiscalInventoryRow, FamiliaGroup, FilterState, InventoryKPIData, InventoryPageData)
- ✅ All calculation functions exported (kgsToTon, groupPlantByFamilia, groupFiscalByFamilia, calculateStagnantTotal, applyPlantFilters, applyFiscalFilters, extractUniqueFamilias)
- ✅ STAGNANT_THRESHOLD = 200mm constant defined
- ✅ All KGS values converted to TON via kgsToTon() (never raw existencia)
- ✅ fetchInventoryPageData function exists with correct signature
- ✅ Pagination uses PAGE_SIZE = 1000 and .range() pattern
- ✅ Promise.all used for parallel fetching
- ✅ calculateStagnantTotal imported and used
- ✅ fetchAvailablePeriods re-exported

**Pattern Validation:**
- Follows kpi/calculations.ts and capital/calculations.ts patterns for pure functions
- Follows capital/data-fetching.ts pattern for pagination and parallel fetching
- Consistent with project convention: src/lib/{domain}/ structure

## Known Stubs

None - all functionality is fully implemented. No hardcoded empty values, placeholders, or TODO comments.

## Technical Notes

**Familia Grouping:**
- Null familia values are mapped to 'Sin Familia' string
- Ensures all products are grouped and displayed
- Groups sorted by totalTON descending for UX priority

**Filter Logic:**
- Filters applied at product level (row-by-row)
- UI re-groups filtered results per D-17
- Multi-criteria: search (free-text), familia (exact match), TON range (numeric), stagnant toggle (boolean)
- Search searches codigo+producto for plant, imi+material+proveedor for fiscal

**Stagnant Calculation:**
- Works on any row with existencia + ancho fields (generic type)
- Used for both KPI calculation and UI display
- Handles null/empty ancho values gracefully (returns NaN, checked before comparison)

**Pagination Necessity:**
- inventory_plant: 4,481 rows (exceeds 1000-row PostgREST limit)
- inventory_fiscal: 27 rows (paginated for consistency)
- Pattern reused from capital and kpi data-fetching modules

## Dependencies

**Imports:**
- `@/lib/supabase/server` - createClient for Supabase queries
- `@/lib/kpi/calculations` - TrialBalanceRow pattern reference (not directly used)
- `@/lib/kpi/data-fetching` - fetchAvailablePeriods re-export

**Exports Used By:**
- Plan 09-02 (UI components will consume these types and functions)

## Commits

| Hash    | Type | Description                                      | Files |
| ------- | ---- | ------------------------------------------------ | ----- |
| e22555f | feat | Create inventory types and calculations          | 2     |
| a26dfd2 | feat | Create inventory data fetching layer             | 1     |

## Self-Check: PASSED

**Created files exist:**
```
FOUND: src/lib/inventory/types.ts
FOUND: src/lib/inventory/calculations.ts
FOUND: src/lib/inventory/data-fetching.ts
```

**Commits exist:**
```
FOUND: e22555f
FOUND: a26dfd2
```

**Key exports verified:**
- types.ts exports 7 interfaces + 1 constant (PlantInventoryRow, FiscalInventoryRow, PlantProduct, FiscalProduct, FamiliaGroup, FilterState, INITIAL_FILTERS, InventoryKPIData, InventoryPageData)
- calculations.ts exports 7 functions (kgsToTon, groupPlantByFamilia, groupFiscalByFamilia, calculateStagnantTotal, applyPlantFilters, applyFiscalFilters, extractUniqueFamilias)
- data-fetching.ts exports 2 functions (fetchInventoryPageData, fetchAvailablePeriods)

**Pattern compliance:**
- Pagination: ✅ PAGE_SIZE = 1000, .range(offset, offset + PAGE_SIZE - 1)
- KGS to TON: ✅ Centralized kgsToTon() function used everywhere
- Stagnant threshold: ✅ const STAGNANT_THRESHOLD = 200
- Parallel fetching: ✅ Promise.all for current + prior year data

All checks passed. Plan 09-01 is complete and ready for Plan 09-02 (UI components).
