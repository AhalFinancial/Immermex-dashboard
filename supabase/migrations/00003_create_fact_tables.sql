-- Migration 00003: Create Fact Tables
-- Purpose: Create fact tables for all 4 Excel sheets (Balanza, Ventas, Inv Planta, Inv Fiscal)
-- Dependencies: 00001_create_control_tables.sql, 00002_create_dimension_tables.sql

-- =============================================================================
-- Fact Table 1: gl_trial_balance (Balanza de Comprobacion / Trial Balance)
-- =============================================================================
-- One row per account per period per batch
-- Contains trial balance data with beginning balance, debits, credits, ending balance

CREATE TABLE gl_trial_balance (
  id BIGSERIAL PRIMARY KEY,
  batch_id BIGINT NOT NULL REFERENCES upload_batches(id) ON DELETE CASCADE,
  period_id BIGINT NOT NULL REFERENCES dim_period(period_id),
  account_id BIGINT REFERENCES dim_account(account_id),

  -- Account identification (from Excel)
  cuenta_codigo TEXT NOT NULL,
  nombre TEXT NOT NULL,

  -- Trial balance amounts
  saldo_inicial NUMERIC(18,2) NOT NULL DEFAULT 0,
  cargos NUMERIC(18,2) NOT NULL DEFAULT 0,
  abonos NUMERIC(18,2) NOT NULL DEFAULT 0,
  saldo_final NUMERIC(18,2) NOT NULL DEFAULT 0,

  -- Metadata
  is_summary_row BOOLEAN DEFAULT FALSE,  -- For parent/rollup rows
  created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE gl_trial_balance IS 'Trial balance data from Balanza de Comprobacion Excel sheet';
COMMENT ON COLUMN gl_trial_balance.cuenta_codigo IS 'Account code from Excel (may not match normalized dim_account)';
COMMENT ON COLUMN gl_trial_balance.saldo_inicial IS 'Beginning balance for the period';
COMMENT ON COLUMN gl_trial_balance.cargos IS 'Total debits for the period';
COMMENT ON COLUMN gl_trial_balance.abonos IS 'Total credits for the period';
COMMENT ON COLUMN gl_trial_balance.saldo_final IS 'Ending balance for the period';

-- Indexes for gl_trial_balance
CREATE INDEX idx_gl_trial_balance_batch_id ON gl_trial_balance(batch_id);
CREATE INDEX idx_gl_trial_balance_period_id ON gl_trial_balance(period_id);
CREATE INDEX idx_gl_trial_balance_account_id ON gl_trial_balance(account_id);
CREATE INDEX idx_gl_trial_balance_cuenta_codigo ON gl_trial_balance(cuenta_codigo);
CREATE INDEX idx_gl_trial_balance_period_cuenta ON gl_trial_balance(period_id, cuenta_codigo);

-- =============================================================================
-- Fact Table 2: sales_transactions (Ventas / Sales)
-- =============================================================================
-- One row per transaction line, NOT aggregated
-- Contains 8 years of sales history (2018-2026)

CREATE TABLE sales_transactions (
  id BIGSERIAL PRIMARY KEY,
  batch_id BIGINT NOT NULL REFERENCES upload_batches(id) ON DELETE CASCADE,
  period_id BIGINT NOT NULL REFERENCES dim_period(period_id),
  customer_id BIGINT REFERENCES dim_customer(customer_id),
  product_id BIGINT REFERENCES dim_product(product_id),

  -- Customer and period identification
  cliente TEXT NOT NULL,
  ano INTEGER NOT NULL,              -- 4-digit year (converted from 2-digit in Excel)
  mes INTEGER NOT NULL,               -- Month number (1-12)
  ano_mes INTEGER,                    -- Composite from Excel (e.g., 2602 for Feb 2026)

  -- Product identification
  codigo TEXT NOT NULL,               -- Product/SKU code
  nombre_producto TEXT,
  micrage TEXT,                       -- Zero-padded micronage e.g., '0020'
  medida TEXT,                        -- Zero-padded width e.g., '0310'

  -- Transaction amounts
  kgs NUMERIC(12,2) NOT NULL,        -- Weight in kilograms
  unidad TEXT DEFAULT 'KGS',
  mxn NUMERIC(18,2) NOT NULL,        -- Amount before discounts
  neto_descuento NUMERIC(18,2),      -- Net after discount
  impuesto NUMERIC(18,2),            -- Tax amount
  total NUMERIC(18,2) NOT NULL,      -- Total transaction amount

  -- Classification
  familia TEXT,                       -- Product family e.g., 'RBS0020'

  created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE sales_transactions IS 'Sales transaction data from Ventas Excel sheet (8 years: 2018-2026)';
COMMENT ON COLUMN sales_transactions.ano IS '4-digit year (converted from 2-digit Excel format)';
COMMENT ON COLUMN sales_transactions.ano_mes IS 'Composite year-month from Excel (e.g., 2602 = Feb 2026)';
COMMENT ON COLUMN sales_transactions.micrage IS 'Zero-padded micronage code';
COMMENT ON COLUMN sales_transactions.medida IS 'Zero-padded width measurement';

-- Indexes for sales_transactions
CREATE INDEX idx_sales_transactions_batch_id ON sales_transactions(batch_id);
CREATE INDEX idx_sales_transactions_period_id ON sales_transactions(period_id);
CREATE INDEX idx_sales_transactions_customer_id ON sales_transactions(customer_id);
CREATE INDEX idx_sales_transactions_product_id ON sales_transactions(product_id);
CREATE INDEX idx_sales_transactions_familia ON sales_transactions(familia);
CREATE INDEX idx_sales_transactions_ano_mes ON sales_transactions(ano, mes);

-- =============================================================================
-- Fact Table 3: inventory_plant (Inventario en Planta / Plant Inventory)
-- =============================================================================
-- Snapshot per period; phantom/empty rows skipped during import

CREATE TABLE inventory_plant (
  id BIGSERIAL PRIMARY KEY,
  batch_id BIGINT NOT NULL REFERENCES upload_batches(id) ON DELETE CASCADE,
  period_id BIGINT NOT NULL REFERENCES dim_period(period_id),
  product_id BIGINT REFERENCES dim_product(product_id),

  -- Product identification
  codigo TEXT NOT NULL,
  producto TEXT,                      -- Inconsistent values, stored as-is per user decision

  -- Inventory amount
  existencia NUMERIC(12,2) NOT NULL,  -- Stock in kilograms
  unidad TEXT DEFAULT 'KGS',

  -- Classification
  familia TEXT,
  ancho TEXT,                         -- Zero-padded width

  created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE inventory_plant IS 'Plant inventory snapshot from Inventario en Planta Excel sheet';
COMMENT ON COLUMN inventory_plant.producto IS 'Product description (inconsistent formatting, stored as-is)';
COMMENT ON COLUMN inventory_plant.existencia IS 'Stock on hand in kilograms';

-- Indexes for inventory_plant
CREATE INDEX idx_inventory_plant_batch_id ON inventory_plant(batch_id);
CREATE INDEX idx_inventory_plant_period_id ON inventory_plant(period_id);
CREATE INDEX idx_inventory_plant_product_id ON inventory_plant(product_id);
CREATE INDEX idx_inventory_plant_familia ON inventory_plant(familia);

-- =============================================================================
-- Fact Table 4: inventory_fiscal (Inventario Fiscal / IMMEX / Bonded Warehouse)
-- =============================================================================
-- Same IMI can appear multiple times with different widths

CREATE TABLE inventory_fiscal (
  id BIGSERIAL PRIMARY KEY,
  batch_id BIGINT NOT NULL REFERENCES upload_batches(id) ON DELETE CASCADE,
  period_id BIGINT NOT NULL REFERENCES dim_period(period_id),
  product_id BIGINT REFERENCES dim_product(product_id),

  -- Import permit identification
  imi TEXT NOT NULL,                  -- Import permit e.g., 'IM24-1807'
  material TEXT NOT NULL,

  -- Inventory amount
  existencia NUMERIC(12,2) NOT NULL,  -- Stock in kilograms
  unidad TEXT DEFAULT 'KGS',

  -- Classification
  familia TEXT,
  ancho TEXT,                         -- Zero-padded width
  proveedor TEXT,                     -- Supplier name

  created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE inventory_fiscal IS 'Bonded warehouse inventory from Inventario Fiscal/IMMEX Excel sheet';
COMMENT ON COLUMN inventory_fiscal.imi IS 'Import permit number (can repeat with different widths)';
COMMENT ON COLUMN inventory_fiscal.existencia IS 'Stock on hand in kilograms';
COMMENT ON COLUMN inventory_fiscal.proveedor IS 'Supplier/vendor name';

-- Indexes for inventory_fiscal
CREATE INDEX idx_inventory_fiscal_batch_id ON inventory_fiscal(batch_id);
CREATE INDEX idx_inventory_fiscal_period_id ON inventory_fiscal(period_id);
CREATE INDEX idx_inventory_fiscal_product_id ON inventory_fiscal(product_id);
CREATE INDEX idx_inventory_fiscal_imi ON inventory_fiscal(imi);
CREATE INDEX idx_inventory_fiscal_familia ON inventory_fiscal(familia);
