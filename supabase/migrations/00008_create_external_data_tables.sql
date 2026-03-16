-- Migration 00008: Create External Data Tables
-- Purpose: Store external data series (Banxico FIX, FRED Brent, FRED Gas)
-- Dependencies: None (standalone table for external API data)

-- =============================================================================
-- Table: external_data
-- Purpose: Store time-series data from external APIs with upsert idempotency
-- =============================================================================

CREATE TABLE external_data (
  id BIGSERIAL PRIMARY KEY,
  series_id TEXT NOT NULL,
  date DATE NOT NULL,
  value NUMERIC(18,6) NOT NULL,
  fetched_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_external_data_point UNIQUE(series_id, date)
);

CREATE INDEX idx_external_data_series_date ON external_data(series_id, date DESC);
CREATE INDEX idx_external_data_fetched_at ON external_data(fetched_at DESC);

COMMENT ON TABLE external_data IS 'External data series from Banxico and FRED APIs for budget and reporting';
COMMENT ON COLUMN external_data.series_id IS 'Series identifier: BANXICO_FIX_USDMXN, DCOILBRENTEU (Brent), DHHNGSP (Natural Gas)';
COMMENT ON COLUMN external_data.date IS 'Date of the data point';
COMMENT ON COLUMN external_data.value IS 'Value of the series on the date (higher precision for exchange rates)';
COMMENT ON COLUMN external_data.fetched_at IS 'Timestamp when data was fetched from external API';

-- =============================================================================
-- Function: get_latest_external_data
-- Purpose: Retrieve latest value for FIX, Brent, and Gas for dashboard display
-- =============================================================================

CREATE OR REPLACE FUNCTION get_latest_external_data()
RETURNS TABLE(
  fix_rate NUMERIC,
  brent_price NUMERIC,
  gas_price NUMERIC,
  fix_date DATE,
  brent_date DATE,
  gas_date DATE,
  updated_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    (SELECT value
     FROM external_data
     WHERE series_id = 'BANXICO_FIX_USDMXN'
     ORDER BY date DESC
     LIMIT 1) AS fix_rate,
    (SELECT value
     FROM external_data
     WHERE series_id = 'DCOILBRENTEU'
     ORDER BY date DESC
     LIMIT 1) AS brent_price,
    (SELECT value
     FROM external_data
     WHERE series_id = 'DHHNGSP'
     ORDER BY date DESC
     LIMIT 1) AS gas_price,
    (SELECT date
     FROM external_data
     WHERE series_id = 'BANXICO_FIX_USDMXN'
     ORDER BY date DESC
     LIMIT 1) AS fix_date,
    (SELECT date
     FROM external_data
     WHERE series_id = 'DCOILBRENTEU'
     ORDER BY date DESC
     LIMIT 1) AS brent_date,
    (SELECT date
     FROM external_data
     WHERE series_id = 'DHHNGSP'
     ORDER BY date DESC
     LIMIT 1) AS gas_date,
    NOW() AS updated_at;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION get_latest_external_data IS 'Returns latest values for FIX, Brent, and Gas with their respective dates for dashboard display';

-- =============================================================================
-- Function: upsert_external_data
-- Purpose: Insert or update external data points (idempotent for cron jobs)
-- =============================================================================

CREATE OR REPLACE FUNCTION upsert_external_data(
  p_data JSONB
) RETURNS JSONB AS $$
DECLARE
  v_upserted_count INTEGER;
BEGIN
  -- Insert external_data rows with ON CONFLICT update
  INSERT INTO external_data (series_id, date, value, fetched_at)
  SELECT
    elem->>'series_id',
    (elem->>'date')::DATE,
    (elem->>'value')::NUMERIC,
    COALESCE((elem->>'fetched_at')::TIMESTAMPTZ, NOW())
  FROM jsonb_array_elements(p_data) AS elem
  ON CONFLICT (series_id, date)
  DO UPDATE SET
    value = EXCLUDED.value,
    fetched_at = NOW();

  GET DIAGNOSTICS v_upserted_count = ROW_COUNT;

  -- Return count of upserted rows
  RETURN jsonb_build_object(
    'upserted_count', v_upserted_count
  );

EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Error upserting external data: %', SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION upsert_external_data IS 'Upserts external data points with idempotency for cron job safety';
