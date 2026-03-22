---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: milestone
status: unknown
stopped_at: Completed 10-05-PLAN.md
last_updated: "2026-03-22T04:02:30.580Z"
progress:
  total_phases: 10
  completed_phases: 10
  total_plans: 30
  completed_plans: 31
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-03-15)

**Core value:** El usuario puede subir su plantilla mensual y ver inmediatamente todas las métricas financieras del informe actual — con comparativas vs presupuesto y año anterior — sin tocar un Excel.
**Current focus:** Phase 10 — visualization-filtering

## Current Position

Phase: 10 (visualization-filtering) — EXECUTING
Plan: 2 of 5

## Performance Metrics

**Velocity:**

- Total plans completed: 17
- Average duration: 9.88 minutes
- Total execution time: 2.95 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01 | 2 | 10 min | 5 min |
| 02 | 4 | 17.25 min | 4.3 min |
| 03 | 3 | 104.7 min | 34.9 min |
| 04 | 3 | 13 min | 4.3 min |
| 05 | 3 | 7 min | 2.3 min |
| 06 | 2 | 13 min | 6.5 min |

**Recent Trend:**

- Last 5 plans: 05-01 (4 min), 05-02 (3 min), 05-03 (N/A), 06-01 (5 min), 06-02 (8 min)
- Trend: Slight increase due to UI complexity (06-02 was 11 components + page)

| Phase 05 P02 | 3 min | 2 tasks | 7 files |
| Phase 06 P01 | 5 min | 2 tasks | 7 files |
| Phase 06 P02 | 8 min | 2 tasks | 11 files |
| Phase 07 P01 | 9 | 3 tasks | 10 files |
| Phase 07 P02 | 11 | 2 tasks | 7 files |
| Phase 08 P00 | 2 | 1 tasks | 2 files |
| Phase 08 P01 | 7 | 3 tasks | 4 files |
| Phase 08 P02 | 3 | 2 tasks | 7 files |
| Phase 09 P01 | 2 | 2 tasks | 3 files |
| Phase 09 P02 | 8 | 2 tasks | 11 files |
| Phase 10 P01 | 4 | 2 tasks | 12 files |
| Phase 10 P03 | 4 | 2 tasks | 11 files |
| Phase 10 P02 | 5 | 2 tasks | 4 files |
| Phase 10 P04 | 4 | 1 tasks | 6 files |
| Phase 10 P05 | 7 | 2 tasks | 15 files |

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

**From 06-02 (2026-03-17):**

- Section ordering follows LOCKED decision: Ventas TON, Ventas MXN, Precio/kg, Utilidad Bruta, Margenes, Resultado Financiero
- YTD view computes cumulative totals for absolute metrics (ventas_ton, ventas_mxn, gross_profit, financial_result) while keeping margins as period values
- ComparisonTable includes YTD Total row by default (shows aggregate deltas and percentages)
- Made selectors route-aware using usePathname() for reusability across /dashboard and /sales

**From 06-01 (2026-03-17):**

- Budget metric mapping for sales analysis: toneladas_vendidas (sales ton), ventas_mxn (revenue), utilidad_bruta (gross profit), precio_material (unit price)
- EBITDA computed as Operating Income (depreciation not tracked separately in chart of accounts)
- All sales queries use pagination helpers to handle Supabase 1000-row limit (full-year queries exceed limit)
- Chart colors centralized in CHART_COLORS constant (actual=blue, budget=green, prior_year=slate)
- Monthly P&L computed as delta between current and prior month cumulative YTD trial balance

**From 05-03 (2026-03-17):**

- Unit Economics replaces Precio Promedio/kg as 5th KPI card (3 sub-values: Precio/kg, Costo/kg, Utilidad/kg)
- Inventory card shows Planta + Fiscal breakdown in TON (converted from KGS)
- Monthly P&L computed as delta between current and prior month trial balance (TB is cumulative YTD)
- Costo/kg derived as Precio/kg minus Utilidad/kg for consistency
- Supabase queries must paginate in 1000-row pages (.range() does NOT override default limit)
- Account ranges: current assets 102-131, current liabilities 200, total liabilities 200-299
- Cross-segment parent detection: X00-000-000 is parent of X01..X99 accounts

**From 05-02 (2026-03-17):**

- Default scenario to 'Optimista' instead of 'Base' per user preference
- Use URL search params for selector state to enable server-side re-rendering and shareable URLs
- Implement direction-aware delta coloring (respects higher-is-better, lower-is-better, target-based semantics)
- Handle null Select values with early return guard for type safety

**From 05-01 (2026-03-16):**

- Use manufacturing-sector benchmarks as default traffic light thresholds (25% gross margin, 1.5 liquidity, 0.5 debt ratio)
- Support both budget-relative and absolute threshold KPIs in getTrafficLight function
- Implement target-based direction for inventory KPI (variance in both directions is bad)
- Exception-based insight generation: only yellow/red KPIs produce Spanish narratives
- Fetch prior year data conditionally (null if unavailable) for graceful handling of first-year operation

**From 04-03 (2026-03-17):**

- Use separate railway-cron/ directory for cron service with its own package.json (isolated from main app)
- Fetch last 7 days by default, support BACKFILL=true env var for 3-year initial load
- Exit with code 0 even on API failure to prevent Railway retry loops (graceful degradation)
- Use upsert with onConflict: 'series_id,date' for idempotent data insertion
- Display nothing in navbar when data unavailable (silent graceful degradation)
- Use Banxico DD/MM/YYYY date format and FRED YYYY-MM-DD format in fetch logic

**From 04-02 (2026-03-16):**

- Parse month headers to auto-detect budget year from Excel date values (not hardcoded to 2026)
- Query dim_period table and cache period_id lookups in Map for performance
- Use METRIC_MAP to normalize Spanish metric names to snake_case for database consistency
- Support any year columns in Meta Ventas sheet (not limited to 2026)
- Set customer_id to null in sales_targets (matching will be done by RPC or left null)

**From 03-03 (2026-03-16):**

- 3-segment account code format: AAA-BBB-CCC where 000 segments determine hierarchy level
- Level 1: 000-000-XXX (headers), Level 2: XXX-000-000, Level 3: XXX-YYY-000, Level 4: XXX-YYY-ZZZ
- Activo Circulante = accounts 102-119, Activo Fijo = accounts 120+ (hardcoded ranges)
- Pasivo level 2 accounts default to 000-000-200, user manually classifies as Corto/Largo Plazo via dropdown
- Synthetic parent accounts auto-created when intermediate parents missing from Balanza data
- Removed fact table linking UPDATEs from upsert_dimension_entities to avoid statement timeouts
- Paginated RPC fetching with .range() to bypass PostgREST 1000-row default limit

**From 03-02 (2026-03-16):**

- Upload pipeline automatically extracts and classifies accounts/customers/products/families during Excel upload
- Dimension extraction is additive and backward compatible - old uploads without dimension data still work
- Fuzzy match confirmation shown during preview before final load (user must resolve customer duplicates)
- User-confirmed merges filter out duplicate customers before upsert
- FuzzyMatchConfirm uses card-based layout with toggle buttons (no Select/Table shadcn dependencies)
- Mapping warning banner shows flagged account count with link to /catalog review page

**From 03-01 (2026-03-16):**

- Use fast-fuzzy with 85%/95% thresholds for customer deduplication (auto-match at 95%+, user confirmation at 85-95%)
- Product codes use exact matching (SKU codes must match precisely, no fuzzy logic)
- Accounts starting with digits 8/9/0 get LOW confidence and needsReview=true but are NOT blocked
- ONLY accounts with non-digit first characters are blocked (zero pattern match per user decision)
- User corrections are preserved via user_corrected flag - system never overwrites manual classifications
- Family derivation replicates Excel formula: find first digit position, use 4-digit group if position <=3, else 2-digit group

**From 02-04 (2026-03-16):**

- Use year-based grouping for upload history (newest first)
- Implement expandable rows for row count details
- Show both successful and failed uploads in history
- Hard delete with confirmation dialog (cascade removes fact rows)
- Format periods in Spanish (e.g., "Enero 2026")

**From 02-03 (2026-03-16):**

- Use 2-step Server Action flow: validateAndPreview returns parsed data, confirmAndLoad receives it back (stateless)
- Implement state machine for upload flow: idle → validating → preview → confirming → success/error
- Update database types to include RPC functions (load_batch_data, delete_batch_data, get_upload_history) and row_counts JSONB field

**From 02-01 (2026-03-16):**

- Install xlsx from CDN tarball (https://cdn.sheetjs.com/xlsx-latest/) to avoid stale npm v0.18.5 with CVEs
- Use position-based column mapping for all 4 Excel sheets (handles duplicate headers robustly)
- Implement all-or-nothing validation: if any sheet fails, entire workbook rejected
- Fixed shadcn/ui CSS initialization (removed invalid @imports and @apply directives)

**From 02-02 (2026-03-15):**

- Use FOR UPDATE row lock to prevent concurrent version increment race conditions
- Hard delete old batch on re-upload (CASCADE removes fact rows) rather than soft delete
- Store per-sheet row counts in JSONB for flexible history display
- Return JSONB from RPC functions for flexible API responses
- Use COALESCE for numeric conversions to handle null values gracefully

**From 01-02 (2026-03-15):**

- Use NUMERIC(18,2) for all monetary amounts (saldo_*, mxn, total, neto_descuento, impuesto)
- Use NUMERIC(12,2) for all weight/quantity columns (kgs, existencia)
- Store 2-digit year as 4-digit (ano column) in sales_transactions for clarity
- Keep producto field inconsistent in inventory_plant (stored as-is per user decision from research)
- Use relative imports for types/database.types.ts (at root, outside src/)
- Manual TypeScript type stub until Supabase local stack generates schema

**From 01-01 (2026-03-16):**

- Use BIGSERIAL for primary keys instead of UUID (simpler for internal app, better performance)
- Skip RLS (Row Level Security) for Phase 1 (single-user app, can add in Phase 3 if needed)
- Store parent and leaf accounts in same table with is_leaf flag (simpler than separate tables)
- Use adjacency list pattern for account hierarchy (4-level hierarchy is shallow enough)
- Extend dim_period to 2018-2026 to support Ventas 8-year history

**From PROJECT.md:**

- Next.js + Recharts for frontend (pending)
- Supabase as backend único (active - configured in 01-01)
- Railway for hosting (pending)
- Banxico API automática (pending)
- CSV seed para catálogo contable (pending)
- Plantilla sin fórmulas (pending)
- Carga idempotente con versionado (active - control tables created in 01-01)
- [Phase 05]: Default scenario to 'Optimista' instead of 'Base' per user preference
- [Phase 05]: Use URL search params for selector state to enable server-side re-rendering and shareable URLs
- [Phase 05]: Implement direction-aware delta coloring (respects higher-is-better, lower-is-better, target-based semantics)
- [Phase 07]: Indirect method for cash flow (TB provides balance sheet deltas, WC adjustments from TB)
- [Phase 07]: Prueba acida excludes inventory per D-07, COGS=variable/OpEx=fixed per D-09
- [Phase 07]: No budget comparison for cash flow (YoY only per D-04)
- [Phase 07]: Waterfall uses custom shape renderer for dynamic per-bar coloring
- [Phase 07]: Capital de Trabajo shows both MXN and ratio per D-08
- [Phase 07-03]: Financial statement table format for cash flow (month-by-month + yearly total)
- [Phase 07-03]: Stacked columns by activity type (operating/investing/financing) replace net bars
- [Phase 07-03]: 12-month rolling window for liquidity trend chart
- [Phase 07-03]: Full 12-month prior year data fetch for complete YoY comparison
- [Phase 07-03]: Removed YoY comparison table (superseded by financial statement table)
- [Phase 08]: Working capital uses Activo Circulante (102-119) excluding fixed assets for accurate NWC calculation
- [Phase 09]: STAGNANT_THRESHOLD set to 200mm per D-04 decision from 09-RESEARCH.md
- [Phase 09]: All KGS to TON conversions use centralized kgsToTon() function
- [Phase 09]: 4 KPI cards without traffic lights (Planta, Fiscal, Total, Estancado) with YoY deltas per D-01 through D-03
- [Phase 09]: Global filter bar filters both plant and fiscal sections simultaneously via client-side state per D-15
- [Phase 09]: Expandable familia rows with chevron at START (not click-anywhere) per D-19, collapsed by default
- [Phase 10]: Cash cycle uses YTD totals for annual revenue/COGS (not annualized)
- [Phase 10]: Cash Flow and Inventory pages show only Real vs PY (no budget per D-02/D-03)
- [Phase 10]: Split sales page into /sales (volume) and /profitability (margins) per D-10
- [Phase 10]: P&L table with direction-aware variance coloring (revenue higher=green, costs lower=green) per D-11
- [Phase 10]: Use medida field as ancho (width measurement) - normalized to XXXmm format
- [Phase 10]: Table-based heatmap instead of ScatterChart for better grid alignment and reliability
- [Phase 10-05]: Cash conversion cycle uses YTD totals and YTD days for accurate daily rates
- [Phase 10-05]: Balance sheet shows sub-account detail with indentation and account codes

### Pending Todos

None yet.

### Blockers/Concerns

**Phase 3 production notes:**

- Migration 00006 must be applied manually via Supabase Dashboard SQL Editor (CLI can't link to project)
- Fact table linking (UPDATE statements joining facts to dimensions) was removed to avoid statement timeouts - this means dim_customer_id, dim_product_id etc. in fact tables may not be populated
- This should be addressed in a future phase (possibly Phase 4 or 5) with background jobs or triggers

**General:**

- Manufacturing-specific ratio definitions may differ from general formulas (validate during Phase 5)
- Production data volume for performance testing unknown (address in Phase 10)

## Session Continuity

Last session: 2026-03-22T04:02:30.574Z
Stopped at: Completed 10-05-PLAN.md
Next action: Plan or discuss Phase 8 (Capital Structure & Balance Sheet)
Resume file: None

## Phase Completion Notes

### Phase 1 (Foundation & Database Schema)

Complete with all 2 plans executed. Database infrastructure with versioned control tables and granular storage for all financial data types.

### Phase 2 (Excel ETL Pipeline)

Complete with all 4 plans executed. Production-ready Excel ETL pipeline with multi-sheet validation, period detection, versioning, batch loading, and full upload lifecycle management.

### Phase 3 (Chart of Accounts & Catalogue)

Complete with all 3 plans executed:

- 03-01: Backend mapping libraries and database migration
- 03-02: Upload pipeline integration with dimension extraction
- 03-03: Catalog UI with tree/table views, inline editing, and extensive production debugging

The account classification system handles the company's specific 3-segment code format (AAA-BBB-CCC), auto-creates synthetic parent accounts, hardcodes Activo Circulante/Fijo ranges, and provides manual Pasivo subcategory classification. User verified the complete flow works end-to-end.

### Phase 4 (Budget & External Data)

Complete with all 3 plans executed:

- 04-01: Database migrations for budget tables and external data storage with get_latest_external_data RPC
- 04-02: Budget loading script parsing Excel sheets (Presupuesto, Meta Ventas) and storing in budget_balanza and sales_targets
- 04-03: Railway cron service for Banxico FIX USD/MXN and FRED Brent/Gas fetching with navbar indicators

Budget data can now be uploaded via script, and external data (exchange rates, commodity prices) is automatically fetched and displayed in navbar. Graceful degradation throughout (exit 0 on failure, show nothing in UI when unavailable). Railway deployment pending user setup.

### Phase 5 (Overview Dashboard)

Complete with all 3 plans executed:

- 05-01: KPI calculation engine (types, thresholds, calculations, data fetching, insights)
- 05-02: Dashboard UI (KPI cards, grid layout, period/scenario/view selectors, insights section)
- 05-03: Visual verification — user approved after extensive iterative bug fixing

Key fixes during verification: paginated Supabase queries (1000-row limit), monthly P&L delta from cumulative YTD trial balance, cross-segment parent detection in sumAccountRange, Unit Economics card replacing Precio Promedio/kg, inventory split into Planta/Fiscal in TON. Historical balanza data loaded (2023-2026, 66K rows) enabling YoY comparisons.

### Phase 6 (Sales & Profitability Analysis)

Complete with all 2 plans executed. Sales metrics in TON/MXN with margin analysis, comparison tables, and YTD views.

### Phase 7 (Cash Flow & Liquidity)

Complete with 3 plans executed (2 planned + 1 ad-hoc enhancement):

- 07-01: Data layer — cash flow calculations (indirect method), liquidity metrics, break-even analysis, account ranges
- 07-02: UI — waterfall chart, monthly bars, liquidity cards with sparklines, break-even gauge
- 07-03: Ad-hoc enhancements — financial statement table (month-by-month), stacked bars by activity type, 12-month rolling liquidity, full prior year data, removed redundant YoY table

CashFlowPageData now includes cashFlowSeries and priorYearCashFlowSeries for detailed breakdown. LiquiditySeriesPoint extended with year/label for rolling window display.
