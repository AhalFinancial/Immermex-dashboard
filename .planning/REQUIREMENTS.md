# Requirements: Immermex Financial Dashboard

**Defined:** 2026-03-15 (v1.0), 2026-03-22 (v1.1)
**Core Value:** El usuario puede subir su plantilla mensual y ver inmediatamente todas las métricas financieras del informe actual — con comparativas vs presupuesto y año anterior — sin tocar un Excel.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Data Ingestion

- [ ] **DATA-01**: User can upload monthly Excel template (4 sheets: Balanza, Ventas, Inv Planta, Inv Fiscal) via dashboard upload form
- [ ] **DATA-02**: System validates uploaded Excel (required sheets present, correct headers, valid data types, basic totals check)
- [ ] **DATA-03**: System parses and loads Excel data into granular Supabase tables (gl_trial_balance, sales_transactions, inventory_plant, inventory_fiscal)
- [ ] **DATA-04**: System detects upload period and handles re-uploads idempotently (version tracking, active_version flag, no duplicates)
- [ ] **DATA-05**: User can upload normalized budget file with scenario labels (Base/Optimista/Pesimista) into budget_metrics table
- [ ] **DATA-06**: System fetches FIX USD/MXN and relevant interest rates (TIIE, Cetes) automatically from Banxico SIE API
- [ ] **DATA-07**: System displays validation errors with clear, actionable messages when upload fails validation

### Catalogue & Mapping

- [ ] **CATL-01**: User can upload CSV seed file to populate chart of accounts mapping (cuenta_codigo → categoría financiera, subtipo, signo, flags)
- [ ] **CATL-02**: System auto-populates dimension tables (dim_customer, dim_product, dim_family) from uploaded data
- [ ] **CATL-03**: System detects and alerts when new GL accounts appear that are not mapped in dim_account_mapping

### Overview Dashboard

- [ ] **OVER-01**: User sees KPI cards with traffic light indicators for: Ventas TON, Ventas MXN, Utilidad Bruta, Margen Bruto %, Precio Promedio/kg, Liquidez, Razón de Endeudamiento, Inventario Total
- [ ] **OVER-02**: Each KPI shows variation vs selected budget scenario and vs prior year (delta absoluto + porcentaje)
- [ ] **OVER-03**: Dashboard generates automatic narrative insights (e.g., "volumen -37% vs presupuesto", "precio +13% vs presupuesto", "utilidad al 41% de la meta")
- [ ] **OVER-04**: User can select budget scenario (Base/Optimista/Pesimista) via global filter that updates all comparisons

### Sales & Results

- [ ] **SALE-01**: User can view sales in TON with Year-over-Year comparison (bar chart + table)
- [ ] **SALE-02**: User can view sales in MXN with Year-over-Year comparison (bar chart + table)
- [ ] **SALE-03**: User can view gross profit and gross margin % with YoY comparison
- [ ] **SALE-04**: User can view financial result (interest income/expense, exchange rate gains/losses) with YoY comparison
- [ ] **SALE-05**: User can view average price per kg with trend analysis
- [ ] **SALE-06**: User can view profitability indicators (operating margin, EBITDA margin, net margin) with trends

### Cash Flow

- [x] **CASH-01**: User can view historical cash flow derived from trial balance movements/variations
- [x] **CASH-02**: User can view liquidity metrics (razón circulante, prueba ácida, capital de trabajo)
- [x] **CASH-03**: User can view break-even analysis (fixed costs / contribution margin, current position vs break-even point)
- [x] **CASH-04**: User can view cash flow waterfall chart showing inflows/outflows bridging opening to closing cash

### Capital Structure

- [x] **CAPT-01**: User can view financial balance sheet mapped from trial balance (activo/pasivo/capital with proper account mapping)
- [x] **CAPT-02**: User can view liabilities detail breakdown (corto plazo, largo plazo, proveedores, deuda bancaria)
- [x] **CAPT-03**: User can view solvency indicators and historical trends (razón de endeudamiento, apalancamiento, cobertura de intereses)

### Inventory

- [x] **INVT-01**: User can view plant inventory summary from Inv Planta sheet (by family, by product, totals in KGS)
- [x] **INVT-02**: User can view fiscal/bonded warehouse inventory from Inv Fiscal sheet (by IMI, by supplier, totals in KGS)

### Charts & Visualization

- [x] **VIZ-01**: Dashboard displays bar charts comparing Real vs Presupuesto vs Prior Year for key metrics
- [x] **VIZ-02**: Dashboard displays cumulative monthly trend lines (YTD accumulation)
- [x] **VIZ-03**: Dashboard provides drill-down tables by client and product for sales and profitability data
- [ ] **VIZ-04**: Dashboard provides inline report-style presentation view that mirrors the format of the current monthly financial report

### Filters & Navigation

- [x] **FILT-01**: User can filter by period (month/year) and toggle between YTD and monthly views
- [x] **FILT-02**: User can filter by budget scenario (Base/Optimista/Pesimista) globally across all views
- [x] **FILT-03**: User can filter by client, product family, and product across sales and profitability views

## v1.1 Requirements

Requirements for milestone v1.1: Production & Macro Trends.

### Production Deployment

- [x] **DEPLOY-01**: App builds with standalone output and deploys to Railway with HTTPS
- [ ] **DEPLOY-02**: All environment variables (Supabase URL/key, Banxico/FRED keys) configured server-side in Railway
- [x] **DEPLOY-03**: Health check endpoint (/api/health) responds for Railway monitoring
- [ ] **DEPLOY-04**: Railway cron service deployed and populating external_data on schedule

### Macroeconomic Trends

- [ ] **MACRO-01**: User can view historical FIX USD/MXN trend as line chart
- [ ] **MACRO-02**: User can view historical Brent crude and Natural Gas trends as line charts
- [ ] **MACRO-03**: Charts use dual Y-axis when displaying FIX alongside commodity prices
- [ ] **MACRO-04**: User can select date range presets (30, 90, 365 days) for macro charts

### Report Integration

- [ ] **REPORT-01**: Macro trends section appears in /report page with current data
- [ ] **REPORT-02**: Print layout hides interactive elements and renders charts cleanly

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### GETTEL Integration

- **GTTL-01**: User can upload auxiliary GETTEL projection data
- **GTTL-02**: User can view projected GETTEL inventory flow

### Advanced Analytics

- **ADVN-01**: AI-powered variance commentary for board-ready narratives
- **ADVN-02**: PDF export of dashboard views for offline presentation
- **ADVN-03**: Context-sensitive help tooltips explaining each metric

### Data Management

- **DMGT-01**: User can edit chart of accounts mapping via UI (not just CSV seed)
- **DMGT-02**: User can upload auxiliary cash flow inputs when trial balance derivation is insufficient

## Out of Scope

| Feature | Reason |
|---------|--------|
| Multi-user auth / roles | Single user (owner/director), no need for access control |
| Mobile native app | Web responsive is sufficient, no native app |
| Real-time data / websockets | Data is monthly, no need for real-time updates |
| ERP integration / auto-import | Trigger is manual Excel upload, no ERP API available |
| Predictive ML models | Budget scenarios serve as forecast; no black-box predictions |
| Customizable dashboard layout | Opinionated fixed layout, not a BI builder |
| 10+ years of historical data | 3 years sufficient for YoY; archive older data |
| Pixel-perfect Excel replication | Dashboard should be better than Excel, not a copy (but report-style view preserves familiar format) |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

### v1.0 Requirements (Phases 1-10)

| Requirement | Phase | Status |
|-------------|-------|--------|
| DATA-01 | Phase 2 | Pending |
| DATA-02 | Phase 2 | Pending |
| DATA-03 | Phase 2 | Pending |
| DATA-04 | Phase 2 | Pending |
| DATA-05 | Phase 4 | Pending |
| DATA-06 | Phase 4 | Pending |
| DATA-07 | Phase 2 | Pending |
| CATL-01 | Phase 3 | Pending |
| CATL-02 | Phase 3 | Pending |
| CATL-03 | Phase 3 | Pending |
| OVER-01 | Phase 5 | Pending |
| OVER-02 | Phase 5 | Pending |
| OVER-03 | Phase 5 | Pending |
| OVER-04 | Phase 5 | Pending |
| SALE-01 | Phase 6 | Pending |
| SALE-02 | Phase 6 | Pending |
| SALE-03 | Phase 6 | Pending |
| SALE-04 | Phase 6 | Pending |
| SALE-05 | Phase 6 | Pending |
| SALE-06 | Phase 6 | Pending |
| CASH-01 | Phase 7 | Complete |
| CASH-02 | Phase 7 | Complete |
| CASH-03 | Phase 7 | Complete |
| CASH-04 | Phase 7 | Complete |
| CAPT-01 | Phase 8 | Complete |
| CAPT-02 | Phase 8 | Complete |
| CAPT-03 | Phase 8 | Complete |
| INVT-01 | Phase 9 | Complete |
| INVT-02 | Phase 9 | Complete |
| VIZ-01 | Phase 10 | Complete |
| VIZ-02 | Phase 10 | Complete |
| VIZ-03 | Phase 10 | Complete |
| VIZ-04 | Phase 10 | Pending |
| FILT-01 | Phase 10 | Complete |
| FILT-02 | Phase 10 | Complete |
| FILT-03 | Phase 10 | Complete |

### v1.1 Requirements (Phases 11-12)

| Requirement | Phase | Status |
|-------------|-------|--------|
| DEPLOY-01 | Phase 11 | Complete |
| DEPLOY-02 | Phase 11 | Pending |
| DEPLOY-03 | Phase 11 | Complete |
| DEPLOY-04 | Phase 11 | Pending |
| MACRO-01 | Phase 12 | Pending |
| MACRO-02 | Phase 12 | Pending |
| MACRO-03 | Phase 12 | Pending |
| MACRO-04 | Phase 12 | Pending |
| REPORT-01 | Phase 12 | Pending |
| REPORT-02 | Phase 12 | Pending |

**Coverage:**
- v1.0 requirements: 36 total (Phases 1-10)
  - Mapped: 36/36 (100%)
  - Complete: 13
  - Pending: 23
- v1.1 requirements: 10 total (Phases 11-12)
  - Mapped: 10/10 (100%)
  - Complete: 0
  - Pending: 10

---
*Requirements defined: 2026-03-15*
*v1.1 requirements added: 2026-03-22*
*Last updated: 2026-03-22 after v1.1 roadmap creation*
