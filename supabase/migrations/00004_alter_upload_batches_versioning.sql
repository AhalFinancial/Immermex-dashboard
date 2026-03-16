-- Migration 00004: Alter upload_batches for version tracking and history
-- Purpose: Allow multiple rows per batch_key to track version history and failed uploads
-- Dependencies: 00001_create_control_tables.sql

-- Drop the UNIQUE constraint on batch_key to allow multiple versions per period
ALTER TABLE upload_batches DROP CONSTRAINT upload_batches_batch_key_key;

-- Add a composite unique constraint on (batch_key, version) to prevent duplicate versions
ALTER TABLE upload_batches ADD CONSTRAINT upload_batches_batch_key_version_key UNIQUE (batch_key, version);

-- Add row_counts JSONB column to store per-sheet row counts for history display
ALTER TABLE upload_batches ADD COLUMN row_counts JSONB;

-- Add an index on batch_key for fast lookups of version history
CREATE INDEX idx_upload_batches_batch_key ON upload_batches(batch_key);

COMMENT ON COLUMN upload_batches.row_counts IS 'Per-sheet row counts: {"Balanza": 150, "Ventas": 2000, "Inv Planta": 50, "Inv Fiscal": 30}';
COMMENT ON CONSTRAINT upload_batches_batch_key_version_key ON upload_batches IS 'Allows multiple rows per batch_key to track version history and failed uploads';
