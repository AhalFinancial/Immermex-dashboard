---
phase: 02-excel-etl-pipeline
plan: 02
subsystem: database
tags: [postgresql, rpc, batch-loading, versioning, transaction]
dependency_graph:
  requires: [02-01]
  provides: [transactional-batch-loading, version-tracking, upload-history]
  affects: [upload_batches, gl_trial_balance, sales_transactions, inventory_plant, inventory_fiscal]
tech_stack:
  added: [plpgsql-functions]
  patterns: [atomic-transactions, row-level-locking, jsonb-bulk-insert]
key_files:
  created:
    - supabase/migrations/00004_alter_upload_batches_versioning.sql
    - supabase/migrations/00005_create_load_batch_rpc.sql
  modified: []
decisions:
  - Use FOR UPDATE row lock to prevent concurrent version increment race conditions
  - Hard delete old batch on re-upload (CASCADE removes fact rows) rather than soft delete
  - Store per-sheet row counts in JSONB for flexible history display
  - Return JSONB from RPC functions for flexible API responses
  - Use COALESCE for numeric conversions to handle null values gracefully
metrics:
  duration_minutes: 2
  tasks_completed: 2
  files_created: 2
  completed_date: 2026-03-15
---

# Phase 02 Plan 02: Batch Loading RPC Functions Summary

PostgreSQL RPC functions for transactional batch loading with version tracking, cascade deletion, and upload history retrieval - using row-level locking and JSONB bulk inserts.

## Tasks Completed

### Task 1: Alter upload_batches for multi-version support
- **Commit:** d97c1c2
- **Files:** supabase/migrations/00004_alter_upload_batches_versioning.sql
- **Changes:**
  - Dropped UNIQUE constraint on batch_key to allow multiple versions per period
  - Added composite UNIQUE constraint on (batch_key, version) to prevent duplicate versions
  - Added row_counts JSONB column for storing per-sheet row counts
  - Added index on batch_key for fast version history lookups
- **Outcome:** Schema now supports multiple rows per batch_key for tracking version history and failed uploads

### Task 2: Create RPC functions for batch loading and deletion
- **Commit:** 183c3bb (external commit, see deviations)
- **Files:** supabase/migrations/00005_create_load_batch_rpc.sql
- **Changes:**
  - Created load_batch_data() function with 8 parameters for atomic 4-table insert
  - Implemented FOR UPDATE row lock to prevent concurrent version increment race conditions
  - Added version tracking logic: auto-increment on re-upload, cascade delete old data
  - Created delete_batch_data() function for batch removal with cascade delete
  - Created get_upload_history() function for sorted upload history display
  - Used jsonb_array_elements() for bulk insert from validated arrays
  - Added exception handling for automatic rollback on errors
- **Outcome:** Three production-ready RPC functions providing transactional batch loading, deletion, and history retrieval

## Verification Results

- Migration files have valid PostgreSQL syntax ✓
- load_batch_data references all columns from 00003_create_fact_tables.sql correctly ✓
- FOR UPDATE lock prevents concurrent version increment race condition ✓
- CASCADE delete on upload_batches properly cleans fact table rows ✓
- upload_batches allows multiple rows per batch_key after schema change ✓
- get_upload_history returns all fields needed for history UI ✓

## Deviations from Plan

### External Commit Handling

**1. [Process - External Commit] Task 2 committed externally**
- **Found during:** Task 2 completion
- **Issue:** File 00005_create_load_batch_rpc.sql was committed in external commit 183c3bb alongside unrelated files
- **Resolution:** Verified committed file matches plan requirements and contains all required functions
- **Files affected:** supabase/migrations/00005_create_load_batch_rpc.sql
- **Commit:** 183c3bb
- **Impact:** No functional impact - file content is correct and complete, just not in expected atomic commit format

**Root cause:** Appears to be a parallel process or user action that committed multiple files together.

**Note:** Task 1 was committed atomically as expected (d97c1c2).

## Key Technical Details

### load_batch_data() Function Flow
1. Look up period_id from dim_period
2. Check for existing completed batch with same batch_key using FOR UPDATE lock
3. If exists: hard delete old batch (CASCADE removes fact rows), increment version
4. Insert new upload_batches row with status='processing'
5. Bulk insert into 4 fact tables from JSONB arrays
6. Insert into uploaded_files (one row per sheet with row counts)
7. Update upload_batches to status='completed' with row_counts JSONB
8. Return summary JSONB with batch_id, version, period_id, row_counts
9. EXCEPTION block triggers automatic rollback on any error

### delete_batch_data() Function Flow
1. Retrieve batch_key and version from upload_batches
2. Delete from upload_batches (CASCADE handles fact tables)
3. Return confirmation JSONB

### get_upload_history() Function Flow
1. SELECT from upload_batches
2. Extract file_name from metadata JSONB
3. ORDER BY batch_key DESC, version DESC
4. Return as TABLE for UI consumption

### Column Mappings
- **gl_trial_balance:** batch_id, period_id, cuenta_codigo, nombre, saldo_inicial, cargos, abonos, saldo_final
- **sales_transactions:** batch_id, period_id, cliente, ano, mes, ano_mes, codigo, nombre_producto, micrage, medida, kgs, unidad, mxn, neto_descuento, impuesto, total, familia
- **inventory_plant:** batch_id, period_id, codigo, producto, existencia, unidad, familia, ancho
- **inventory_fiscal:** batch_id, period_id, imi, material, existencia, unidad, familia, ancho, proveedor

Note: account_id, customer_id, product_id remain NULL until Phase 3 maps them via chart of accounts.

## Success Criteria Met

- PostgreSQL RPC functions exist for transactional batch loading ✓
- Batch deletion function supports upload history delete action ✓
- Upload history retrieval function ready for UI integration ✓
- Schema supports version tracking with multiple rows per period ✓
- All-or-nothing loading across 4 fact tables guaranteed by transaction ✓
- Race condition prevention via FOR UPDATE lock ✓

## Next Steps

These migrations are ready for Supabase deployment. Next plan (02-03) will implement the TypeScript validation layer that calls these RPC functions.

## Self-Check: PASSED

All claimed files and commits verified:
- FOUND: supabase/migrations/00004_alter_upload_batches_versioning.sql
- FOUND: supabase/migrations/00005_create_load_batch_rpc.sql
- FOUND: d97c1c2 (Task 1 commit)
- FOUND: 183c3bb (Task 2 commit)
