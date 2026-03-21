---
phase: 03-chart-of-accounts-catalogue
plan: 03
subsystem: Catalog UI & Account Hierarchy
tags: [catalog-ui, tree-view, account-classifier, subcategory, inline-editing]
completed: 2026-03-16T09:30:00Z
duration_minutes: 90

dependencies:
  requires:
    - 03-01-PLAN (Backend Mapping Libraries)
    - 03-02-PLAN (Upload Pipeline Integration)
  provides:
    - Catalog page with tree and table views
    - Inline account type editing with optimistic updates
    - Pasivo subcategory dropdown for manual classification
    - Paginated account catalog fetching via RPC
    - Correct 3-segment account code hierarchy
  affects:
    - Phase 4+ (financial reports will consume classified accounts)

tech_stack:
  patterns:
    - Paginated RPC fetching to bypass PostgREST 1000-row limit
    - Optimistic updates with error rollback for inline editing
    - 3-segment account code format (AAA-BBB-CCC) hierarchy detection
    - Synthetic parent auto-creation for missing intermediate accounts
    - SECURITY DEFINER RPC functions to bypass RLS with anon key
    - Bulk SQL INSERT...SELECT instead of row-by-row loops

key_files:
  created:
    - src/app/catalog/page.tsx
    - src/app/catalog/CatalogClient.tsx
    - src/app/catalog/components/AccountTree.tsx
    - src/app/catalog/components/AccountTable.tsx
    - src/app/catalog/components/AccountFilters.tsx
  modified:
    - src/app/catalog/actions.ts
    - src/app/upload/actions.ts
    - src/lib/mapping/account-classifier.ts
    - supabase/migrations/00006_account_mapping_enhancements.sql
    - src/app/layout.tsx

decisions:
  - "3-segment account code format: AAA-BBB-CCC where 000 segments determine hierarchy level"
  - "Level 1: 000-000-XXX (headers), Level 2: XXX-000-000, Level 3: XXX-YYY-000, Level 4: XXX-YYY-ZZZ"
  - "Activo Circulante = accounts 102-119, Activo Fijo = accounts 120+ (hardcoded ranges)"
  - "Pasivo level 2 accounts default to 000-000-200, user manually classifies as Corto/Largo Plazo via dropdown"
  - "Synthetic parent accounts auto-created when intermediate parents missing from Balanza data"
  - "Missing base-100 level 1 parents (e.g., 000-000-600) auto-created during classification"
  - "Removed fact table linking UPDATEs from upsert_dimension_entities to avoid statement timeouts"
  - "Paginated RPC fetching with .range() to bypass PostgREST 1000-row default limit"

metrics:
  tasks_completed: 3
  commits: 3
  files_created: 5
  files_modified: 5
  loc_added: ~850
---

# Phase 03 Plan 03: Catalog UI & Account Hierarchy Summary

**One-liner:** Built catalog page with tree/table dual views, inline account editing, Pasivo subcategory dropdown, and extensively debugged the end-to-end classification pipeline including 3-segment account code parsing, synthetic parent creation, and bulk dimension upserts.

## What Was Built

### Task 1: Catalog Components (Commit dc90fc9)

Created catalog Server Actions and UI components for account review:

1. **src/app/catalog/actions.ts** - Server Actions for catalog data
   - `fetchAccountCatalog()`: Paginated RPC fetching (1000 rows per page) to get all accounts
   - `updateAccountMapping()`: Calls `update_account_mapping` RPC with accountType and optional parentCodigo
   - `fetchAccountStats()`: Counts total, flagged (needs_review), and corrected (user_corrected) accounts

2. **src/app/catalog/components/AccountTree.tsx** - Expandable tree view
   - Builds hierarchy from flat account list using parent_codigo relationships
   - Inline editing via shadcn Select dropdown on account type
   - Optimistic updates with error rollback
   - Folder/File icons for parent/leaf nodes

3. **src/app/catalog/components/AccountTable.tsx** - Flat table view
   - Sortable columns: Cuenta, Nombre, Tipo, Subcategoría, Nivel, Confianza, Estado
   - Pagination (50 rows/page) with prev/next controls
   - Subcategoria column: dropdown for Pasivo level 2 accounts (Corto Plazo / Largo Plazo)
   - Inline type editing, optimistic updates, confidence badges

4. **src/app/catalog/components/AccountFilters.tsx** - Filter controls
   - Search by cuenta_codigo or nombre
   - Category filter (Activo, Pasivo, Capital, etc.)
   - "Solo con revisión pendiente" toggle for flagged accounts
   - Stats display (total, flagged, corrected)

### Task 2: Catalog Page and Navigation (Commit d71ee3b)

1. **src/app/catalog/page.tsx** - Server component entry point
   - Fetches accounts and stats via Server Actions
   - Passes data to CatalogClient

2. **src/app/catalog/CatalogClient.tsx** - Client-side state management
   - View mode toggle (tree/table), default table
   - Client-side filtering (search, category, flagged-only)
   - Subcategory change handler for Pasivo reclassification
   - Empty state when no accounts exist

3. **src/app/layout.tsx** - Navigation bar
   - Added "Catálogo", "Subir", "Historial" links

### Task 3: End-to-End Verification & Fixes (Commit 065752b)

Extensive debugging session with user testing the full Phase 3 flow. Issues found and fixed:

**RPC & Database Fixes (applied via Supabase Dashboard SQL Editor):**
- RPC functions didn't exist → applied migration 00006 manually
- FK violation on parent_codigo → temp table + level-ordered insertion
- pg_safeupdate errors → added WHERE clauses to all UPDATE statements
- Schema cache stale → added NOTIFY pgrst, 'reload schema'
- Statement timeout on dimension upserts → rewrote to bulk INSERT...SELECT, removed fact table linking

**Account Classification Rewrite:**
- Old classifier didn't understand 3-segment format → complete rewrite of both TypeScript and SQL
- Level detection: 000-000-XXX=L1, XXX-000-000=L2, XXX-YYY-000=L3, XXX-YYY-ZZZ=L4
- Hardcoded Activo ranges: 102-119 → Circulante (000-000-101), 120+ → Fijo (000-000-102)
- Pasivo defaults to 000-000-200, user classifies via subcategory dropdown
- Auto-create synthetic parents for missing intermediate accounts
- Auto-create missing base-100 level 1 parents (e.g., 000-000-600, 000-000-700)

**Data Format Fixes:**
- customers/families sent as string[] but RPC expected JSONB objects → wrapped with proper keys
- Added deriveFamilyFromProductCode import for product-family linking

**UI Fixes:**
- PostgREST 1000-row limit → paginated RPC fetching with .range()
- Empty catalog due to RLS blocking .from() → switched to SECURITY DEFINER RPC
- Nested button HTML error in tree view → changed to span with role="button"
- Flat tree (no hierarchy) → synthetic parent auto-creation

## Deviations from Plan

Significant deviations due to production debugging:
1. **Account classifier completely rewritten** to handle real 3-segment format (plan assumed simpler classification)
2. **Migration SQL heavily modified** to fix FK ordering, pg_safeupdate, bulk operations, and synthetic parents
3. **Upload actions.ts data format changed** to wrap primitives into JSONB objects for RPC
4. **Subcategory column added** to AccountTable (not in original plan, added per user requirement for Pasivo classification)
5. **Duration far exceeded plan estimate** due to iterative debugging with live Supabase data

## Verification Results

- User confirmed "Listo, ya hace sentido" after testing complete flow
- Upload → Classification → Catalog display → Inline editing all working
- Tree view shows proper hierarchy with expandable nodes
- Table view shows all accounts with sorting, pagination, and subcategory editing
- Account types correctly classified based on 3-segment code format
- Pasivo accounts can be manually classified as Corto/Largo Plazo

## Success Criteria Met

- Catalog page accessible from main navigation as "Catálogo"
- Two views available: expandable tree view and flat table with filters/search
- Inline editing works: click account type to reassign directly
- Flagged accounts show subtle amber indicator, can filter to show only flagged
- User corrections persist permanently with user_corrected flag
- Search by cuenta_codigo or nombre works in table view
- Stats show total/flagged/corrected counts
- Subcategory editing for Pasivo level 2 accounts (Corto/Largo Plazo)
- Complete upload → classify → review → correct flow verified by user

## Self-Check: PASSED

**Commits:**
- dc90fc9: FOUND (Task 1 - catalog Server Actions and components)
- d71ee3b: FOUND (Task 2 - catalog page with view toggle and navigation)
- 065752b: FOUND (Task 3 - classifier rewrite and pipeline bug fixes)

**User verification:** PASSED ("Listo, ya hace sentido")
