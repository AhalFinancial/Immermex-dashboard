---
status: testing
phase: 07-cash-flow-liquidity
source: [07-01-SUMMARY.md, 07-02-SUMMARY.md, 07-03-SUMMARY.md]
started: 2026-03-21T12:00:00Z
updated: 2026-03-21T18:00:00Z
---

## Current Test

number: 1
name: Navigation link to /cashflow
expected: |
  Navbar shows "Flujo" link between "Ventas" and "Catalogo". Clicking it navigates to /cashflow page.
awaiting: user response

## Tests

### 1. Navigation link to /cashflow
expected: Navbar shows "Flujo" link between "Ventas" and "Catalogo". Clicking it navigates to /cashflow page.
result: [pending]

### 2. KPI Summary Strip (4 cards)
expected: Top of /cashflow page shows 4 cards in a row: "Flujo Neto" (currency), "Razon Circulante" (ratio to 2 decimals), "Prueba Acida" (ratio to 2 decimals), "Capital de Trabajo" (currency value AND ratio percentage below it).
result: [pending]

### 3. Category Waterfall Chart
expected: Section titled "Flujo de Efectivo del Mes" shows a waterfall bar chart. Green bars for inflows, red bars for outflows, blue bar for net total. Spanish labels on X-axis (Utilidad Neta, Cuentas por Cobrar, etc.). Below the chart, a summary row shows Operating, Investing, Financing, Net values.
result: [pending]

### 4. Monthly Cash Flow Stacked Bars
expected: Section titled "Flujo de Efectivo Mensual" shows stacked bar chart with three components per month: Operacion (blue), Inversion (amber), Financiamiento (violet). Prior year shown alongside with lighter color variants. X-axis shows 3-letter Spanish month abbreviations (all 12 visible). A zero reference line is present. NO budget bars.
result: [pending]

### 5. Monthly Cash Flow KPI Cards
expected: Above the stacked bar chart, 4 KPI cards show current month values: Flujo Neto, Operacion, Inversion, Financiamiento. Negative values shown in red.
result: [pending]

### 6. Cash Flow Financial Statement Table
expected: Below the stacked bar chart, a table titled "Estado de Flujo de Efectivo [year]" shows financial statement format. Rows: Actividades de Operacion (Utilidad Neta, Cuentas por Cobrar, Inventario, Cuentas por Pagar, subtotal), Actividades de Inversion (Activos Fijos, subtotal), Actividades de Financiamiento (Deuda, subtotal), Flujo Neto de Efectivo. Columns: 12 months + Total. Values in miles MXN. Subtotal rows have light shading, total row has darker shading. Negative values in red. No + sign on positives.
result: [pending]

### 7. Liquidity Cards with Sparklines
expected: Section titled "Metricas de Liquidez" shows 3 cards: Razon Circulante, Prueba Acida, Capital de Trabajo. Each card has an inline mini sparkline chart next to the value. Capital de Trabajo card shows both MXN value and percentage ratio.
result: [pending]

### 8. Liquidity Trend Chart (12-month rolling)
expected: Below the 3 liquidity cards, a full-width line chart shows 12-month rolling trend. X-axis labels show month abbreviation + 2-digit year (e.g., "Abr 25", "May 25"). Two lines for Razon Circulante and Prueba Acida (left Y-axis), and Capital de Trabajo on right Y-axis. Legend shows all three metrics. Window covers prior year months after current month through current year current month.
result: [pending]

### 9. Break-Even Gauge
expected: Section titled "Punto de Equilibrio" shows a radial/arc gauge on the left side. Gauge is green if actual revenue is above break-even point, red if below. Center of gauge shows actual revenue (large) and break-even threshold (small "PE:" label).
result: [pending]

### 10. Break-Even Metrics
expected: Right side of break-even section shows 5 stacked metric cards: Punto de Equilibrio (MXN), Punto de Equilibrio (TON), Margen de Contribucion (%), Costos Fijos ($), Costos Variables ($). NO margin of safety percentage shown.
result: [pending]

### 11. Period Selector
expected: Period selector at top of page allows changing the period. Selecting a different period reloads the page with updated data across all sections.
result: [pending]

### 12. Prior Year Data (full 12 months)
expected: Stacked bar chart shows prior year data for all 12 months (not limited to months up to current selected month). Prior year bars appear alongside current year bars in lighter colors.
result: [pending]

### 13. Empty State
expected: If no data is loaded (no periods available), page shows "No hay datos cargados" with a message about "flujo de efectivo" and a link to /upload.
result: [pending]

## Summary

total: 13
passed: 0
issues: 0
pending: 13
skipped: 0
blocked: 0

## Gaps

[none yet]
