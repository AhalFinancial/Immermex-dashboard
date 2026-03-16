-- Seed Data for IMMERMEX Financial Dashboard
-- Purpose: Populate dim_period with months from 2018-2026 (108 months)

-- =============================================================================
-- Seed dim_period with all months from January 2018 through December 2026
-- =============================================================================
-- Spanish month names, 108 total periods

INSERT INTO dim_period (year, month, period_number, fiscal_year, period_name, is_current)
SELECT
  y.year,
  m.month,
  m.month AS period_number,
  y.year AS fiscal_year,
  CASE m.month
    WHEN 1 THEN 'Enero'
    WHEN 2 THEN 'Febrero'
    WHEN 3 THEN 'Marzo'
    WHEN 4 THEN 'Abril'
    WHEN 5 THEN 'Mayo'
    WHEN 6 THEN 'Junio'
    WHEN 7 THEN 'Julio'
    WHEN 8 THEN 'Agosto'
    WHEN 9 THEN 'Septiembre'
    WHEN 10 THEN 'Octubre'
    WHEN 11 THEN 'Noviembre'
    WHEN 12 THEN 'Diciembre'
  END || ' ' || y.year::TEXT AS period_name,
  FALSE AS is_current  -- Will be updated below
FROM
  generate_series(2018, 2026) AS y(year)
CROSS JOIN
  generate_series(1, 12) AS m(month)
ON CONFLICT (year, month) DO NOTHING;

-- Update the current period based on today's date
UPDATE dim_period
SET is_current = TRUE
WHERE year = EXTRACT(YEAR FROM CURRENT_DATE)
  AND month = EXTRACT(MONTH FROM CURRENT_DATE);
