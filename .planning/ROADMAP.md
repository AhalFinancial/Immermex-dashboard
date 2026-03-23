# Roadmap: Immermex Financial Dashboard

## Overview

This roadmap transforms Immermex's monthly Excel reporting into an automated financial dashboard. The journey begins with building a robust data foundation (Phases 1-2), establishing the semantic layer for financial interpretation (Phases 3-4), then delivering user-facing dashboards incrementally (Phases 5-9), and finally enhancing with advanced visualizations and filtering (Phase 10). Each phase delivers a coherent, testable capability that builds toward replacing the Excel-based reporting workflow with an integrated web dashboard showing KPIs, budget comparisons, and year-over-year trends.

**Milestone v1.1 (Phases 11-12):** Deploy the application to production on Railway and add macroeconomic trend visualization to provide external context for business performance analysis.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

### Milestone v1.0: Core Dashboard

- [ ] **Phase 1: Foundation & Database Schema** - Supabase project setup and core database structure
- [ ] **Phase 2: Excel ETL Pipeline** - Upload, parse, validate, and load 4-sheet Excel template
- [ ] **Phase 3: Chart of Accounts & Catalogue** - Semantic mapping layer for financial categorization
- [ ] **Phase 4: Budget & External Data** - Budget scenarios and Banxico API integration
- [ ] **Phase 5: Overview Dashboard** - Executive KPI view with traffic lights and comparisons
- [ ] **Phase 6: Sales & Profitability Analysis** - Sales metrics in TON/MXN with margin analysis
- [ ] **Phase 7: Cash Flow & Liquidity** - Cash flow visualization and liquidity metrics
- [ ] **Phase 8: Capital Structure & Balance Sheet** - Financial position and solvency indicators
- [ ] **Phase 9: Inventory Management** - Plant and fiscal inventory tracking
- [x] **Phase 10: Visualization & Filtering** - Advanced charts and cross-dashboard filtering (completed 2026-03-22)

### Milestone v1.1: Production & Macro Trends

- [ ] **Phase 11: Railway Production Deployment** - Deploy to Railway with environment config and health monitoring
- [ ] **Phase 12: Macro Trend Visualization** - Historical FIX/Brent/Gas charts with dual-axis and print layout

## Phase Details

### Phase 1: Foundation & Database Schema
**Goal**: Database infrastructure exists with versioned control tables and granular storage for all financial data types
**Depends on**: Nothing (first phase)
**Requirements**: None directly (enables all other requirements)
**Success Criteria** (what must be TRUE):
  1. Supabase project is provisioned and connected to Next.js application
  2. Database schema includes control tables (upload_batches, uploaded_files, upload_validation_errors)
  3. Database schema includes granular tables (gl_trial_balance, sales_transactions, inventory_plant, inventory_fiscal)
  4. Database schema includes dimension tables (dim_period, dim_account, dim_customer, dim_product, dim_family)
  5. User can run test queries against all tables to verify structure
**Plans**: 2 plans

Plans:
- [ ] 01-01-PLAN.md -- Scaffold Next.js + Supabase, create control and dimension table migrations
- [ ] 01-02-PLAN.md -- Create fact table migrations, seed dim_period, set up Supabase client and TypeScript types

### Phase 2: Excel ETL Pipeline
**Goal**: User can upload monthly Excel template and system loads validated data into granular tables with version tracking
**Depends on**: Phase 1
**Requirements**: DATA-01, DATA-02, DATA-03, DATA-04, DATA-07
**Success Criteria** (what must be TRUE):
  1. User can upload 4-sheet Excel file (Balanza, Ventas, Inv Planta, Inv Fiscal) via dashboard form
  2. System validates uploaded file and displays clear error messages when validation fails (missing sheets, wrong headers, invalid data types)
  3. System parses all 4 sheets and loads data into respective tables (gl_trial_balance, sales_transactions, inventory_plant, inventory_fiscal)
  4. System detects upload period automatically and assigns unique batch_id with version tracking
  5. User can re-upload same period and system replaces old version without creating duplicates
  6. User can see upload history showing all batches with status (processing/completed/failed)
**Plans**: 4 plans

Plans:
- [ ] 02-01-PLAN.md -- Install dependencies, Excel parsing library with Zod validation, period detection
- [ ] 02-02-PLAN.md -- PostgreSQL RPC functions for transactional batch loading and versioning schema changes
- [ ] 02-03-PLAN.md -- Upload page with Server Action, drag-drop UI, period confirmation, validation errors, summary
- [ ] 02-04-PLAN.md -- Upload history page with expandable rows, delete action, and end-to-end verification

### Phase 3: Chart of Accounts & Catalogue
**Goal**: Financial data can be correctly categorized using chart of accounts mapping and unmapped accounts are detected automatically
**Depends on**: Phase 2
**Requirements**: CATL-01, CATL-02, CATL-03
**Success Criteria** (what must be TRUE):
  1. System automatically classifies Balanza accounts into financial categories (Activo/Pasivo/Capital/Ingreso/Costo/Gasto) during Excel upload using Mexican COA digit conventions (no CSV upload — accounts extracted directly from Balanza sheet data per user decision)
  2. System auto-populates dimension tables (dim_customer, dim_product, dim_family) from uploaded Excel data
  3. System detects accounts with zero pattern match (non-digit first character) and blocks upload with clear error listing unrecognizable accounts
  4. Accounts with low-confidence mappings (e.g., starting with 8/9/0) proceed with warning banner, not block (per user decision: upload blocks only on zero pattern match)
  5. User can review and correct account classifications in Catalog page with tree and table views, inline editing, and flagged account filtering
**Plans**: 3 plans

Plans:
- [ ] 03-01-PLAN.md -- Backend mapping libraries (account classifier, fuzzy matcher, family deriver) and DB migration with classification RPCs
- [ ] 03-02-PLAN.md -- Extend upload pipeline with account classification, dimension extraction, fuzzy match confirmation, and warning banner
- [ ] 03-03-PLAN.md -- Catalog page with tree/table dual view, inline editing, flagged account filtering, and navigation

### Phase 4: Budget & External Data
**Goal**: Budget scenarios are loaded and exchange rates are fetched automatically to enable comparison views
**Depends on**: Phase 3
**Requirements**: DATA-05, DATA-06
**Success Criteria** (what must be TRUE):
  1. User can upload normalized budget file with scenario labels (Base/Optimista/Pesimista)
  2. System loads budget data into budget_metrics table with proper scenario tagging
  3. System fetches FIX USD/MXN exchange rate automatically from Banxico SIE API
  4. System fetches relevant interest rates (TIIE, Cetes) from Banxico SIE API
  5. User can view fetched exchange rates and see daily FIX values for current month
  6. System caches Banxico data with 24-hour TTL to avoid excessive API calls
**Plans**: 3 plans

Plans:
- [ ] 04-01-PLAN.md -- Database migrations for budget_metrics, sales_targets, external_data tables and RPC functions
- [ ] 04-02-PLAN.md -- Budget loading CLI script with Commander.js and Excel parser for scenario sheets + Meta Ventas
- [ ] 04-03-PLAN.md -- Railway cron service for Banxico/FRED API fetching and navbar header indicators

### Phase 5: Overview Dashboard
**Goal**: User sees executive KPI overview with traffic lights, budget comparisons, and automated insights
**Depends on**: Phase 4
**Requirements**: OVER-01, OVER-02, OVER-03, OVER-04
**Success Criteria** (what must be TRUE):
  1. User sees KPI cards showing: Ventas TON, Ventas MXN, Utilidad Bruta, Margen Bruto %, Precio Promedio/kg, Liquidez, Razon de Endeudamiento, Inventario Total
  2. Each KPI displays traffic light indicator (green/yellow/red based on thresholds)
  3. Each KPI shows variation vs selected budget scenario (delta absoluto + porcentaje)
  4. Each KPI shows variation vs prior year same period (delta absoluto + porcentaje)
  5. Dashboard generates automatic narrative insights (e.g., "volumen -37% vs presupuesto")
  6. User can select budget scenario (Base/Optimista/Pesimista) via dropdown and all KPIs update
**Plans**: 3 plans

Plans:
- [ ] 05-01-PLAN.md -- KPI calculation engine: types, thresholds, calculations, data fetching, narrative insights
- [ ] 05-02-PLAN.md -- Dashboard UI: KPI cards, grid layout, period/scenario selectors, insights section, nav link
- [ ] 05-03-PLAN.md -- Visual and functional verification checkpoint

### Phase 6: Sales & Profitability Analysis
**Goal**: User can analyze sales performance in TON and MXN with profitability metrics and pricing trends
**Depends on**: Phase 5
**Requirements**: SALE-01, SALE-02, SALE-03, SALE-04, SALE-05, SALE-06
**Success Criteria** (what must be TRUE):
  1. User can view sales in TON with Year-over-Year comparison (bar chart + table)
  2. User can view sales in MXN with Year-over-Year comparison (bar chart + table)
  3. User can view gross profit and gross margin % with YoY comparison
  4. User can view financial result (interest income/expense, FX gains/losses) with YoY comparison
  5. User can view average price per kg with monthly trend line
  6. User can view profitability indicators (operating margin, EBITDA margin, net margin) with trend analysis
**Plans**: 3 plans

Plans:
- [x] 06-01-PLAN.md -- Install Recharts/date-fns, create data layer (types, time-series fetching, monthly P&L calculations, chart utilities)
- [x] 06-02-PLAN.md -- Sales page UI with all chart sections, comparison tables, KPI summary, Top N tables, nav link
- [x] 06-03-PLAN.md -- Visual and functional verification checkpoint

### Phase 7: Cash Flow & Liquidity
**Goal**: User can view cash flow analysis with waterfall visualization and liquidity metrics
**Depends on**: Phase 5
**Requirements**: CASH-01, CASH-02, CASH-03, CASH-04
**Success Criteria** (what must be TRUE):
  1. User can view historical cash flow derived from trial balance movements
  2. User can view liquidity metrics (razon circulante, prueba acida, capital de trabajo)
  3. User can view break-even analysis showing fixed costs / contribution margin
  4. User sees current position vs break-even point with visual indicator
  5. User can view cash flow waterfall chart showing inflows/outflows from opening to closing cash
**Plans**: 2 plans

Plans:
- [x] 07-01-PLAN.md -- Install Vitest, create data layer (types, account ranges, cash flow/liquidity/break-even calculations, data fetching) with unit tests
- [x] 07-02-PLAN.md -- Cash flow page UI with KPI summary, waterfall chart, monthly bars, liquidity cards with sparklines, break-even gauge, nav link

### Phase 8: Capital Structure & Balance Sheet
**Goal**: User can view financial balance sheet and solvency analysis with historical trends
**Depends on**: Phase 5
**Requirements**: CAPT-01, CAPT-02, CAPT-03
**Success Criteria** (what must be TRUE):
  1. User can view financial balance sheet mapped from trial balance (Activo/Pasivo/Capital)
  2. Balance sheet displays proper account categorization from chart of accounts mapping
  3. User can view liabilities detail breakdown (corto plazo, largo plazo, proveedores, deuda bancaria)
  4. User can view solvency indicators (razon de endeudamiento, apalancamiento, cobertura de intereses)
  5. User can see historical trend charts for solvency indicators showing 12-month progression
**Plans**: 3 plans

Plans:
- [x] 08-00-PLAN.md -- Wave 0: test stubs and fixtures for balance sheet/solvency calculations (Nyquist compliance)
- [x] 08-01-PLAN.md -- Data layer: types, account ranges, balance sheet/solvency calculations (TDD against Wave 0 tests), paginated data fetching
- [x] 08-02-PLAN.md -- Capital page UI: solvency KPI strip, balance sheet table, composition bars, liabilities detail, solvency trend chart, nav link

### Phase 9: Inventory Management
**Goal**: User can view current inventory levels in plant and fiscal warehouse with breakdowns by family and product
**Depends on**: Phase 5
**Requirements**: INVT-01, INVT-02
**Success Criteria** (what must be TRUE):
  1. User can view plant inventory summary from Inv Planta sheet (by family, by product, totals in KGS)
  2. User can view fiscal/bonded warehouse inventory from Inv Fiscal sheet (by IMI, by supplier, totals in KGS)
  3. User sees total inventory value combining plant and fiscal inventory
  4. User can drill down into inventory by product family to see detail rows
**Plans**: 2 plans

Plans:
- [x] 09-01-PLAN.md -- Data layer: types, calculations (grouping, filtering, stagnant detection), paginated data fetching
- [x] 09-02-PLAN.md -- Inventory page UI: KPI strip, filter bar, plant section (donut + expandable table), fiscal section (donut + expandable table), nav link

### Phase 10: Visualization & Filtering
**Goal**: Advanced charting and cross-dashboard filtering enable deep analysis across all views
**Depends on**: Phases 6, 7, 8, 9
**Requirements**: VIZ-01, VIZ-02, VIZ-03, VIZ-04, FILT-01, FILT-02, FILT-03
**Success Criteria** (what must be TRUE):
  1. All metric dashboards display bar charts comparing Real vs Presupuesto vs Prior Year
  2. All metric dashboards display cumulative monthly trend lines (YTD accumulation)
  3. User can drill down into sales and profitability tables by client and product
  4. User can view inline report-style presentation mirroring current monthly financial report format
  5. User can filter by period (month/year selector) across all dashboard views
  6. User can toggle between YTD and monthly views globally
  7. User can filter by budget scenario (Base/Optimista/Pesimista) affecting all comparisons
  8. User can filter sales/profitability views by client, product family, and product
**Plans**: 5 plans

Plans:
- [x] 10-01-PLAN.md -- Shared infrastructure: sidebar nav, shadcn components (popover/checkbox/tabs), ComboChart, multi-select filters, cascading logic, extended formatters
- [x] 10-02-PLAN.md -- Page restructuring: split Sales into Sales + Profitability, P&L table, entity filter bar, ComboChart integration
- [x] 10-03-PLAN.md -- Dashboard enhancements: comparison bars on Cash Flow/Capital/Inventory, cash conversion cycle waterfall
- [x] 10-04-PLAN.md -- Sales analysis tool: 3 pre-built chart views (client monthly, family monthly, heatmap) at bottom of Sales page
- [x] 10-05-PLAN.md -- Report page: /report with 4 sections (Resultados, Flujo, Capital, Inventario), print CSS, visual verification

### Phase 11: Railway Production Deployment
**Goal**: Application is deployed to production on Railway with HTTPS access and scheduled external data updates
**Depends on**: Phase 10
**Requirements**: DEPLOY-01, DEPLOY-02, DEPLOY-03, DEPLOY-04
**Success Criteria** (what must be TRUE):
  1. Dashboard builds successfully with Next.js standalone output (minimal production bundle)
  2. Application deploys to Railway with automatic HTTPS domain generation
  3. All environment variables (Supabase URL/key, Banxico/FRED API keys) configured server-side in Railway
  4. Health check endpoint (/api/health) responds successfully for Railway monitoring
  5. Railway cron service deployed and running on schedule (daily external data fetch)
  6. User can access dashboard via public Railway URL with full functionality
  7. External data table (external_data) populated with FIX/Brent/Gas historical data from cron service
**Plans**: 2 plans

Plans:
- [ ] 11-01-PLAN.md -- Configure standalone output mode, update start script, create /api/health endpoint
- [ ] 11-02-PLAN.md -- Apply migration, deploy web + cron services to Railway, configure env vars, verify external data

### Phase 12: Macro Trend Visualization
**Goal**: User can view macroeconomic trends (FIX USD/MXN, Brent crude, Natural Gas) in dashboard and printable report
**Depends on**: Phase 11
**Requirements**: MACRO-01, MACRO-02, MACRO-03, MACRO-04, REPORT-01, REPORT-02
**Success Criteria** (what must be TRUE):
  1. User can view historical FIX USD/MXN trend as line chart on dashboard
  2. User can view historical Brent crude oil trend as line chart on dashboard
  3. User can view historical Natural Gas trend as line chart on dashboard
  4. Charts display dual Y-axis when showing FIX (MXN scale) alongside commodity prices (USD scale)
  5. User can select date range presets (30, 90, 365 days) to filter macro charts
  6. Macro trends section appears in /report page with current data
  7. Print layout hides interactive elements (date range selector) and renders charts cleanly
  8. Charts are responsive and display correctly across device sizes
**Plans**: TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7 -> 8 -> 9 -> 10 -> 11 -> 12

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation & Database Schema | 0/2 | Planning complete | - |
| 2. Excel ETL Pipeline | 0/0 | Not started | - |
| 3. Chart of Accounts & Catalogue | 0/3 | Planning complete | - |
| 4. Budget & External Data | 0/0 | Not started | - |
| 5. Overview Dashboard | 0/0 | Not started | - |
| 6. Sales & Profitability Analysis | 0/0 | Not started | - |
| 7. Cash Flow & Liquidity | 1/2 | In Progress|  |
| 8. Capital Structure & Balance Sheet | 0/3 | Planning complete | - |
| 9. Inventory Management | 0/2 | Planning complete | - |
| 10. Visualization & Filtering | 5/5 | Complete    | 2026-03-22 |
| 11. Railway Production Deployment | 0/2 | Planning complete | - |
| 12. Macro Trend Visualization | 0/0 | Not started | - |
