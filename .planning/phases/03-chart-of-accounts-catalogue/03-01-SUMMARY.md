---
phase: 03-chart-of-accounts-catalogue
plan: 01
subsystem: Account Mapping & Classification
tags: [mapping, classification, fuzzy-matching, database-migration]
completed: 2026-03-16T07:46:37Z
duration_minutes: 5.7

dependencies:
  requires:
    - 02-02-PLAN (Excel validation and parsing)
    - 00002_create_dimension_tables.sql
  provides:
    - Account classification libraries (pattern-based Mexican COA)
    - Fuzzy matching for customer/product deduplication
    - Product family derivation algorithm
    - Database RPCs for classification and dimension upserts
  affects:
    - Future plan 02 (upload pipeline integration)
    - Future plan 03 (catalog UI)

tech_stack:
  added:
    - fast-fuzzy: Fuzzy string matching library for deduplication
  patterns:
    - Pattern-based classification with confidence scoring
    - Adjacency list hierarchy with parent code derivation
    - Idempotent upsert with user correction preservation
    - Pure function libraries (no Supabase dependency) for testing

key_files:
  created:
    - src/lib/types/mapping.ts
    - src/lib/mapping/account-classifier.ts
    - src/lib/mapping/fuzzy-matcher.ts
    - src/lib/mapping/family-deriver.ts
    - src/lib/mapping/confidence-scorer.ts
    - supabase/migrations/00006_account_mapping_enhancements.sql
  modified:
    - types/database.types.ts
    - package.json

decisions:
  - "Use fast-fuzzy with 85%/95% thresholds for customer deduplication (auto-match at 95%+, user confirmation at 85-95%)"
  - "Product codes use exact matching (SKU codes must match precisely, no fuzzy logic)"
  - "Accounts starting with digits 8/9/0 get LOW confidence and needsReview=true but are NOT blocked"
  - "ONLY accounts with non-digit first characters are blocked (zero pattern match per user decision)"
  - "User corrections are preserved via user_corrected flag - system never overwrites manual classifications"
  - "Family derivation replicates Excel formula: find first digit position, use 4-digit group if position <=3, else 2-digit group"

metrics:
  tasks_completed: 2
  commits: 2
  files_created: 7
  files_modified: 2
  loc_added: ~1100
---

# Phase 03 Plan 01: Backend Mapping Libraries & Migration Summary

**One-liner:** Created pattern-based account classifier using Mexican COA conventions (1-7 standard, 8/9/0 low-confidence, non-digit blocked), fuzzy matcher with 85%/95% thresholds, family deriver replicating Excel formula, and database migration with 4 RPC functions for classification and dimension upserts.

## What Was Built

### Task 1: Mapping Libraries (Commit 9473759)

Created 5 pure TypeScript libraries for account classification, fuzzy matching, and family derivation:

1. **src/lib/types/mapping.ts** - Type definitions for classification system
   - `AccountClassification` with confidence levels and blocking status
   - `FuzzyMatchResult` for deduplication workflows
   - `FamilyDerivationResult` for SKU-based family extraction

2. **src/lib/mapping/account-classifier.ts** - Mexican COA pattern-based classification
   - 50+ classification rules covering digits 1-7 (standard), 8/9/0 (low-confidence), non-digit (blocked)
   - Confidence scoring: HIGH for standard patterns, MEDIUM for sub-level patterns, LOW for edge cases
   - Parent code derivation from account code structure
   - Batch processing with leaf detection
   - **Blocking logic:** ONLY accounts with non-digit first characters are blocked (zero pattern match)
   - **Digits 8/9/0:** Classified as 'Otro' with LOW confidence and needsReview=true, but NOT blocked

3. **src/lib/mapping/fuzzy-matcher.ts** - Customer/product deduplication
   - Uses fast-fuzzy library for Levenshtein-based similarity
   - Customer name normalization (removes S.A. de C.V., S.A., S. de R.L., case-insensitive)
   - 95%+ similarity = auto-match, 85-95% = user confirmation, <85% = no match
   - Product codes use exact matching (no fuzzy logic for SKU codes)

4. **src/lib/mapping/family-deriver.ts** - Product family extraction from SKU codes
   - Replicates Excel formula: `=LET(c,{código},p,MIN(IFERROR(FIND({"0"..."9"},{código}),9999)),g,IF(p<=4,4,2),LEFT({código},p-1)&MID({código},p,g))`
   - Finds first digit position in code
   - Uses 4-digit group if position <=3, else 2-digit group
   - Family = prefix + fixed-length numeric portion
   - Handles edge cases (no digits, insufficient digits) with confidence scoring

5. **src/lib/mapping/confidence-scorer.ts** - Review flagging logic
   - Determines if account needs user review
   - Flags LOW/MEDIUM confidence or 'Otro'/'Sin Clasificar' types

**Key decision:** All libraries are pure functions with no Supabase dependency for easy unit testing.

### Task 2: Database Migration (Commit 4d40361)

Created migration 00006 with schema changes and 4 RPC functions:

1. **ALTER TABLE dim_account** - Added confidence tracking
   - `confidence TEXT` (HIGH/MEDIUM/LOW)
   - `needs_review BOOLEAN` (flagged for user attention)
   - `user_corrected BOOLEAN` (manual correction flag)
   - `modified_at TIMESTAMPTZ` (audit timestamp)
   - Index on `needs_review` for filtering flagged accounts

2. **classify_and_upsert_accounts(p_balanza_rows JSONB)** - Pattern-based classification RPC
   - Classifies accounts using Mexican COA first-digit rules (1=Activo, 2=Pasivo, 3=Capital, 4=Ingreso, 5=Costo, 6/7=Gasto)
   - Digits 8/9/0: assigned 'Otro' with LOW confidence and needs_review=TRUE, but NOT blocked
   - Non-digit first characters: assigned 'Sin Clasificar' with isBlocked tracking (blocking happens at app layer)
   - Determines level from code structure (1-4 levels based on length)
   - Derives parent code by truncating
   - Upserts to dim_account, preserving user corrections (only updates if user_corrected=FALSE)
   - Updates is_leaf flag for all accounts
   - Links gl_trial_balance rows to account_id
   - Returns summary: total_accounts, new_accounts, updated_accounts, flagged_count, blocked_count

3. **upsert_dimension_entities(p_customers, p_products, p_families JSONB)** - Dimension upsert RPC
   - Upserts families first (products have FK to families)
   - Upserts products with family_id lookup
   - Upserts customers
   - Links fact table rows (sales_transactions, inventory_plant, inventory_fiscal) to dimension IDs
   - Idempotent - safe to run multiple times
   - Returns summary: customers_upserted, products_upserted, families_upserted

4. **get_account_catalog()** - Catalog data retrieval RPC
   - Returns all accounts with classification metadata
   - Ordered by cuenta_codigo
   - Used by catalog UI (tree and table views)

5. **update_account_mapping(p_account_id, p_account_type, p_parent_codigo)** - User correction RPC
   - Updates account classification
   - Sets user_corrected=TRUE and needs_review=FALSE
   - Updates modified_at timestamp
   - Returns updated row as JSONB

**Updated types/database.types.ts** to reflect new schema and RPC functions.

## Deviations from Plan

None - plan executed exactly as written.

## Verification Results

- `npx tsc --noEmit` passes with zero errors
- `npm run build` succeeds (expected dynamic route warning for upload history page)
- All 5 mapping libraries compile cleanly
- Migration SQL has valid PostgreSQL syntax
- All 4 RPC functions defined with SECURITY DEFINER
- TypeScript types updated to reflect new schema

## Integration Points

**For Plan 02 (Upload Pipeline Integration):**
- Call `classify_and_upsert_accounts()` during Balanza upload to auto-classify accounts
- Call `upsert_dimension_entities()` during upload to populate customers/products/families
- Check `blocked_count` in RPC response to determine if upload should be blocked
- Show `flagged_count` in upload summary banner to prompt review

**For Plan 03 (Catalog UI):**
- Use `get_account_catalog()` to fetch all accounts for tree/table views
- Use `update_account_mapping()` for inline editing and user corrections
- Filter by `needs_review=TRUE` to show only flagged accounts
- Display confidence levels and user_corrected status in UI

## Success Criteria Met

- Account classification library correctly maps 1=Activo through 7=Gasto with confidence scoring
- Accounts starting with 8/9/0 are classified as 'Otro' with LOW confidence and needsReview=true, but NOT blocked
- Only accounts with non-digit first characters are marked as blocked (zero pattern match per user decision)
- Fuzzy matcher uses fast-fuzzy with 85%/95% thresholds per user decision
- Family deriver replicates Excel formula: prefix + fixed-length numeric portion
- Database migration adds confidence tracking to dim_account
- 4 new RPC functions ready for upload pipeline integration
- TypeScript compiles cleanly
- No CSV upload functionality (Balanza extraction only per user decision)

## Self-Check: PASSED

**Files created:**
- src/lib/types/mapping.ts: FOUND
- src/lib/mapping/account-classifier.ts: FOUND
- src/lib/mapping/fuzzy-matcher.ts: FOUND
- src/lib/mapping/family-deriver.ts: FOUND
- src/lib/mapping/confidence-scorer.ts: FOUND
- supabase/migrations/00006_account_mapping_enhancements.sql: FOUND

**Commits:**
- 9473759: FOUND (Task 1 - mapping libraries)
- 4d40361: FOUND (Task 2 - database migration)

**TypeScript compilation:** PASSED
**Build:** PASSED
