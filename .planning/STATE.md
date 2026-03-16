# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-03-15)

**Core value:** El usuario puede subir su plantilla mensual y ver inmediatamente todas las métricas financieras del informe actual — con comparativas vs presupuesto y año anterior — sin tocar un Excel.
**Current focus:** Phase 3 - Chart of Accounts & Catalogue

## Current Position

Phase: 3 of 10 (Chart of Accounts & Catalogue)
Plan: 3 of 3 in current phase
Status: In Progress
Last activity: 2026-03-16 — Completed plan 03-02 (Upload Pipeline Integration)

Progress: [████░░░░░░] 47%

## Performance Metrics

**Velocity:**
- Total plans completed: 8
- Average duration: 5.2 minutes
- Total execution time: 0.71 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01 | 2 | 10 min | 5 min |
| 02 | 4 | 17.25 min | 4.3 min |
| 03 | 2 | 14.7 min | 7.4 min |

**Recent Trend:**
- Last 5 plans: 02-03 (7 min), 02-04 (0.25 min), 03-01 (5.7 min), 03-02 (9 min)
- Trend: Variable with recent increase for complex integration work

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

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

### Pending Todos

None yet.

### Blockers/Concerns

**Phase 1 readiness:**
- Chart of accounts CSV structure needs validation with finance team (actual account hierarchy unknown)
- Budget file format needs inspection (assumed similar to Balanza, needs confirmation)
- Banxico API authentication details needed (token format, series IDs)

**General:**
- Manufacturing-specific ratio definitions may differ from general formulas (validate during Phase 5)
- Production data volume for performance testing unknown (address in Phase 10)

## Session Continuity

Last session: 2026-03-16
Stopped at: Completed 03-02-PLAN.md (Upload Pipeline Integration)
Resume file: .planning/phases/03-chart-of-accounts-catalogue/03-03-PLAN.md

## Phase 2 Completion Notes

Phase 2 (Excel ETL Pipeline) is complete with all 4 plans executed:
- 02-01: Database RPCs for batch operations
- 02-02: Excel validation and parsing
- 02-03: Upload page with Server Actions
- 02-04: Upload history page with delete capability

The Excel ETL pipeline is production-ready with multi-sheet validation, period detection, versioning, batch loading, and full upload lifecycle management.

## Phase 3 Progress

Phase 3 (Chart of Accounts & Catalogue) in progress (2 of 3 plans complete):
- 03-01: Backend mapping libraries and database migration (complete)
- 03-02: Upload pipeline integration (complete)
- 03-03: Catalog UI with tree/table views (pending)

The upload pipeline now automatically classifies accounts and extracts dimension entities during Excel upload, with fuzzy match confirmation for customer deduplication and warning banners for low-confidence account mappings.
