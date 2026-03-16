-- Migration: Create dimension tables
-- Purpose: Dimension tables for star schema - period, accounts, products, customers, families

-- dim_period: Calendar/fiscal period dimension
-- Covers 2018-2026 to support Ventas historical data (8 years) + current year
-- Fiscal year matches calendar year (January = period 1)
CREATE TABLE dim_period (
  period_id BIGSERIAL PRIMARY KEY,
  year INTEGER NOT NULL,
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  period_number INTEGER NOT NULL,       -- Same as month (fiscal = calendar)
  fiscal_year INTEGER NOT NULL,         -- Same as year (fiscal = calendar)
  period_name TEXT NOT NULL,            -- e.g., 'Enero 2024'
  is_current BOOLEAN DEFAULT FALSE,
  UNIQUE(year, month)
);

CREATE INDEX idx_dim_period_year_month ON dim_period(year, month);

COMMENT ON TABLE dim_period IS 'Period dimension covering 2018-2026 for monthly periods (fiscal year = calendar year)';
COMMENT ON COLUMN dim_period.period_number IS 'Period within fiscal year (1-12, same as month since fiscal = calendar)';
COMMENT ON COLUMN dim_period.is_current IS 'TRUE for current active period';

-- dim_account: Chart of accounts with 4-level adjacency list hierarchy
-- Populated via CSV seed (Phase 3) or during Balanza import
-- Hierarchy: Category > Subcategory > Sub-sub > Account
CREATE TABLE dim_account (
  account_id BIGSERIAL PRIMARY KEY,
  cuenta_codigo TEXT NOT NULL UNIQUE,    -- '102-008-001' (3-segment dash format)
  nombre TEXT NOT NULL,
  parent_codigo TEXT,                    -- NULL for top-level categories
  level INTEGER NOT NULL CHECK (level BETWEEN 1 AND 4),
  account_type TEXT,                     -- 'Activo', 'Pasivo', 'Capital', 'Ingreso', 'Gasto', 'Costo'
  is_leaf BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  FOREIGN KEY (parent_codigo) REFERENCES dim_account(cuenta_codigo) ON DELETE SET NULL
);

CREATE INDEX idx_dim_account_parent ON dim_account(parent_codigo);
CREATE INDEX idx_dim_account_level ON dim_account(level);
CREATE INDEX idx_dim_account_type ON dim_account(account_type);

COMMENT ON TABLE dim_account IS 'Chart of accounts with 4-level hierarchy using adjacency list pattern';
COMMENT ON COLUMN dim_account.cuenta_codigo IS 'Account code in 3-segment dash format (e.g., 102-008-001)';
COMMENT ON COLUMN dim_account.parent_codigo IS 'Self-referencing FK to parent account code for hierarchy traversal';
COMMENT ON COLUMN dim_account.level IS 'Hierarchy level: 1=Category, 2=Subcategory, 3=Sub-sub, 4=Account';
COMMENT ON COLUMN dim_account.is_leaf IS 'FALSE for parent/summary rows, TRUE for leaf accounts';

-- dim_family: Product family codes (consistent across Ventas, Inv Planta, Inv Fiscal)
CREATE TABLE dim_family (
  family_id BIGSERIAL PRIMARY KEY,
  familia_codigo TEXT NOT NULL UNIQUE,   -- e.g., 'RBS0020'
  descripcion TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE dim_family IS 'Product family dimension - familia codes used across all inventory and sales sheets';
COMMENT ON COLUMN dim_family.familia_codigo IS 'Family code (e.g., RBS0020) - consistent across Ventas, Inv Planta, Inv Fiscal';

-- dim_customer: Customer dimension (populated from Ventas during import)
CREATE TABLE dim_customer (
  customer_id BIGSERIAL PRIMARY KEY,
  nombre_cliente TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE dim_customer IS 'Customer dimension - populated dynamically from Ventas sheet during import';

-- dim_product: Product dimension (populated from Ventas/Inv during import)
CREATE TABLE dim_product (
  product_id BIGSERIAL PRIMARY KEY,
  codigo TEXT NOT NULL UNIQUE,           -- Product/SKU code
  nombre_producto TEXT,
  micrage TEXT,                           -- Zero-padded e.g., '0020'
  medida TEXT,                            -- Zero-padded width e.g., '0310'
  family_id BIGINT REFERENCES dim_family(family_id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_dim_product_family ON dim_product(family_id);
CREATE INDEX idx_dim_product_codigo ON dim_product(codigo);

COMMENT ON TABLE dim_product IS 'Product dimension - populated dynamically from Ventas/Inventory sheets during import';
COMMENT ON COLUMN dim_product.codigo IS 'Product/SKU code - unique identifier across all sheets';
COMMENT ON COLUMN dim_product.micrage IS 'Micrage value (zero-padded, e.g., 0020)';
COMMENT ON COLUMN dim_product.medida IS 'Width measurement (zero-padded, e.g., 0310)';
