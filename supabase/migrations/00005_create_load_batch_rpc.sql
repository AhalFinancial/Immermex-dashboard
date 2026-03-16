-- Migration 00005: Create RPC functions for batch loading and history
-- Purpose: Transactional batch loading, deletion, and upload history retrieval
-- Dependencies: 00001_create_control_tables.sql, 00003_create_fact_tables.sql, 00004_alter_upload_batches_versioning.sql

-- =============================================================================
-- Function: load_batch_data
-- Purpose: Atomically load data from all 4 Excel sheets into fact tables
-- =============================================================================

CREATE OR REPLACE FUNCTION load_batch_data(
  p_batch_key TEXT,
  p_period_year INTEGER,
  p_period_month INTEGER,
  p_file_name TEXT,
  p_balanza_rows JSONB,
  p_ventas_rows JSONB,
  p_inv_planta_rows JSONB,
  p_inv_fiscal_rows JSONB
) RETURNS JSONB AS $$
DECLARE
  v_period_id BIGINT;
  v_batch_id BIGINT;
  v_version INTEGER := 1;
  v_old_batch_id BIGINT;
  v_balanza_count INTEGER;
  v_ventas_count INTEGER;
  v_inv_planta_count INTEGER;
  v_inv_fiscal_count INTEGER;
  v_row_counts JSONB;
BEGIN
  -- 1. Look up period_id
  SELECT period_id INTO v_period_id
  FROM dim_period
  WHERE "year" = p_period_year AND "month" = p_period_month;

  IF v_period_id IS NULL THEN
    RAISE EXCEPTION 'Period not found for year % month %', p_period_year, p_period_month;
  END IF;

  -- 2. Check for existing COMPLETED batch with same batch_key (row lock to prevent race conditions)
  SELECT id INTO v_old_batch_id
  FROM upload_batches
  WHERE batch_key = p_batch_key AND status = 'completed'
  ORDER BY version DESC
  LIMIT 1
  FOR UPDATE;

  -- 3. If exists, hard delete old batch (CASCADE deletes fact rows) and increment version
  IF v_old_batch_id IS NOT NULL THEN
    SELECT version + 1 INTO v_version
    FROM upload_batches
    WHERE id = v_old_batch_id;

    DELETE FROM upload_batches WHERE id = v_old_batch_id;
  END IF;

  -- 4. Insert new row into upload_batches with status='processing'
  INSERT INTO upload_batches (batch_key, version, status, metadata)
  VALUES (p_batch_key, v_version, 'processing', jsonb_build_object('file_name', p_file_name))
  RETURNING id INTO v_batch_id;

  -- 5. Insert into gl_trial_balance
  INSERT INTO gl_trial_balance (
    batch_id, period_id, cuenta_codigo, nombre,
    saldo_inicial, cargos, abonos, saldo_final
  )
  SELECT
    v_batch_id,
    v_period_id,
    elem->>'cuenta_codigo',
    elem->>'nombre',
    COALESCE((elem->>'saldo_inicial')::NUMERIC, 0),
    COALESCE((elem->>'cargos')::NUMERIC, 0),
    COALESCE((elem->>'abonos')::NUMERIC, 0),
    COALESCE((elem->>'saldo_final')::NUMERIC, 0)
  FROM jsonb_array_elements(p_balanza_rows) AS elem;

  GET DIAGNOSTICS v_balanza_count = ROW_COUNT;

  -- 6. Insert into sales_transactions
  INSERT INTO sales_transactions (
    batch_id, period_id, cliente, ano, mes, ano_mes,
    codigo, nombre_producto, micrage, medida,
    kgs, unidad, mxn, neto_descuento, impuesto, total, familia
  )
  SELECT
    v_batch_id,
    v_period_id,
    elem->>'cliente',
    COALESCE((elem->>'ano')::INTEGER, p_period_year),
    COALESCE((elem->>'mes')::INTEGER, p_period_month),
    (elem->>'ano_mes')::INTEGER,
    elem->>'codigo',
    elem->>'nombre_producto',
    elem->>'micrage',
    elem->>'medida',
    (elem->>'kgs')::NUMERIC,
    COALESCE(elem->>'unidad', 'KGS'),
    (elem->>'mxn')::NUMERIC,
    (elem->>'neto_descuento')::NUMERIC,
    (elem->>'impuesto')::NUMERIC,
    (elem->>'total')::NUMERIC,
    elem->>'familia'
  FROM jsonb_array_elements(p_ventas_rows) AS elem;

  GET DIAGNOSTICS v_ventas_count = ROW_COUNT;

  -- 7. Insert into inventory_plant
  INSERT INTO inventory_plant (
    batch_id, period_id, codigo, producto,
    existencia, unidad, familia, ancho
  )
  SELECT
    v_batch_id,
    v_period_id,
    elem->>'codigo',
    elem->>'producto',
    (elem->>'existencia')::NUMERIC,
    COALESCE(elem->>'unidad', 'KGS'),
    elem->>'familia',
    elem->>'ancho'
  FROM jsonb_array_elements(p_inv_planta_rows) AS elem;

  GET DIAGNOSTICS v_inv_planta_count = ROW_COUNT;

  -- 8. Insert into inventory_fiscal
  INSERT INTO inventory_fiscal (
    batch_id, period_id, imi, material,
    existencia, unidad, familia, ancho, proveedor
  )
  SELECT
    v_batch_id,
    v_period_id,
    elem->>'imi',
    elem->>'material',
    (elem->>'existencia')::NUMERIC,
    COALESCE(elem->>'unidad', 'KGS'),
    elem->>'familia',
    elem->>'ancho',
    elem->>'proveedor'
  FROM jsonb_array_elements(p_inv_fiscal_rows) AS elem;

  GET DIAGNOSTICS v_inv_fiscal_count = ROW_COUNT;

  -- 9. Insert into uploaded_files (one row per sheet)
  INSERT INTO uploaded_files (batch_id, file_name, sheet_name, row_count, status)
  VALUES
    (v_batch_id, p_file_name, 'Balanza', v_balanza_count, 'completed'),
    (v_batch_id, p_file_name, 'Ventas', v_ventas_count, 'completed'),
    (v_batch_id, p_file_name, 'Inv Planta', v_inv_planta_count, 'completed'),
    (v_batch_id, p_file_name, 'Inv Fiscal', v_inv_fiscal_count, 'completed');

  -- 10. Build row_counts JSONB
  v_row_counts := jsonb_build_object(
    'Balanza', v_balanza_count,
    'Ventas', v_ventas_count,
    'Inv Planta', v_inv_planta_count,
    'Inv Fiscal', v_inv_fiscal_count
  );

  -- 11. Update upload_batches to 'completed' status
  UPDATE upload_batches
  SET
    status = 'completed',
    completed_at = NOW(),
    row_counts = v_row_counts
  WHERE id = v_batch_id;

  -- 12. Return summary JSONB
  RETURN jsonb_build_object(
    'batch_id', v_batch_id,
    'batch_key', p_batch_key,
    'version', v_version,
    'period_id', v_period_id,
    'row_counts', v_row_counts
  );

EXCEPTION
  WHEN OTHERS THEN
    -- On any error, raise exception to trigger automatic rollback
    RAISE EXCEPTION 'Error loading batch data: %', SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION load_batch_data IS 'Atomically loads data from all 4 Excel sheets into fact tables with version tracking';

-- =============================================================================
-- Function: delete_batch_data
-- Purpose: Delete a batch and all associated fact table rows
-- =============================================================================

CREATE OR REPLACE FUNCTION delete_batch_data(
  p_batch_id BIGINT
) RETURNS JSONB AS $$
DECLARE
  v_batch_key TEXT;
  v_version INTEGER;
BEGIN
  -- 1. Get batch info
  SELECT batch_key, version INTO v_batch_key, v_version
  FROM upload_batches
  WHERE id = p_batch_id;

  IF v_batch_key IS NULL THEN
    RAISE EXCEPTION 'Batch not found: %', p_batch_id;
  END IF;

  -- 2. Delete from upload_batches (CASCADE handles fact tables)
  DELETE FROM upload_batches WHERE id = p_batch_id;

  -- 3. Return confirmation
  RETURN jsonb_build_object(
    'deleted', true,
    'batch_id', p_batch_id,
    'batch_key', v_batch_key,
    'version', v_version
  );

EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Error deleting batch: %', SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION delete_batch_data IS 'Deletes a batch and all associated fact table rows via CASCADE';

-- =============================================================================
-- Function: get_upload_history
-- Purpose: Retrieve upload history for display in UI
-- =============================================================================

CREATE OR REPLACE FUNCTION get_upload_history()
RETURNS TABLE (
  batch_id BIGINT,
  batch_key TEXT,
  version INTEGER,
  status TEXT,
  uploaded_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  error_message TEXT,
  row_counts JSONB,
  file_name TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    ub.id AS batch_id,
    ub.batch_key,
    ub.version,
    ub.status,
    ub.uploaded_at,
    ub.completed_at,
    ub.error_message,
    ub.row_counts,
    ub.metadata->>'file_name' AS file_name
  FROM upload_batches ub
  ORDER BY ub.batch_key DESC, ub.version DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION get_upload_history IS 'Returns upload history sorted by batch_key DESC, version DESC for UI display';
