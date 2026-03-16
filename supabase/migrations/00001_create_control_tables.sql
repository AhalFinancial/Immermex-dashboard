-- Migration: Create control tables for upload tracking
-- Purpose: Tracks monthly Excel upload batches for idempotent loading

-- upload_batches: Tracks monthly Excel upload batches
-- Ensures idempotent loading by tracking batch_key (format: 'YYYY-MM')
CREATE TABLE upload_batches (
  id BIGSERIAL PRIMARY KEY,
  batch_key TEXT NOT NULL UNIQUE,        -- Format: 'YYYY-MM' (e.g., '2024-01')
  version INTEGER NOT NULL DEFAULT 1,     -- Increments on re-upload of same period
  uploaded_at TIMESTAMPTZ DEFAULT NOW(),
  uploaded_by TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  error_message TEXT,
  metadata JSONB,
  completed_at TIMESTAMPTZ
);

-- Index on status for filtering by upload state
CREATE INDEX idx_upload_batches_status ON upload_batches(status);

COMMENT ON TABLE upload_batches IS 'Tracks monthly Excel upload batches for idempotent loading';
COMMENT ON COLUMN upload_batches.batch_key IS 'Unique key format: YYYY-MM (e.g., 2024-01) for monthly uploads';
COMMENT ON COLUMN upload_batches.version IS 'Increments when same period is re-uploaded';

-- uploaded_files: File-level tracking per batch
-- Tracks individual sheet processing within each batch
CREATE TABLE uploaded_files (
  id BIGSERIAL PRIMARY KEY,
  batch_id BIGINT NOT NULL REFERENCES upload_batches(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  sheet_name TEXT NOT NULL
    CHECK (sheet_name IN ('Balanza', 'Ventas', 'Inv Planta', 'Inv Fiscal')),
  row_count INTEGER,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  error_message TEXT,
  uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_uploaded_files_batch_id ON uploaded_files(batch_id);

COMMENT ON TABLE uploaded_files IS 'Tracks individual sheet processing within each upload batch';
COMMENT ON COLUMN uploaded_files.sheet_name IS 'Excel sheet name: Balanza, Ventas, Inv Planta, or Inv Fiscal';

-- upload_validation_errors: Validation errors encountered during processing
-- Stores detailed error information for debugging and user feedback
CREATE TABLE upload_validation_errors (
  id BIGSERIAL PRIMARY KEY,
  batch_id BIGINT NOT NULL REFERENCES upload_batches(id) ON DELETE CASCADE,
  file_id BIGINT REFERENCES uploaded_files(id) ON DELETE CASCADE,
  sheet_name TEXT,
  row_number INTEGER,
  column_name TEXT,
  error_type TEXT NOT NULL,   -- 'missing_value', 'invalid_format', 'constraint_violation', 'skip_borrar'
  error_message TEXT NOT NULL,
  raw_value TEXT,             -- Store the problematic value for debugging
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_upload_validation_errors_batch_id ON upload_validation_errors(batch_id);
CREATE INDEX idx_upload_validation_errors_file_id ON upload_validation_errors(file_id);

COMMENT ON TABLE upload_validation_errors IS 'Stores validation errors encountered during file processing for debugging and user feedback';
COMMENT ON COLUMN upload_validation_errors.error_type IS 'Error category: missing_value, invalid_format, constraint_violation, skip_borrar';
COMMENT ON COLUMN upload_validation_errors.raw_value IS 'The problematic value that caused the error';
