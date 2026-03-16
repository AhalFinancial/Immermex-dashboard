-- Migration: Account mapping enhancements and classification RPCs
-- Purpose: Add confidence tracking to dim_account and create RPC functions for pattern-based classification
-- Note: This migration was iteratively refined during Phase 3 development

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
-- Classifies accounts from Balanza using 3-segment AAA-BBB-CCC format:
--   000-000-XXX → Level 1 (headers), base-100 are roots, sub-numbers are children
--   XXX-000-000 → Level 2, with hardcoded Activo mapping (102-119→circulante, 120+→fijo)
--   XXX-YYY-000 → Level 3, parent = XXX-000-000
--   XXX-YYY-ZZZ → Level 4, parent = XXX-YYY-000
-- Pasivo level 2 accounts default to 000-000-200 for manual user classification
-- Auto-creates synthetic parent nodes for missing intermediate accounts

CREATE OR REPLACE FUNCTION classify_and_upsert_accounts(p_balanza_rows JSONB)
RETURNS JSONB AS $$
DECLARE
  v_row RECORD;
  v_cuenta_codigo TEXT;
  v_nombre TEXT;
  v_seg1 TEXT;
  v_seg2 TEXT;
  v_seg3 TEXT;
  v_seg1_num INTEGER;
  v_seg3_num INTEGER;
  v_classify_digit TEXT;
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
  v_base100 TEXT;
  v_digit TEXT;
  v_type TEXT;
BEGIN
  CREATE TEMP TABLE _classified_accounts (
    cuenta_codigo TEXT PRIMARY KEY,
    nombre TEXT,
    account_type TEXT,
    confidence TEXT,
    level INTEGER,
    parent_codigo TEXT,
    needs_review BOOLEAN
  ) ON COMMIT DROP;

  FOR v_row IN SELECT DISTINCT ON (elem->>'cuenta_codigo') elem->>'cuenta_codigo' as cuenta_codigo, elem->>'nombre' as nombre
                FROM jsonb_array_elements(p_balanza_rows) AS elem
                WHERE elem->>'cuenta_codigo' IS NOT NULL AND elem->>'cuenta_codigo' != ''
  LOOP
    v_cuenta_codigo := v_row.cuenta_codigo;
    v_nombre := v_row.nombre;
    v_total_accounts := v_total_accounts + 1;

    v_seg1 := SPLIT_PART(v_cuenta_codigo, '-', 1);
    v_seg2 := SPLIT_PART(v_cuenta_codigo, '-', 2);
    v_seg3 := SPLIT_PART(v_cuenta_codigo, '-', 3);

    IF v_seg1 = '000' AND v_seg2 = '000' AND v_seg3 != '000' THEN
      v_level := 1;
      v_seg3_num := v_seg3::INTEGER;
      IF v_seg3_num % 100 = 0 THEN
        v_parent_codigo := NULL;
      ELSE
        v_parent_codigo := '000-000-' || LPAD(((v_seg3_num / 100) * 100)::TEXT, 3, '0');
      END IF;
      v_classify_digit := SUBSTRING(v_seg3, 1, 1);

    ELSIF v_seg1 != '000' AND v_seg2 = '000' AND v_seg3 = '000' THEN
      v_level := 2;
      v_seg1_num := v_seg1::INTEGER;
      v_classify_digit := SUBSTRING(v_seg1, 1, 1);

      IF v_seg1_num >= 102 AND v_seg1_num <= 119 THEN
        v_parent_codigo := '000-000-101';
      ELSIF v_seg1_num >= 120 AND v_seg1_num <= 199 THEN
        v_parent_codigo := '000-000-102';
      ELSIF v_seg1_num >= 200 AND v_seg1_num <= 299 THEN
        v_parent_codigo := '000-000-200';
      ELSE
        v_parent_codigo := '000-000-' || v_seg1;
      END IF;

    ELSIF v_seg1 != '000' AND v_seg2 != '000' AND v_seg3 = '000' THEN
      v_level := 3;
      v_parent_codigo := v_seg1 || '-000-000';
      v_classify_digit := SUBSTRING(v_seg1, 1, 1);

    ELSIF v_seg1 != '000' AND v_seg2 != '000' AND v_seg3 != '000' THEN
      v_level := 4;
      v_parent_codigo := v_seg1 || '-' || v_seg2 || '-000';
      v_classify_digit := SUBSTRING(v_seg1, 1, 1);

    ELSE
      v_level := 1; v_parent_codigo := NULL; v_classify_digit := '0';
    END IF;

    CASE v_classify_digit
      WHEN '1' THEN v_account_type := 'Activo'; v_confidence := 'HIGH'; v_needs_review := FALSE;
      WHEN '2' THEN v_account_type := 'Pasivo'; v_confidence := 'HIGH'; v_needs_review := FALSE;
      WHEN '3' THEN v_account_type := 'Capital'; v_confidence := 'HIGH'; v_needs_review := FALSE;
      WHEN '4' THEN v_account_type := 'Ingreso'; v_confidence := 'HIGH'; v_needs_review := FALSE;
      WHEN '5' THEN v_account_type := 'Costo'; v_confidence := 'HIGH'; v_needs_review := FALSE;
      WHEN '6' THEN v_account_type := 'Gasto'; v_confidence := 'HIGH'; v_needs_review := FALSE;
      WHEN '7' THEN v_account_type := 'Gasto'; v_confidence := 'HIGH'; v_needs_review := FALSE;
      ELSE v_account_type := 'Otro'; v_confidence := 'LOW'; v_needs_review := TRUE;
    END CASE;

    IF v_needs_review THEN v_flagged_count := v_flagged_count + 1; END IF;

    INSERT INTO _classified_accounts VALUES (
      v_cuenta_codigo, v_nombre, v_account_type, v_confidence, v_level, v_parent_codigo, v_needs_review
    ) ON CONFLICT (cuenta_codigo) DO NOTHING;
  END LOOP;

  -- Auto-create missing base-100 level 1 parents
  FOR v_row IN
    SELECT DISTINCT
      '000-000-' || LPAD(((SPLIT_PART(ca.parent_codigo, '-', 3)::INTEGER / 100) * 100)::TEXT, 3, '0') as base100_code,
      SUBSTRING(SPLIT_PART(ca.parent_codigo, '-', 3), 1, 1) as digit
    FROM _classified_accounts ca
    WHERE ca.level = 2
      AND ca.parent_codigo IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM _classified_accounts ex WHERE ex.cuenta_codigo = ca.parent_codigo)
  LOOP
    v_base100 := v_row.base100_code;
    v_digit := v_row.digit;
    CASE v_digit
      WHEN '1' THEN v_type := 'Activo'; WHEN '2' THEN v_type := 'Pasivo';
      WHEN '3' THEN v_type := 'Capital'; WHEN '4' THEN v_type := 'Ingreso';
      WHEN '5' THEN v_type := 'Costo'; WHEN '6' THEN v_type := 'Gasto';
      WHEN '7' THEN v_type := 'Gasto'; ELSE v_type := 'Otro';
    END CASE;
    INSERT INTO _classified_accounts VALUES (
      v_base100, v_type, v_type, 'HIGH', 1, NULL, FALSE
    ) ON CONFLICT (cuenta_codigo) DO NOTHING;
  END LOOP;

  -- Resolve remaining level 2 parents: fall back to base-100
  UPDATE _classified_accounts ca SET
    parent_codigo = '000-000-' || LPAD(((SPLIT_PART(ca.parent_codigo, '-', 3)::INTEGER / 100) * 100)::TEXT, 3, '0')
  WHERE ca.level = 2
    AND ca.parent_codigo IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM _classified_accounts ex WHERE ex.cuenta_codigo = ca.parent_codigo);

  -- Auto-create synthetic parents for level 3 and 4
  LOOP
    INSERT INTO _classified_accounts (cuenta_codigo, nombre, account_type, confidence, level, parent_codigo, needs_review)
    SELECT DISTINCT
      ca.parent_codigo,
      '(Grupo ' || ca.parent_codigo || ')',
      CASE SUBSTRING(SPLIT_PART(ca.parent_codigo, '-', 1), 1, 1)
        WHEN '1' THEN 'Activo' WHEN '2' THEN 'Pasivo' WHEN '3' THEN 'Capital'
        WHEN '4' THEN 'Ingreso' WHEN '5' THEN 'Costo' WHEN '6' THEN 'Gasto' WHEN '7' THEN 'Gasto'
        ELSE 'Otro'
      END,
      'HIGH',
      CASE
        WHEN SPLIT_PART(ca.parent_codigo, '-', 2) = '000' AND SPLIT_PART(ca.parent_codigo, '-', 3) = '000' THEN 2
        WHEN SPLIT_PART(ca.parent_codigo, '-', 3) = '000' THEN 3
        ELSE 4
      END,
      CASE
        WHEN SPLIT_PART(ca.parent_codigo, '-', 2) = '000' AND SPLIT_PART(ca.parent_codigo, '-', 3) = '000'
          THEN '000-000-200'
        WHEN SPLIT_PART(ca.parent_codigo, '-', 3) = '000'
          THEN SPLIT_PART(ca.parent_codigo, '-', 1) || '-000-000'
        ELSE SPLIT_PART(ca.parent_codigo, '-', 1) || '-' || SPLIT_PART(ca.parent_codigo, '-', 2) || '-000'
      END,
      FALSE
    FROM _classified_accounts ca
    WHERE ca.level IN (3, 4)
      AND ca.parent_codigo IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM _classified_accounts ex WHERE ex.cuenta_codigo = ca.parent_codigo);
    EXIT WHEN NOT FOUND;
  END LOOP;

  -- Resolve any remaining synthetic level 2 orphans
  UPDATE _classified_accounts ca SET
    parent_codigo = '000-000-' || LPAD(((SPLIT_PART(ca.parent_codigo, '-', 3)::INTEGER / 100) * 100)::TEXT, 3, '0')
  WHERE ca.level = 2
    AND ca.parent_codigo IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM _classified_accounts ex WHERE ex.cuenta_codigo = ca.parent_codigo);

  -- Insert in level order
  FOR v_row IN SELECT * FROM _classified_accounts ORDER BY level ASC, cuenta_codigo ASC
  LOOP
    SELECT NOT EXISTS(SELECT 1 FROM dim_account WHERE cuenta_codigo = v_row.cuenta_codigo)
    INTO v_is_new;
    IF v_is_new THEN v_new_accounts := v_new_accounts + 1;
    ELSE v_updated_accounts := v_updated_accounts + 1; END IF;

    INSERT INTO dim_account (
      cuenta_codigo, nombre, account_type, level, parent_codigo,
      confidence, needs_review, modified_at
    )
    VALUES (
      v_row.cuenta_codigo, v_row.nombre, v_row.account_type, v_row.level,
      CASE WHEN EXISTS(SELECT 1 FROM dim_account WHERE cuenta_codigo = v_row.parent_codigo)
           THEN v_row.parent_codigo ELSE NULL END,
      v_row.confidence, v_row.needs_review, NOW()
    )
    ON CONFLICT (cuenta_codigo) DO UPDATE SET
      nombre = CASE WHEN EXCLUDED.nombre LIKE '(Grupo%' THEN dim_account.nombre ELSE EXCLUDED.nombre END,
      account_type = CASE WHEN dim_account.user_corrected THEN dim_account.account_type ELSE EXCLUDED.account_type END,
      level = CASE WHEN dim_account.user_corrected THEN dim_account.level ELSE EXCLUDED.level END,
      parent_codigo = CASE WHEN dim_account.user_corrected THEN dim_account.parent_codigo ELSE EXCLUDED.parent_codigo END,
      confidence = CASE WHEN dim_account.user_corrected THEN dim_account.confidence ELSE EXCLUDED.confidence END,
      needs_review = CASE WHEN dim_account.user_corrected THEN dim_account.needs_review ELSE EXCLUDED.needs_review END,
      modified_at = EXCLUDED.modified_at;
  END LOOP;

  UPDATE dim_account SET is_leaf = (
    SELECT NOT EXISTS(
      SELECT 1 FROM dim_account child WHERE child.parent_codigo = dim_account.cuenta_codigo
    )
  ) WHERE account_id IS NOT NULL;

  UPDATE gl_trial_balance
  SET account_id = da.account_id FROM dim_account da
  WHERE gl_trial_balance.cuenta_codigo = da.cuenta_codigo AND gl_trial_balance.account_id IS NULL;

  RETURN jsonb_build_object(
    'total_accounts', v_total_accounts, 'new_accounts', v_new_accounts,
    'updated_accounts', v_updated_accounts, 'flagged_count', v_flagged_count,
    'blocked_count', v_blocked_count
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION classify_and_upsert_accounts IS 'Classifies accounts from Balanza rows using 3-segment format with hardcoded Activo mapping and manual Pasivo classification';

-- ============================================================================
-- RPC: upsert_dimension_entities
-- ============================================================================
-- Bulk upserts customers, products, and families from Excel upload

CREATE OR REPLACE FUNCTION upsert_dimension_entities(
  p_customers JSONB,
  p_products JSONB,
  p_families JSONB
)
RETURNS JSONB AS $$
DECLARE
  v_customers_upserted INTEGER := 0;
  v_products_upserted INTEGER := 0;
  v_families_upserted INTEGER := 0;
BEGIN
  INSERT INTO dim_family (familia_codigo)
  SELECT f->>'familia_codigo'
  FROM jsonb_array_elements(p_families) AS f
  WHERE f->>'familia_codigo' IS NOT NULL AND f->>'familia_codigo' != ''
  ON CONFLICT (familia_codigo) DO NOTHING;
  GET DIAGNOSTICS v_families_upserted = ROW_COUNT;

  INSERT INTO dim_product (codigo, nombre_producto, micrage, medida, family_id)
  SELECT
    p->>'codigo', p->>'nombre_producto', p->>'micrage', p->>'medida', df.family_id
  FROM jsonb_array_elements(p_products) AS p
  LEFT JOIN dim_family df ON df.familia_codigo = p->>'familia_codigo'
  WHERE p->>'codigo' IS NOT NULL AND p->>'codigo' != ''
  ON CONFLICT (codigo) DO UPDATE SET
    nombre_producto = COALESCE(EXCLUDED.nombre_producto, dim_product.nombre_producto),
    micrage = COALESCE(EXCLUDED.micrage, dim_product.micrage),
    medida = COALESCE(EXCLUDED.medida, dim_product.medida),
    family_id = COALESCE(EXCLUDED.family_id, dim_product.family_id);
  GET DIAGNOSTICS v_products_upserted = ROW_COUNT;

  INSERT INTO dim_customer (nombre_cliente)
  SELECT c->>'nombre_cliente'
  FROM jsonb_array_elements(p_customers) AS c
  WHERE c->>'nombre_cliente' IS NOT NULL AND c->>'nombre_cliente' != ''
  ON CONFLICT (nombre_cliente) DO NOTHING;
  GET DIAGNOSTICS v_customers_upserted = ROW_COUNT;

  RETURN jsonb_build_object(
    'customers_upserted', v_customers_upserted,
    'products_upserted', v_products_upserted,
    'families_upserted', v_families_upserted
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION upsert_dimension_entities IS 'Bulk upserts customers, products, and families from Excel upload';

-- ============================================================================
-- RPC: get_account_catalog
-- ============================================================================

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
  SELECT a.account_id, a.cuenta_codigo, a.nombre, a.parent_codigo, a.level,
    a.account_type, a.is_leaf, a.confidence, a.needs_review, a.user_corrected, a.modified_at
  FROM dim_account a
  ORDER BY a.cuenta_codigo;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION get_account_catalog IS 'Returns all accounts for catalog tree and table views';

-- ============================================================================
-- RPC: update_account_mapping
-- ============================================================================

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

COMMENT ON FUNCTION update_account_mapping IS 'Updates account classification and/or parent with user correction';
