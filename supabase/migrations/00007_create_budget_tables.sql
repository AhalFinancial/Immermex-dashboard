-- Migration 00007: Create Budget Tables
-- Purpose: Budget scenarios and sales targets for comparative reporting
-- Dependencies: 00002_create_dimension_tables.sql (dim_period, dim_customer)

-- =============================================================================
-- Table 1: budget_metrics
-- Purpose: Store budget metrics with scenario support (Base/Optimista/Pesimista)
-- =============================================================================

CREATE TABLE budget_metrics (
  id BIGSERIAL PRIMARY KEY,
  period_id BIGINT NOT NULL REFERENCES dim_period(period_id),
  scenario TEXT NOT NULL CHECK (scenario IN ('Base', 'Optimista', 'Pesimista')),
  metric_name TEXT NOT NULL,
  metric_value NUMERIC(18,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_budget_metric UNIQUE(period_id, scenario, metric_name)
);

CREATE INDEX idx_budget_metrics_period_scenario ON budget_metrics(period_id, scenario);
CREATE INDEX idx_budget_metrics_metric_name ON budget_metrics(metric_name);

COMMENT ON TABLE budget_metrics IS 'Budget metrics with scenario support for comparative reporting against actuals';
COMMENT ON COLUMN budget_metrics.period_id IS 'Foreign key to dim_period for monthly budget periods';
COMMENT ON COLUMN budget_metrics.scenario IS 'Budget scenario type: Base, Optimista, or Pesimista';
COMMENT ON COLUMN budget_metrics.metric_name IS 'Name of the metric (e.g., "ventas_kgs", "margen_bruto", "gastos_operativos")';
COMMENT ON COLUMN budget_metrics.metric_value IS 'Budget value for the metric in the specified scenario';

-- =============================================================================
-- Table 2: sales_targets
-- Purpose: Per-customer yearly sales targets with strategy classification
-- =============================================================================

CREATE TABLE sales_targets (
  id BIGSERIAL PRIMARY KEY,
  customer_id BIGINT REFERENCES dim_customer(customer_id),
  cliente TEXT NOT NULL,
  year INTEGER NOT NULL,
  target_kgs NUMERIC(12,2) NOT NULL,
  strategy_type TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_target_customer_year UNIQUE(cliente, year)
);

CREATE INDEX idx_sales_targets_customer_year ON sales_targets(customer_id, year);
CREATE INDEX idx_sales_targets_strategy ON sales_targets(strategy_type);

COMMENT ON TABLE sales_targets IS 'Yearly sales targets per customer with strategy classification';
COMMENT ON COLUMN sales_targets.customer_id IS 'Foreign key to dim_customer (nullable to support targets for new/unlinked customers)';
COMMENT ON COLUMN sales_targets.cliente IS 'Customer name (denormalized for robustness)';
COMMENT ON COLUMN sales_targets.year IS 'Target year (4-digit year)';
COMMENT ON COLUMN sales_targets.target_kgs IS 'Target sales volume in kilograms';
COMMENT ON COLUMN sales_targets.strategy_type IS 'Strategy classification: Clientes Grandes, Clientes Medianos, Recuperacion de Clientes';

-- =============================================================================
-- Function: load_budget_batch
-- Purpose: Transactionally replace all budget and target data
-- =============================================================================

CREATE OR REPLACE FUNCTION load_budget_batch(
  p_budget_data JSONB,
  p_targets_data JSONB
) RETURNS JSONB AS $$
DECLARE
  v_budget_count INTEGER;
  v_targets_count INTEGER;
BEGIN
  -- 1. Hard delete all existing budget_metrics rows (like Phase 2 pattern)
  DELETE FROM budget_metrics WHERE true;

  -- 2. Hard delete all existing sales_targets rows
  DELETE FROM sales_targets WHERE true;

  -- 3. Insert new budget_metrics rows from JSONB array
  INSERT INTO budget_metrics (period_id, scenario, metric_name, metric_value)
  SELECT
    (elem->>'period_id')::BIGINT,
    elem->>'scenario',
    elem->>'metric_name',
    (elem->>'metric_value')::NUMERIC
  FROM jsonb_array_elements(p_budget_data) AS elem;

  GET DIAGNOSTICS v_budget_count = ROW_COUNT;

  -- 4. Insert new sales_targets rows from JSONB array
  INSERT INTO sales_targets (customer_id, cliente, year, target_kgs, strategy_type)
  SELECT
    (elem->>'customer_id')::BIGINT,
    elem->>'cliente',
    (elem->>'year')::INTEGER,
    (elem->>'target_kgs')::NUMERIC,
    elem->>'strategy_type'
  FROM jsonb_array_elements(p_targets_data) AS elem;

  GET DIAGNOSTICS v_targets_count = ROW_COUNT;

  -- 5. Return count of inserted rows
  RETURN jsonb_build_object(
    'budget_metrics_inserted', v_budget_count,
    'sales_targets_inserted', v_targets_count
  );

EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Error loading budget batch: %', SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION load_budget_batch IS 'Transactionally replaces all budget metrics and sales targets with new data';
