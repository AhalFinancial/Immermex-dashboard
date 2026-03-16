---
phase: 03-chart-of-accounts-catalogue
plan: 02
subsystem: Upload Pipeline Integration
tags: [dimension-extraction, fuzzy-matching, account-classification, upload-ui]
completed: 2026-03-16T07:58:50Z
duration_minutes: 9

dependencies:
  requires:
    - 03-01-PLAN (Backend Mapping Libraries)
    - 02-03-PLAN (Upload Server Actions)
  provides:
    - Dimension extraction from Excel uploads
    - Fuzzy match confirmation UI for customer deduplication
    - Mapping warning banner for low-confidence accounts
    - Automatic classification and dimension upserts during upload
  affects:
    - Future plan 03 (catalog UI will consume classified accounts)

tech_stack:
  patterns:
    - Stateless Server Actions with dimension extraction
    - Fuzzy matching during preview with user confirmation flow
    - Multi-step upload flow with intermediate fuzzy review state
    - Blocking logic for zero-match accounts (non-digit first character)
    - Card-based UI for fuzzy match confirmation (no external dependencies)

key_files:
  created:
    - src/lib/excel/dimension-extractor.ts
    - src/app/upload/components/FuzzyMatchConfirm.tsx
    - src/app/upload/components/MappingWarningBanner.tsx
  modified:
    - src/app/upload/actions.ts
    - src/app/upload/components/UploadSummary.tsx
    - src/app/upload/page.tsx

decisions:
  - "Upload blocks only on accounts with non-digit first character (zero pattern match per user decision)"
  - "Accounts starting with 8/9/0 proceed with LOW confidence warning, NOT blocked"
  - "Fuzzy match confirmation shown during preview before final load (user must resolve duplicates)"
  - "FuzzyMatchConfirm uses card-based layout with toggle buttons instead of Select/Table components"
  - "Dimension extraction is additive - old uploads without dimension data don't break (backward compatible)"
  - "User-confirmed merges filter out duplicate customers before upsert"

metrics:
  tasks_completed: 2
  commits: 2
  files_created: 3
  files_modified: 3
  loc_added: ~680
---

# Phase 03 Plan 02: Upload Pipeline Integration Summary

**One-liner:** Extended upload pipeline to automatically classify accounts and extract dimension entities (customers, products, families) during Excel upload, with fuzzy match confirmation UI for customer deduplication and warning banner for low-confidence account mappings.

## What Was Built

### Task 1: Dimension Extractor and Server Actions (Commit 7556eaf)

Created dimension extraction system and extended Server Actions for automatic classification:

1. **src/lib/excel/dimension-extractor.ts** - Extract dimension entities from Excel data
   - `extractDimensions()` function processes all 4 sheets (Balanza, Ventas, Inv Planta, Inv Fiscal)
   - **Accounts:** Extracts unique (cuenta_codigo, nombre) pairs from Balanza, runs classifyAccounts()
   - **Customers:** Extracts unique cliente values from Ventas, normalizes and deduplicates
   - **Products:** Merges products from Ventas and Inv Planta (Ventas data takes priority for nombre/micrage/medida)
   - **Families:** Derives families from product codes using Excel formula logic
   - **Blocked accounts:** ONLY accounts with non-digit first character (zero pattern match per user decision)
   - Accounts starting with 8/9/0 are NOT blocked - they have isBlocked=false with LOW confidence

2. **Extended src/app/upload/actions.ts - validateAndPreview()**
   - After Excel validation, calls extractDimensions() with parsed data
   - **Blocking check:** If blockedAccounts.length > 0, return error with blocked account codes
   - Counts flaggedAccounts (needsReview=true AND isBlocked=false) for warning banner
   - Builds dimensionSummary with totalAccounts, flaggedCount, blockedCount, newCustomers, newProducts, newFamilies
   - Fetches existing customers from dim_customer for fuzzy matching
   - Runs findDuplicateCustomers() for each new customer (85-95% similarity requires confirmation)
   - Includes dimensionSummary and fuzzyMatches in PreviewResult

3. **Extended src/app/upload/actions.ts - confirmAndLoad()**
   - After load_batch_data RPC succeeds, calls classify_and_upsert_accounts RPC
   - Calls upsert_dimension_entities RPC with customers, products, families
   - Accepts optional confirmedCustomerMerges parameter for user-confirmed fuzzy matches
   - Filters out merged customers (user chose to use existing customer_id) before upsert
   - Builds mappingSummary with accountsClassified, flaggedCount, customersUpserted, productsUpserted, familiesUpserted
   - Returns mappingSummary in LoadResult

**Backward compatibility:** Dimension extraction is additive - uploads without dimension data still work.

### Task 2: Upload UI Components (Commit ac4f5a0)

Created UI components for fuzzy match confirmation and mapping warnings:

1. **src/app/upload/components/FuzzyMatchConfirm.tsx** - Customer deduplication dialog
   - Shows table of potential duplicates with similarity scores
   - Each row: newName, existingName, similarity %, action buttons (Fusionar/Crear Nuevo)
   - "Auto-fusionar todos >90%" button for bulk merge of high-confidence matches
   - User toggles between "Fusionar" (merge) and "Crear Nuevo" (create new) for each customer
   - Returns array of confirmed merges to parent on confirm
   - Uses card-based layout with toggle buttons (no Select/Table shadcn components needed)
   - Color-coded similarity: green (95%+), amber (90-95%), gray (<90%)

2. **src/app/upload/components/MappingWarningBanner.tsx** - Low-confidence account alert
   - Renders yellow Alert with AlertTriangle icon
   - Shows flaggedCount and totalAccounts
   - Link to /catalog for reviewing flagged accounts
   - Only renders if flaggedCount > 0

3. **Modified src/app/upload/components/UploadSummary.tsx**
   - Added mappingSummary prop (optional for backward compatibility)
   - Displays mapping summary section below row counts:
     - Cuentas clasificadas (with flagged count if > 0)
     - Clientes, Productos, Familias upserted counts
   - Includes MappingWarningBanner when flaggedCount > 0

4. **Modified src/app/upload/page.tsx** - Multi-step upload flow
   - Extended state machine: `idle -> validating -> preview -> fuzzy-review -> confirming -> success/error`
   - Added confirmedMerges state for user-confirmed customer merges
   - **handleConfirm():** Checks if fuzzyMatches exist -> transitions to 'fuzzy-review' or calls handleFinalLoad()
   - **handleFuzzyConfirm():** Receives merge decisions from FuzzyMatchConfirm, calls handleFinalLoad()
   - **handleFinalLoad():** Calls confirmAndLoad with confirmedCustomerMerges parameter
   - Passes mappingSummary to UploadSummary in success state
   - FuzzyMatchConfirm shown when state === 'fuzzy-review'

## Deviations from Plan

None - plan executed exactly as written.

## Verification Results

- `npx tsc --noEmit` passes with zero errors
- `npm run build` succeeds (expected dynamic route warning for upload history page)
- All dimension extraction and UI components compile cleanly
- Backward compatibility maintained: old uploads without dimension data still work

## Integration Points

**Upload Flow:**
1. User selects Excel file
2. validateAndPreview extracts dimensions and performs fuzzy matching
3. If blocked accounts exist (non-digit first character), upload blocked with error
4. If fuzzy matches exist (85-95% similarity), user confirms merge/create decisions
5. confirmAndLoad calls classify_and_upsert_accounts and upsert_dimension_entities RPCs
6. Success summary shows mapping results with warning banner if flaggedCount > 0

**For Plan 03 (Catalog UI):**
- Use get_account_catalog() RPC to fetch classified accounts
- Filter by needs_review=true to show flagged accounts
- Display confidence levels and user_corrected status
- Use update_account_mapping() for user corrections

## Success Criteria Met

- Upload pipeline extracts and classifies accounts from Balanza with pattern-based inference (NOT from CSV - Balanza extraction only per user decision)
- Upload pipeline extracts customers, products, families from Ventas/Inventory sheets
- Upload blocks only on accounts with non-digit first character (zero pattern match per user decision)
- Accounts with digits 8/9/0 proceed with LOW confidence warning, not block
- Warning banner shows flagged account count with link to /catalog review page
- Fuzzy match confirmation UI allows user to merge or create new for potential duplicates (85-95% similarity)
- All dimension tables populated during upload (not a separate step, per user decision)
- Upload flow: validate -> preview -> fuzzy review (if needed) -> confirm -> load -> success with warning banner

## Self-Check: PASSED

**Files created:**
- src/lib/excel/dimension-extractor.ts: FOUND
- src/app/upload/components/FuzzyMatchConfirm.tsx: FOUND
- src/app/upload/components/MappingWarningBanner.tsx: FOUND

**Files modified:**
- src/app/upload/actions.ts: FOUND
- src/app/upload/components/UploadSummary.tsx: FOUND
- src/app/upload/page.tsx: FOUND

**Commits:**
- 7556eaf: FOUND (Task 1 - dimension extractor and Server Actions)
- ac4f5a0: FOUND (Task 2 - upload UI components)

**TypeScript compilation:** PASSED
**Build:** PASSED
