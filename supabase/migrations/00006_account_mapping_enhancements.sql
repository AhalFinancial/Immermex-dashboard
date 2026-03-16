-- Migration: Account mapping enhancements and classification RPCs
-- Purpose: Add confidence tracking to dim_account and create RPC functions for pattern-based classification

-- ============================================================================
-- ALTER dim_account: Add confidence tracking columns
-- ============================================================================

ALTER TABLE dim_account
  ADD COLUMN confidence TEXT DEFAULT 'HIGH',
  ADD COLUMN needs_review BOOLEAN DEFAULT FALSE,
  ADD COLUMN user_corrected BOOLEAN DEFAULT FALSE,
  ADD COLUMN modified_at TIMESTAMPTZ DEFAULT NOW();

-- Index for filtering flagged accounts
CREATE INDEX idx_dim_account_needs_review ON dim_account(needs_review) WHERE needs_review = TRUE;

COMMENT ON COLUMN dim_account.confidence IS 'Classification confidence level: HIGH, MEDIUM, or LOW';
COMMENT ON COLUMN dim_account.needs_review IS 'True if account classification needs user review';
COMMENT ON COLUMN dim_account.user_corrected IS 'True if user manually corrected the classification';
COMMENT ON COLUMN dim_account.modified_at IS 'Last modification timestamp';

-- ============================================================================
-- RPC: classify_and_upsert_accounts
-- ============================================================================
-- Takes Balanza rows and classifies accounts using Mexican COA pattern matching
-- Upserts to dim_account with confidence scoring and review flags
-- Updates account_id on gl_trial_balance rows after upsert

CREATE OR REPLACE FUNCTION classify_and_upsert_accounts(p_balanza_rows JSONB)
RETURNS JSONB AS $$
DECLARE
  v_row JSONB;
  v_cuenta_codigo TEXT;
  v_nombre TEXT;
  v_normalized_code TEXT;
  v_account_type TEXT;
  v_confidence TEXT;
  v_level INTEGER;
  v_parent_codigo TEXT;
  v_needs_review BOOLEAN;
  v_total_accounts INTEGER := 0;
  v_new_accounts INTEGER := 0;
  v_updated_accounts INTEGER := 0;
  v_flagged_count INTEGER := 0;
  v_blocked_count INTEGER := 0;
  v_is_new BOOLEAN;
BEGIN
  -- Process each unique cuenta_codigo in the Balanza rows
  FOR v_row IN SELECT DISTINCT jsonb_array_elements(p_balanza_rows)
  LOOP
    v_cuenta_codigo := v_row->>'cuenta_codigo';
    v_nombre := v_row->>'nombre';

    -- Skip summary rows or invalid entries
    IF v_cuenta_codigo IS NULL OR v_cuenta_codigo = '' THEN
      CONTINUE;
    END IF;

    v_total_accounts := v_total_accounts + 1;

    -- Strip dashes/spaces for pattern matching
    v_normalized_code := REGEXP_REPLACE(v_cuenta_codigo, '[-\s]', '', 'g');

    -- Classify based on first character/digit
    IF v_normalized_code ~ '^[^0-9]' OR v_normalized_code = '' THEN
      -- BLOCKED: Zero pattern match (non-digit first character)
      v_account_type := 'Sin Clasificar';
      v_confidence := 'LOW';
      v_needs_review := TRUE;
      v_blocked_count := v_blocked_count + 1;
      v_level := 0;
      v_parent_codigo := NULL;

    ELSIF v_normalized_code ~ '^1' THEN
      v_account_type := 'Activo';
      v_confidence := 'HIGH';
      v_needs_review := FALSE;

    ELSIF v_normalized_code ~ '^2' THEN
      v_account_type := 'Pasivo';
      v_confidence := 'HIGH';
      v_needs_review := FALSE;

    ELSIF v_normalized_code ~ '^3' THEN
      v_account_type := 'Capital';
      v_confidence := 'HIGH';
      v_needs_review := FALSE;

    ELSIF v_normalized_code ~ '^4' THEN
      v_account_type := 'Ingreso';
      v_confidence := 'HIGH';
      v_needs_review := FALSE;

    ELSIF v_normalized_code ~ '^5' THEN
      v_account_type := 'Costo';
      v_confidence := 'HIGH';
      v_needs_review := FALSE;

    ELSIF v_normalized_code ~ '^[67]' THEN
      v_account_type := 'Gasto';
      v_confidence := 'HIGH';
      v_needs_review := FALSE;

    ELSIF v_normalized_code ~ '^[890]' THEN
      -- Digits 8/9/0: Recognizable but outside standard range - NOT blocked
      v_account_type := 'Otro';
      v_confidence := 'LOW';
      v_needs_review := TRUE;

    ELSE
      -- Fallback (should not happen)
      v_account_type := 'Sin Clasificar';
      v_confidence := 'LOW';
      v_needs_review := TRUE;
      v_blocked_count := v_blocked_count + 1;
    END IF;

    -- Determine level from code structure (if not blocked)
    IF v_account_type != 'Sin Clasificar' THEN
      IF LENGTH(v_normalized_code) >= 7 THEN
        v_level := 4;
        v_parent_codigo := SUBSTRING(v_normalized_code, 1, 4);
      ELSIF LENGTH(v_normalized_code) >= 4 THEN
        v_level := 3;
        v_parent_codigo := SUBSTRING(v_normalized_code, 1, 3);
      ELSIF LENGTH(v_normalized_code) >= 2 THEN
        v_level := 2;
        v_parent_codigo := SUBSTRING(v_normalized_code, 1, 2);
      ELSE
        v_level := 1;
        v_parent_codigo := NULL;
      END IF;
    END IF;

    -- Count flagged accounts
    IF v_needs_review THEN
      v_flagged_count := v_flagged_count + 1;
    END IF;

    -- Check if this is a new account
    SELECT NOT EXISTS(SELECT 1 FROM dim_account WHERE cuenta_codigo = v_cuenta_codigo)
    INTO v_is_new;

    IF v_is_new THEN
      v_new_accounts := v_new_accounts + 1;
    ELSE
      v_updated_accounts := v_updated_accounts + 1;
    END IF;

    -- UPSERT into dim_account
    -- Only update if user_corrected = FALSE (preserve user corrections)
    INSERT INTO dim_account (
      cuenta_codigo,
      nombre,
      account_type,
      level,
      parent_codigo,
      confidence,
      needs_review,
      modified_at
    )
    VALUES (
      v_cuenta_codigo,
      v_nombre,
      v_account_type,
      v_level,
      v_parent_codigo,
      v_confidence,
      v_needs_review,
      NOW()
    )
    ON CONFLICT (cuenta_codigo) DO UPDATE SET
      nombre = EXCLUDED.nombre,
      account_type = CASE
        WHEN dim_account.user_corrected THEN dim_account.account_type
        ELSE EXCLUDED.account_type
      END,
      level = CASE
        WHEN dim_account.user_corrected THEN dim_account.level
        ELSE EXCLUDED.level
      END,
      parent_codigo = CASE
        WHEN dim_account.user_corrected THEN dim_account.parent_codigo
        ELSE EXCLUDED.parent_codigo
      END,
      confidence = CASE
        WHEN dim_account.user_corrected THEN dim_account.confidence
        ELSE EXCLUDED.confidence
      END,
      needs_review = CASE
        WHEN dim_account.user_corrected THEN dim_account.needs_review
        ELSE EXCLUDED.needs_review
      END,
      modified_at = EXCLUDED.modified_at;
  END LOOP;

  -- Update is_leaf for all accounts (account is leaf if no other account references it as parent)
  UPDATE dim_account SET is_leaf = (
    SELECT NOT EXISTS(
      SELECT 1 FROM dim_account child
      WHERE child.parent_codigo = REGEXP_REPLACE(dim_account.cuenta_codigo, '[-\s]', '', 'g')
    )
  );

  -- Link gl_trial_balance rows to dim_account
  -- This is done after upsert to ensure account_id exists
  UPDATE gl_trial_balance
  SET account_id = dim_account.account_id
  FROM dim_account
  WHERE gl_trial_balance.cuenta_codigo = dim_account.cuenta_codigo
    AND gl_trial_balance.account_id IS NULL;

  -- Return summary
  RETURN jsonb_build_object(
    'total_accounts', v_total_accounts,
    'new_accounts', v_new_accounts,
    'updated_accounts', v_updated_accounts,
    'flagged_count', v_flagged_count,
    'blocked_count', v_blocked_count
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION classify_and_upsert_accounts IS 'Classifies accounts from Balanza rows using Mexican COA patterns and upserts to dim_account';

-- ============================================================================
-- RPC: upsert_dimension_entities
-- ============================================================================
-- Upserts customers, products, and families from Excel upload
-- Links fact table rows to dimension IDs after upsert

CREATE OR REPLACE FUNCTION upsert_dimension_entities(
  p_customers JSONB,
  p_products JSONB,
  p_families JSONB
)
RETURNS JSONB AS $$
DECLARE
  v_customer JSONB;
  v_product JSONB;
  v_family JSONB;
  v_customers_upserted INTEGER := 0;
  v_products_upserted INTEGER := 0;
  v_families_upserted INTEGER := 0;
  v_family_id BIGINT;
  v_familia_codigo TEXT;
BEGIN
  -- Upsert families first (products have FK to families)
  FOR v_family IN SELECT jsonb_array_elements(p_families)
  LOOP
    v_familia_codigo := v_family->>'familia_codigo';

    IF v_familia_codigo IS NOT NULL AND v_familia_codigo != '' THEN
      INSERT INTO dim_family (familia_codigo)
      VALUES (v_familia_codigo)
      ON CONFLICT (familia_codigo) DO NOTHING;

      v_families_upserted := v_families_upserted + 1;
    END IF;
  END LOOP;

  -- Upsert products
  FOR v_product IN SELECT jsonb_array_elements(p_products)
  LOOP
    v_familia_codigo := v_product->>'familia_codigo';
    v_family_id := NULL;

    -- Lookup family_id if familia_codigo provided
    IF v_familia_codigo IS NOT NULL AND v_familia_codigo != '' THEN
      SELECT family_id INTO v_family_id
      FROM dim_family
      WHERE familia_codigo = v_familia_codigo;
    END IF;

    INSERT INTO dim_product (
      codigo,
      nombre_producto,
      micrage,
      medida,
      family_id
    )
    VALUES (
      v_product->>'codigo',
      v_product->>'nombre_producto',
      v_product->>'micrage',
      v_product->>'medida',
      v_family_id
    )
    ON CONFLICT (codigo) DO UPDATE SET
      nombre_producto = COALESCE(EXCLUDED.nombre_producto, dim_product.nombre_producto),
      micrage = COALESCE(EXCLUDED.micrage, dim_product.micrage),
      medida = COALESCE(EXCLUDED.medida, dim_product.medida),
      family_id = COALESCE(EXCLUDED.family_id, dim_product.family_id);

    v_products_upserted := v_products_upserted + 1;
  END LOOP;

  -- Upsert customers
  FOR v_customer IN SELECT jsonb_array_elements(p_customers)
  LOOP
    INSERT INTO dim_customer (nombre_cliente)
    VALUES (v_customer->>'nombre_cliente')
    ON CONFLICT (nombre_cliente) DO NOTHING;

    v_customers_upserted := v_customers_upserted + 1;
  END LOOP;

  -- Link sales_transactions to customers and products
  UPDATE sales_transactions
  SET customer_id = dim_customer.customer_id
  FROM dim_customer
  WHERE sales_transactions.cliente = dim_customer.nombre_cliente
    AND sales_transactions.customer_id IS NULL;

  UPDATE sales_transactions
  SET product_id = dim_product.product_id
  FROM dim_product
  WHERE sales_transactions.codigo = dim_product.codigo
    AND sales_transactions.product_id IS NULL;

  -- Link inventory_plant to products
  UPDATE inventory_plant
  SET product_id = dim_product.product_id
  FROM dim_product
  WHERE inventory_plant.codigo = dim_product.codigo
    AND inventory_plant.product_id IS NULL;

  -- Link inventory_fiscal to products (using imi = codigo)
  UPDATE inventory_fiscal
  SET product_id = dim_product.product_id
  FROM dim_product
  WHERE inventory_fiscal.imi = dim_product.codigo
    AND inventory_fiscal.product_id IS NULL;

  -- Return summary
  RETURN jsonb_build_object(
    'customers_upserted', v_customers_upserted,
    'products_upserted', v_products_upserted,
    'families_upserted', v_families_upserted
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION upsert_dimension_entities IS 'Upserts customers, products, and families from Excel upload and links fact table rows';

-- ============================================================================
-- RPC: get_account_catalog
-- ============================================================================
-- Returns all accounts for catalog view (tree and table views)

CREATE OR REPLACE FUNCTION get_account_catalog()
RETURNS TABLE (
  account_id BIGINT,
  cuenta_codigo TEXT,
  nombre TEXT,
  parent_codigo TEXT,
  level INTEGER,
  account_type TEXT,
  is_leaf BOOLEAN,
  confidence TEXT,
  needs_review BOOLEAN,
  user_corrected BOOLEAN,
  modified_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    a.account_id,
    a.cuenta_codigo,
    a.nombre,
    a.parent_codigo,
    a.level,
    a.account_type,
    a.is_leaf,
    a.confidence,
    a.needs_review,
    a.user_corrected,
    a.modified_at
  FROM dim_account a
  ORDER BY a.cuenta_codigo;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION get_account_catalog IS 'Returns all accounts for catalog tree and table views';

-- ============================================================================
-- RPC: update_account_mapping
-- ============================================================================
-- Updates account classification with user correction
-- Sets user_corrected flag and clears needs_review

CREATE OR REPLACE FUNCTION update_account_mapping(
  p_account_id BIGINT,
  p_account_type TEXT,
  p_parent_codigo TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_updated_row dim_account%ROWTYPE;
BEGIN
  UPDATE dim_account
  SET
    account_type = p_account_type,
    parent_codigo = COALESCE(p_parent_codigo, parent_codigo),
    user_corrected = TRUE,
    needs_review = FALSE,
    modified_at = NOW()
  WHERE account_id = p_account_id
  RETURNING * INTO v_updated_row;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Account with ID % not found', p_account_id;
  END IF;

  -- Return updated row as JSONB
  RETURN jsonb_build_object(
    'account_id', v_updated_row.account_id,
    'cuenta_codigo', v_updated_row.cuenta_codigo,
    'nombre', v_updated_row.nombre,
    'account_type', v_updated_row.account_type,
    'parent_codigo', v_updated_row.parent_codigo,
    'level', v_updated_row.level,
    'confidence', v_updated_row.confidence,
    'needs_review', v_updated_row.needs_review,
    'user_corrected', v_updated_row.user_corrected,
    'modified_at', v_updated_row.modified_at
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION update_account_mapping IS 'Updates account classification with user correction';
