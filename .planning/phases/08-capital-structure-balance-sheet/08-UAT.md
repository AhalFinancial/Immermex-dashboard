---
status: diagnosed
phase: 08-capital-structure-balance-sheet
source: [08-00-SUMMARY.md, 08-01-SUMMARY.md, 08-02-SUMMARY.md]
started: 2026-03-21T23:00:00Z
updated: 2026-03-21T23:30:00Z
---

## Current Test

[testing complete]

## Tests

### 1. Capital link in navigation
expected: The sidebar/navigation bar shows a "Capital" link between "Flujo" and "Catalogo". Clicking it navigates to /capital.
result: pass

### 2. Empty state when no data
expected: If no data has been uploaded for the selected period, the /capital page shows an empty state message like "No hay datos cargados" with a link to /upload.
result: issue-fixed
reported: "BalanceSheetTable crashes with TypeError: Cannot read properties of undefined (reading 'activoCirculante') at buildRows. Page crashes instead of showing empty state."
severity: blocker
fix: "253de52 — computeBalanceSheet now returns {current, priorYear} structure"
retest: pass

### 3. Solvency KPI strip at top
expected: When data exists for a period, the top of the /capital page shows 5 KPI cards: Razon de Endeudamiento, Apalancamiento, Cobertura de Intereses, Deuda/EBITDA, and Capital de Trabajo. Each card shows a numeric value, a traffic light indicator (green/yellow/red dot or badge), and a small sparkline showing the 12-month trend.
result: pass
note: "Apalancamiento and Deuda/EBITDA show zeros — likely account range mismatch with actual balanza data, not a UI bug"

### 4. Balance sheet table
expected: Below the KPIs, a "Balance General" section shows a financial table with two columns: Periodo Actual and Ano Anterior. Rows show hierarchy: ACTIVO (Circulante, Fijo), PASIVO (Corto Plazo, Largo Plazo), CAPITAL, with subtotals and a Total row. Values are formatted as currency (MXN).
result: pass
note: "Enhancement requests: add YoY column; expand sub-accounts (Efectivo, Cuentas por cobrar, Inventarios planta/fiscal/transito, Otros circulantes; Proveedores transito/fiscal/regulares, Acreedores diversos, Deuda financiera, Proveedores LP specific vendors; Capital social, Resultados acumulados, Resultados del ejercicio)"

### 5. Composition bars
expected: A "Composicion de Activos y Pasivos" section shows two horizontal stacked bars. The first bar shows Activo composition (Circulante vs Fijo). The second shows Pasivo+Capital composition (CP, LP, Capital). Hovering shows tooltip with absolute value and percentage.
result: pass

### 6. Liabilities detail table
expected: A "Detalle de Pasivos" section shows a flat table listing all liability accounts with columns: Cuenta (code), Nombre, Periodo Actual, Ano Anterior. Accounts are sorted by code.
result: issue
reported: "Aparecen cuentas en ceros lo cual imposibilita la visualizacion. Cuentas de totales deberian ir sombreadas para identificarlas."
severity: minor

### 7. Solvency trend chart
expected: A "Tendencia de Indicadores de Solvencia" section shows a 12-month line chart with multiple colored lines (one per solvency ratio) on the left Y-axis. Capital de Trabajo Neto appears on the right Y-axis in millions. A legend identifies each line.
result: pass

### 8. Period selector works
expected: The page has a period selector at the top. Changing the period reloads the data and all 5 sections update to reflect the selected month/year.
result: issue
reported: "Solo aparece febrero cuando hay info de varios meses."
severity: major

## Summary

total: 8
passed: 5
issues: 2
pending: 0
skipped: 0
blocked: 0

## Gaps

- truth: "If no data has been uploaded for the selected period, the /capital page shows an empty state message with a link to /upload"
  status: fixed
  reason: "User reported: BalanceSheetTable crashes with TypeError: Cannot read properties of undefined (reading 'activoCirculante') at buildRows. Page crashes instead of showing empty state."
  severity: blocker
  test: 2
  root_cause: "computeBalanceSheet returned flat object {activoCirculante, ...} cast as any, but BalanceSheetData type expects {current: BalanceSheetLineItems, priorYear: ...}. Components access data.current.activoCirculante which was undefined."
  artifacts:
    - path: "src/lib/capital/calculations.ts"
      issue: "Return structure mismatch — flat object instead of {current, priorYear} wrapper"
  missing:
    - "Wrap current period values in {current: {...}} object"
  fix_commit: "253de52"

- truth: "Liabilities detail table shows meaningful account list without clutter"
  status: fixed
  reason: "User reported: Aparecen cuentas en ceros lo cual imposibilita la visualizacion. Cuentas de totales deberian ir sombreadas para identificarlas."
  severity: minor
  test: 6
  root_cause: "data-fetching.ts included all accounts starting with '2' regardless of saldo_final. LiabilitiesDetail had no visual distinction for summary accounts."
  artifacts:
    - path: "src/lib/capital/data-fetching.ts"
      issue: "No zero-balance filter on liability accounts"
    - path: "src/app/capital/components/LiabilitiesDetail.tsx"
      issue: "No shading for summary/total accounts"
  missing:
    - "Filter saldo_final !== 0 when collecting liability codes"
    - "Add bg-slate shading for summary accounts (3-digit codes)"
  fix_commit: "a749099"

- truth: "Period selector shows all available months with uploaded data"
  status: failed
  reason: "User reported: Solo aparece febrero cuando hay info de varios meses."
  severity: major
  test: 8
  root_cause: "Shared fetchAvailablePeriods in src/lib/kpi/data-fetching.ts queries upload_batches with status='completed'. Likely only February batch has completed status, or batch_key format doesn't match regex for other months. Cross-page issue (not Phase 8 specific)."
  artifacts:
    - path: "src/lib/kpi/data-fetching.ts"
      issue: "fetchAvailablePeriods may filter out valid periods due to batch status or key format"
  missing:
    - "Verify upload_batches table data for all months"
  debug_session: ""
