# Domain Pitfalls

**Domain:** Financial Dashboard with Excel ETL Pipeline
**Researched:** 2026-03-15
**Confidence:** MEDIUM

## Critical Pitfalls

### Pitfall 1: Excel Date/Timezone Parsing Failures

**What goes wrong:**
Excel date parsing breaks when importing data across different regional settings or when dates contain timezone information. Identical Excel files parse differently on different machines, causing transaction dates to shift by days or months. ISO 8601 dates with timezone offsets fail completely without custom parsing logic.

**Why it happens:**
Excel doesn't support timezones natively and interprets dates based on the workbook's regional settings plus OS locale. The same date string "01/03/2026" parses as January 3rd (US) or March 1st (European) depending on settings. Financial transactions from Balanza (1,781 rows) and Ventas (26,445 rows) could all shift incorrectly.

**How to avoid:**
- Enforce ISO 8601 format (YYYY-MM-DD) in Excel templates before upload
- Parse dates server-side using explicit format strings, never rely on automatic detection
- Validate that Año/Mes columns in Ventas sheet match parsed transaction dates
- Use Power Query or explicit column type setting during import, not auto-detection
- Store test files with edge cases: leap years, month boundaries, year-end transitions

**Warning signs:**
- Financial reports show spikes in wrong months
- Year-over-year comparisons fail because transactions shifted across year boundary
- Balance sheet doesn't balance after upload (dates shifted causing period mismatch)
- Banxico FIX USD/MXN rates don't align with transaction dates

**Phase to address:**
Phase 1 (Excel Upload & Parsing) — Must be validated before any financial calculations occur.

---

### Pitfall 2: Balance Sheet Doesn't Balance After Upload

**What goes wrong:**
After parsing and loading Balanza sheet, calculated assets don't equal liabilities + equity. Financial ratios become meaningless. Dashboard shows impossible states like negative total equity or liabilities exceeding total assets. Liquidity and solvency indicators mislead decision-making.

**Why it happens:**
Root causes include:
1. **Precision loss**: Excel stores 15 significant figures but displays formatted values. Uploading displayed values instead of actual creates rounding differences that compound across 1,781 rows.
2. **Chart of accounts mapping errors**: Cuenta classifications into Activo/Pasivo/Capital categories contain mistakes in CSV seed.
3. **Missing accounts**: Parser skips rows with unexpected formats or empty cells, losing balances.
4. **Formula contamination**: User uploads Excel with formulas instead of values-only template.
5. **Debit/credit confusion**: Saldo Deudor vs. nature of account (asset vs liability) misinterpreted.

**How to avoid:**
- Server-side validation: `SUM(activos) === SUM(pasivos + capital)` before accepting upload
- Parse full precision (15 significant figures), never use displayed/formatted values
- Dry-run upload shows preview with balance validation before committing to database
- Chart of accounts CSV seed must include validation totals: known trial balance that proves mapping works
- Reject uploads containing formulas (detect by checking cell types during parse)
- Log which accounts contributed to each financial statement section for debugging

**Warning signs:**
- Upload succeeds but Overview dashboard shows "Balance calculation error"
- Estructura de Capital section shows impossible negative equity
- Liquidity ratios exceed 1000% or show negative values
- Sum of categorized accounts doesn't match Balanza total

**Phase to address:**
Phase 1 (Excel Upload & Parsing) — Hard validation gate before data enters database. Phase 2 (Chart of Accounts Mapping) — CSV seed must be validated against known-good trial balance.

---

### Pitfall 3: Chart of Accounts Mapping Becomes Stale

**What goes wrong:**
CSV seed maps Cuenta → Categoría Financiera correctly for initial accounts, but accounting adds new accounts or reclassifies existing ones. New transactions post to unmapped accounts. Dashboard silently excludes them from calculations. Financial statements become incomplete without warning.

**Why it happens:**
Accounting systems evolve: new product lines add GL accounts, financing changes create new liability accounts, tax restructuring reclassifies expenses. The mapping is a snapshot in time, but the business is dynamic. There's no mechanism to detect unmapped accounts until someone notices missing balances.

**How to avoid:**
- Upload validation detects unmapped accounts and blocks upload with clear error: "5 accounts not in chart mapping: 1150-Nueva Cuenta..."
- Admin UI to quickly map new accounts without editing CSV: dropdown of categories + save
- Materialized view in Supabase: `unmapped_accounts` query runs after each upload, surfaces in dashboard
- Monthly reconciliation report: compare uploaded Balanza total vs. sum of mapped categories
- Chart of accounts version history: track when mappings changed, allow rollback

**Warning signs:**
- Balanza upload succeeds but financial statement totals decline unexpectedly
- Balance validation passes but Activo total is lower than previous month without explanation
- Manual audit reveals accounts in Excel that don't appear in dashboard breakdowns
- Variance analysis shows "missing" revenue that's actually in an unmapped account

**Phase to address:**
Phase 2 (Chart of Accounts Mapping) — Build detection mechanism. Phase 3 (Overview Dashboard) — Surface unmapped accounts warning prominently.

---

### Pitfall 4: Idempotent Loading Creates "Almost Duplicate" Data

**What goes wrong:**
Re-uploading the same month's data appears to work, but creates duplicate transactions or overwrites wrong version. User uploads February data twice with minor corrections — system either rejects it completely (blocking fixes) or accepts it and creates duplicates (doubling all amounts). Variance analysis compares Real vs. Presupuesto but uses the wrong version of Real.

**Why it happens:**
Common idempotency mistakes:
1. **Event ID reuse with changed payload**: Using `periodo + version` as key, but incrementing version changes data without updating dependencies.
2. **Partial overwrites**: Balanza replaces but Ventas appends, creating inconsistent state.
3. **No transaction boundaries**: Upload partially succeeds, leaving database in limbo.
4. **Silent failures**: Deduplication works but returns stale data, no indication upload was ignored.
5. **Time horizon violation**: Idempotency only guaranteed "within same day" but user uploads next day expecting correction.

**How to avoid:**
- Upload creates immutable version record: `upload_id, periodo, timestamp, status`
- All sheet data references `upload_id` foreign key, never overwrites
- "Active version" pointer for each period: latest successful upload
- UI shows version history: Feb 2026 has 3 uploads, currently using version 3
- Re-upload workflow: detect existing period, confirm "Replace active version?" with diff preview
- Atomic transactions: all 4 sheets succeed or entire upload rolls back
- Test harness: upload same file 3 times, verify only one active version exists

**Warning signs:**
- Balance calculations work initially but become inconsistent after re-upload
- KPI trends show unexplained spikes when user corrected minor errors
- Ventas transactions show duplicates with identical Cliente/Producto/KGS
- User reports "I fixed the error and re-uploaded but dashboard still shows old value"

**Phase to address:**
Phase 1 (Idempotent Loading) — Core versioning architecture must be correct from start. Cannot retrofit later without data migration.

---

### Pitfall 5: Financial Ratio Calculation Errors Compound Silently

**What goes wrong:**
Individual calculation errors are small (0.01% precision loss) but cascade through financial ratios. Liquidity ratio shows 2.15 instead of 2.14, triggering incorrect "healthy liquidity" interpretation. Working capital calculation uses wrong account categories. Punto de equilibrio (breakeven) formula divides by zero when fixed costs are miscategorized.

**Why it happens:**
Research shows 94% of business spreadsheets contain critical errors, and 50% of models by large businesses have material defects. Common causes:
1. **Wrong formula**: ROE = Net Income / Equity, but code uses Total Assets denominator
2. **Inconsistent periods**: Comparing Feb YTD revenue vs. Jan month-only costs
3. **Hardcoded assumptions**: Gross margin calculation has hardcoded 0.15 tax rate, but Mexico rate changed
4. **Null handling**: Division by zero when category has no transactions (new business line)
5. **Currency mixing**: Ventas in MXN but inventory valued in USD without FIX conversion
6. **Accrual vs. cash confusion**: Revenue is accrual but liquidity uses cash-basis accounts

**How to avoid:**
- Unit tests for every financial ratio with known-good trial balance test data
- Formula documentation: inline comments explaining each ratio's accounting definition
- Denominator validation: fail fast if dividing by zero or negative equity
- Consistent period scoping: helper functions ensure YTD vs. month is uniform across all calculations
- Second review protocol: research shows individual self-checking catches only 34-69% of errors
- Reconciliation reports: dashboard totals must tie to Balanza source totals
- Automated calculation replacement: use libraries instead of custom formulas where possible

**Warning signs:**
- Ratios drastically different from external benchmarks (industry liquidity ~1.5, yours shows 15.0)
- Punto de equilibrio calculation returns negative breakeven point
- Net profit margin exceeds 100% (revenue/cost logic inverted)
- Solvency ratios show contradictory signals: high debt ratio but low interest coverage

**Phase to address:**
Phase 3 (Overview Dashboard - Financial Calculations) — Each ratio needs test coverage. Phase 4 (Resultados Dashboard) — Waterfall analysis especially prone to errors.

---

### Pitfall 6: Budget Variance Analysis Compares Apples to Oranges

**What goes wrong:**
Dashboard shows massive budget variances that don't reflect reality. "Professional Services 400% over budget" but it's actually a mapping issue: budgeted under "Consulting," actuals under "Professional Services." Deferred revenue creates false cash vs. budget comparisons. Accrual-basis budget compared to cash-basis actuals makes variances meaningless.

**Why it happens:**
1. **Accounting basis mismatch**: Budget built on cash basis, actuals on accrual (or vice versa)
2. **Account mapping drift**: Budget uses old chart of accounts, actuals use restructured accounts
3. **Period boundaries**: Budget is calendar year, actuals follow fiscal year
4. **Missing budget accounts**: New GL accounts added after budget created, no budget allocation
5. **Deferred revenue timing**: Service revenue budgeted monthly but recognized quarterly
6. **Minor variance obsession**: Focusing on 2% office supplies variance while missing 30% inventory variance

**How to avoid:**
- Budget upload validation: normalize to same chart of accounts as actuals
- Accounting basis toggle: convert accrual↔cash consistently across budget and actuals
- Materialized view: `budget_vs_actual_reconciliation` showing unmatched accounts
- Variance threshold filters: highlight only >10% or >$10K variances
- Deferred revenue handling: recognize revenue timing in budget comparison logic
- Pre-upload budget cleanup: scan for mapping errors before import
- Communication protocol: flag when procurement/finance definitions diverge

**Warning signs:**
- Variance report shows 100%+ variances across multiple categories
- Budget total matches annual target but monthly breakdowns don't align with actuals
- User reports "These variances don't match what I calculated in Excel"
- Negative variances where overspending is happening (sign flipped)
- Budget vs. Actual totals match but detail breakdowns show huge swings

**Phase to address:**
Phase 2 (Budget Upload) — Normalize budget to actuals' chart of accounts before storage. Phase 3 (Overview Dashboard) — Variance calculation and presentation logic.

---

### Pitfall 7: Supabase Materialized Views Don't Refresh, Showing Stale Data

**What goes wrong:**
User uploads new month's data. Overview dashboard still shows last month's metrics. Refreshing browser doesn't help. KPIs are frozen in time. User loses trust in system. Root cause: materialized views cache expensive aggregations but aren't refreshed after new data loads.

**Why it happens:**
Materialized views store precomputed results for performance (12 second queries → 200ms). But they're snapshots, not live. Supabase doesn't auto-refresh materialized views on data changes. Forgetting refresh logic means stale data persists indefinitely.

Common mistakes:
1. **No refresh trigger**: Upload succeeds but doesn't trigger `REFRESH MATERIALIZED VIEW`
2. **Partial refresh**: Only some views refresh, others remain stale
3. **Refresh failures silent**: View refresh fails (timeout, lock) but upload reports success
4. **Concurrent refresh blocking**: Two uploads at once, one blocks the other's refresh
5. **View dependencies**: Refreshing parent view before child view breaks data consistency

**How to avoid:**
- Upload workflow step: After all sheets committed, explicitly refresh all materialized views
- Transactional refresh: Use `REFRESH MATERIALIZED VIEW CONCURRENTLY` to avoid locking reads
- Dependency-aware refresh order: parent views before child views
- Refresh status monitoring: log refresh duration, detect timeouts, alert if >30s
- Fallback to live queries: If refresh fails, dashboard queries base tables directly (slower but correct)
- Scheduled refresh: Cron job refreshes every hour as safety net
- UI indicators: "Last refreshed: 5 minutes ago" so user knows data freshness

**Warning signs:**
- Dashboard shows "No data" immediately after successful upload
- KPIs don't change despite uploading new month's data
- Browser console shows 504 timeout errors on dashboard load
- Database logs show materialized view queries using old `upload_id`
- Storage size grows but dashboard totals remain constant

**Phase to address:**
Phase 1 (Idempotent Loading) — Refresh trigger must be part of upload transaction. Phase 3 (Overview Dashboard) — Materialized view strategy and refresh orchestration.

---

### Pitfall 8: Supabase RLS Policies Destroy Query Performance

**What goes wrong:**
Dashboard loads in <1s during development with test data. Production with real Ventas data (26,445 rows) takes 45+ seconds to load. Simple filters like "Cliente = X" timeout. Root cause: Row Level Security (RLS) policies using non-LEAKPROOF functions prevent index usage, forcing full table scans.

**Why it happens:**
Supabase enables RLS by default. Policies filter rows based on session variables. Non-LEAKPROOF functions in policies (like `current_setting('app.user_id')`) make Postgres execute RLS filtering before index lookups. With 26,445 Ventas rows, this means scanning entire table for every query.

Connection pooling with RLS creates additional problems:
- `current_user` is shared database role, useless for tenant isolation
- Setting session variables requires executing SET commands before each query
- Pooled connections retain stale session variables from previous requests

**How to avoid:**
- Use STABLE, LEAKPROOF functions in RLS policies, or avoid functions receiving row data
- Set session variables immediately after grabbing connection from pool
- Cache function results at transaction scope: `current_setting()` executes once, not per row
- Index columns used in RLS policy filters
- Profile queries with EXPLAIN ANALYZE to detect RLS-caused sequential scans
- For single-user app: Consider disabling RLS entirely, use application-level auth
- Monitor query execution plans in production: detect when index usage drops

**Warning signs:**
- Development (100 rows) loads fast, production (26K rows) times out
- EXPLAIN ANALYZE shows "Seq Scan" instead of "Index Scan" on filtered queries
- Query performance degrades non-linearly with data growth (O(n) instead of O(log n))
- Database CPU spikes to 100% during simple dashboard loads
- Adding indexes doesn't improve performance

**Phase to address:**
Phase 1 (Supabase Schema Design) — RLS strategy decision must happen early. Phase 5 (Performance Optimization) — Profile and optimize before launch.

---

## Moderate Pitfalls

### Pitfall 9: Excel Number Formatting Causes Precision Loss

**What goes wrong:**
Excel displays "1000.12" but stores "1000.123456789." Parsing formatted display values creates rounding errors. Across 1,781 Balanza rows, these errors compound. Balance sheet off by $0.37 due to accumulated rounding.

**Prevention:**
- Parse raw cell values, not formatted display strings
- Store decimal values as NUMERIC(15,2) in Postgres, preserving precision
- Never enable Excel's "Set precision as displayed" — it permanently modifies values
- Test upload with known totals: if uploaded sum ≠ Excel sum, precision lost

---

### Pitfall 10: Hardcoded Assumptions Break When Business Changes

**What goes wrong:**
Tax rate hardcoded as 30% in profit calculations. Mexico tax changes to 28%. Dashboard continues showing incorrect net profit until developer updates code and redeploys.

**Prevention:**
- Externalize assumptions: tax rates, exchange rate fallbacks, category thresholds in config table
- Admin UI to update assumptions without code deployment
- Assumption versioning: track when tax rate changed, recalculate historical periods correctly
- Document all hardcoded values with comments explaining source and update process

---

### Pitfall 11: Banxico API Rate Limits and Outages Block Uploads

**What goes wrong:**
Upload process calls Banxico API for FIX USD/MXN rates. API is down or rate-limited. Upload fails completely. User can't submit monthly data.

**Prevention:**
- Cache Banxico rates daily via scheduled job, decouple from upload process
- Fallback strategy: Use previous day's rate if today's unavailable
- Manual override: Admin can input FIX rate if API fails
- Retry logic with exponential backoff
- Upload succeeds without rates, dashboard shows "Exchange rate pending" until resolved

---

### Pitfall 12: Missing Ventas Transaction Validation Allows Bad Data

**What goes wrong:**
Ventas sheet (26,445 rows) uploads with negative KGS, blank Cliente, or MXN = 0. Dashboard shows impossible metrics like negative volume sold or infinite price per kg.

**Prevention:**
- Row-level validation during parse: KGS > 0, MXN > 0, Cliente not null, Producto exists
- Validation report before commit: "523 rows have warnings, 12 rows have errors — review before upload"
- Soft vs. hard validation: Warnings allow upload, errors block it
- Audit log: Track which validations triggered for debugging

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Skip versioning, allow overwrites | Simpler upload logic | Data loss when corrections needed, no audit trail | Never — versioning prevents catastrophic data loss |
| Hardcode chart of accounts mapping | Avoid building mapping UI | Every account change requires code deployment | Only during MVP with frozen chart of accounts |
| Use string comparison for account numbers | No NUMERIC conversion needed | "1150" sorts after "120", breaks account hierarchy | Never — account numbers should be stored as integers or hierarchical types |
| Refresh materialized views on schedule (hourly) | No refresh trigger complexity | Dashboard stale for up to 1 hour | Acceptable if monthly data cadence |
| Store dates as TEXT instead of DATE | Avoid timezone parsing complexity | Can't use date functions, sorting breaks, validation impossible | Never — dates must be DATE type |
| Single materialized view for all dashboards | One refresh, simpler maintenance | Can't optimize refresh strategy per dashboard, all-or-nothing refresh | Acceptable if all dashboards update together |
| Skip balance validation during upload | Faster upload, fewer user complaints | Silent data corruption, impossible to debug later | Never — balance must validate before commit |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Banxico API | Calling API synchronously during upload, blocking user | Cache rates daily in background job, use cached values during upload |
| Excel parsing | Using column index (A, B, C) instead of header names | Parse header row, find columns by name — resilient to column reordering |
| Supabase Storage | Storing Excel files without metadata (periodo, upload_id) | Store as `{upload_id}/{periodo}/plantilla.xlsx` with metadata in database |
| Chart of accounts CSV | Loading CSV on every request | Load once at startup or cache in Supabase table, refresh on demand |
| Materialized views | Refreshing sequentially, blocking concurrent uploads | Use `REFRESH MATERIALIZED VIEW CONCURRENTLY`, allow parallel uploads |

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| N+1 queries for financial calculations | Dashboard load time increases with data volume | Use JOINs or materialized views, fetch aggregates in single query | 10K+ Ventas rows |
| Missing indexes on filtered columns | Queries slow down non-linearly | Index: periodo, cliente, producto, familia on Ventas | 25K+ rows |
| Refreshing all materialized views on every upload | Upload takes minutes to complete | Incremental refresh or only refresh affected views | 5+ materialized views |
| Fetching full Ventas history for YTD calculations | Query memory usage explodes | Materialized view: `ventas_ytd_summary` by periodo/cliente | 100K+ rows |
| Scanning Balanza for every ratio | CPU spikes during dashboard rendering | Single query with CTEs fetches all needed aggregates | 2K+ Balanza rows |
| Client-side filtering of large datasets | Browser freezes, high memory usage | Filter server-side, return only needed rows | 10K+ rows sent to browser |

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Storing raw uploaded Excel in public Supabase bucket | Proprietary financial data exposed via URL | Use private bucket with signed URLs, expire after 24h |
| No validation on periodo input | SQL injection via crafted periodo string | Parameterized queries, validate periodo format (YYYY-MM) |
| Exposing full Balanza via API | Competitors could reverse-engineer financials | RLS policies limiting read access, or API-level filtering |
| Storing Banxico API key in frontend code | API key leaked in browser, rate limit abuse | Store in environment variables, only backend calls API |
| No audit log for data changes | Can't trace who uploaded erroneous data | Log: upload_id, timestamp, user, IP, file hash |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Upload fails without explaining which sheet/row | User frustrated, can't fix error | Detailed error: "Ventas sheet, row 523: KGS must be > 0 (found -15.3)" |
| Dashboard shows last month's data without warning | User confused, assumes upload failed | Prominent banner: "Showing Feb 2026 data — upload March to update" |
| No preview before committing upload | User discovers errors after upload completes | Dry-run upload shows summary: "1,781 Balanza rows, Balance: OK, 12 warnings" |
| Variance % without absolute MXN amounts | Can't tell if 200% variance is $5 or $50,000 | Show both: "Sales: +37.5% (+$125K MXN)" |
| No way to compare uploaded file vs. what's stored | User questions data accuracy, no verification path | Download "as-stored" Excel to compare vs. original upload |
| Materialized view refresh happens silently | User sees stale data, refreshes browser repeatedly | Progress indicator: "Updating dashboard... 3/5 views refreshed" |

## "Looks Done But Isn't" Checklist

- [ ] **Excel Upload:** Often missing schema validation — verify all 4 required sheets present with correct headers before parsing
- [ ] **Idempotent Loading:** Often missing version cleanup — verify old versions archived/deleted, not accumulating forever
- [ ] **Chart of Accounts:** Often missing unmapped account detection — verify upload blocks if new accounts not in mapping
- [ ] **Balance Validation:** Often missing floating-point tolerance — verify comparison uses `ABS(assets - liabilities_equity) < 0.01` not exact equality
- [ ] **Financial Ratios:** Often missing zero-denominator handling — verify every division checks for null/zero before calculating
- [ ] **Budget Scenarios:** Often missing scenario validation — verify Base/Optimista/Pesimista all have same chart of accounts structure
- [ ] **Banxico Integration:** Often missing fallback strategy — verify upload succeeds even if API fails (uses previous rate)
- [ ] **Materialized View Refresh:** Often missing error handling — verify refresh failures don't silently break dashboard
- [ ] **Date Parsing:** Often missing leap year test — verify Feb 29, 2024 parses correctly
- [ ] **YoY Comparisons:** Often missing missing-period handling — verify graceful degradation if prior year data unavailable

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Balance doesn't balance after upload | MEDIUM | 1. Block dashboard access to prevent bad decisions. 2. Download uploaded data and original Excel, compare row-by-row. 3. Identify mapping or precision issue. 4. Fix and re-upload with corrected logic. 5. Validate balance before unblocking. |
| Idempotent loading created duplicates | HIGH | 1. Identify correct version via upload timestamps. 2. Mark duplicate versions as inactive. 3. Rebuild materialized views from correct version. 4. Add upload_id uniqueness constraint to prevent recurrence. |
| Chart of accounts mapping stale | LOW | 1. Export unmapped accounts list. 2. Finance team provides categorization. 3. Update mapping CSV or use admin UI. 4. Re-run categorization, refresh views. |
| Materialized views stale after upload | LOW | 1. Manually trigger `REFRESH MATERIALIZED VIEW CONCURRENTLY`. 2. Add monitoring to detect stale views. 3. Implement auto-refresh trigger for future uploads. |
| Financial ratio calculation error | MEDIUM | 1. Identify incorrect ratio via user report or test. 2. Trace calculation logic, compare to accounting definition. 3. Fix formula, add unit test. 4. Recalculate all historical periods. 5. Verify against known-good benchmarks. |
| Budget variance comparison wrong basis | MEDIUM | 1. Determine budget's accounting basis (cash vs. accrual). 2. Convert actuals to match or vice versa. 3. Re-upload budget with normalized basis. 4. Document basis in budget metadata for future uploads. |
| Supabase RLS blocking queries | HIGH | 1. Disable RLS temporarily to restore access. 2. Profile queries with EXPLAIN ANALYZE. 3. Refactor policies to use LEAKPROOF functions or remove row-level checks. 4. Re-enable RLS after validation. 5. Load test with production data volume. |

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Excel date/timezone parsing failures | Phase 1: Excel Upload | Upload test files with MM/DD/YYYY, DD/MM/YYYY, ISO 8601 — all parse to same date |
| Balance sheet doesn't balance | Phase 1: Excel Upload, Phase 2: Chart of Accounts | `SUM(activos) === SUM(pasivos + capital)` passes for all test uploads |
| Chart of accounts mapping stale | Phase 2: Chart of Accounts | Upload with unmapped account blocks, shows clear error message |
| Idempotent loading duplicates data | Phase 1: Idempotent Loading | Upload same file 3x, verify single active version exists |
| Financial ratio calculation errors | Phase 3: Overview Dashboard | Unit tests for all ratios with known-good trial balance data |
| Budget variance apples-to-oranges | Phase 2: Budget Upload, Phase 3: Overview | Budget vs. Actual reconciliation report shows zero unmatched accounts |
| Materialized views don't refresh | Phase 1: Idempotent Loading, Phase 3: Overview | Upload triggers refresh, dashboard shows new data within 5s |
| Supabase RLS destroys performance | Phase 1: Schema Design, Phase 5: Performance | EXPLAIN ANALYZE shows index scans, not sequential scans, with 25K rows |
| Excel precision loss | Phase 1: Excel Upload | Upload file with known totals, verify stored sum matches source sum |
| Hardcoded assumptions break | Phase 2: Configuration | Tax rate stored in config table, updatable via admin UI |
| Banxico API failures block uploads | Phase 2: Banxico Integration | Simulate API failure, verify upload succeeds with fallback rate |
| Missing Ventas validation | Phase 1: Excel Upload | Upload file with negative KGS, verify blocked with clear error |

## Sources

### Excel Parsing and Financial Data
- [Excel Financial Modelling Tips 2026](https://www.thewallstreetschool.com/blog/excel-financial-modelling-tips-2026/)
- [Top Excel Mistakes in Budgeting & Forecasting](https://www.golimelight.com/blog/top-excel-mistakes-in-budgeting)
- [The Worst Financial Services Excel Errors](https://www.qashqade.com/insights/the-worst-financial-services-excel-errors-of-all-time)
- [Why Excel Spreadsheets Are a Problem for Investment Firms](https://www.empaxis.com/blog/excel-spreadsheet-problems)
- [Parsing ISO 8601 DateTime with Timezone in Excel](https://copyprogramming.com/howto/parsing-an-iso8601-date-time-including-timezone-in-excel)
- [Excel Date Format Errors in Power Query](https://www.excelcampus.com/powerquery/power-query-date-errors-settings/)
- [Excel Number Formatting Precision](https://en.wikipedia.org/wiki/Numeric_precision_in_Microsoft_Excel)

### Chart of Accounts and Financial Mapping
- [Chart of Accounts Mapping](https://insightsoftware.com/encyclopedia/chart-of-accounts-mapping/)
- [Fix Common Charts of Accounts Challenges](https://mondialsoftware.com/fix-common-charts-of-accounts-challenges/)
- [Chart of Accounts Best Practices](https://www.velosio.com/blog/best-practices-setting-up-and-maintaining-an-effective-coa/)
- [Strategic Chart of Accounts Design - Deloitte](https://www.deloitte.com/us/en/services/consulting/articles/chart-of-accounts-design.html)

### Balance Sheet Reconciliation
- [Balance Sheet Reconciliation Best Practices 2026](https://www.solvexia.com/blog/balance-sheet-account-reconciliation)
- [Complete Guide to Balance Sheet Reconciliations](https://www.solvexia.com/blog/complete-guide-to-balance-sheet-reconciliations)
- [Balance Sheet Reconciliation Process & Challenges](https://www.datarails.com/balance-sheet-reconciliation/)
- [Complete Guide to Reconciliation Dashboards 2026](https://www.osfin.ai/blog/reconciliation-dashboard)

### Idempotent ETL and Data Loading
- [The Elusive Idempotent Data Load/ETL](https://www.confessionsofadataguy.com/the-elusive-idempotent-data-load-etl/)
- [Core Data Engineering: Idempotency](https://www.arecadata.com/core-data-engineering-concepts-idempotency/)
- [The Quiet Lie We Tell Ourselves About "Idempotent" Data Pipelines](https://medium.com/@pawan_41479/the-quiet-lie-we-tell-ourselves-about-idempotent-data-pipelines-7939cbce293c)
- [Idempotency in Data Engineering - Why It Matters](https://blog.dataengineerthings.org/idempotency-in-data-engineering-why-it-matters-and-how-to-embrace-it-ec3fb0aec118)

### Supabase Materialized Views and Performance
- [Optimize Read Performance with Postgres Materialized Views](https://dev.to/kovidr/optimize-read-performance-in-supabase-with-postgres-materialized-views-12k5)
- [Performance and Security Advisors - Supabase](https://supabase.com/docs/guides/database/database-advisors?lint=0016_materialized_view_in_api)
- [Scale Supabase to 100K+ Users: Complete Production Guide](https://www.princenocode.com/blog/scale-supabase-production-guide)
- [Understanding Database and Disk Size - Supabase](https://supabase.com/docs/guides/platform/database-size)

### PostgreSQL RLS and Performance
- [Common Postgres Row-Level-Security Footguns](https://www.bytebase.com/blog/postgres-row-level-security-footguns/)
- [Optimizing Postgres Row Level Security for Performance](https://scottpierce.dev/posts/optimizing-postgres-rls/)
- [PostgreSQL RLS Limitations and Alternatives](https://www.bytebase.com/blog/postgres-row-level-security-limitations-and-alternatives/)
- [Row-level Security Recommendations - AWS](https://docs.aws.amazon.com/prescriptive-guidance/latest/saas-multitenant-managed-postgresql/rls.html)

### Financial Ratios and Calculation Accuracy
- [Mastering Financial Ratios: Tips to Prevent Calculation Errors](https://accountingforeveryone.com/mastering-financial-ratios-tips-prevent-correct-calculation-errors/)
- [Financial Modeling Mistakes: A Practical Playbook](https://www.alphaapexgroup.com/blog/financial-modeling-mistakes)
- [Financial Analysis Ratios: Definition, Types & Formulas 2026](https://www.golimelight.com/blog/financial-analysis-ratios)

### Budget vs Actual Variance Analysis
- [Budget vs. Actual Guide: How to Fix Variances](https://bennettfinancials.com/how-to-set-up-budget-vs-actual-comparison-complete-guide/)
- [Avoid These 5 Common Budgeting Mistakes Before 2026](https://www.accountingdepartment.com/blog/avoid-these-5-common-budgeting-mistakes-before-2026)
- [Complete Guide to Variance Reports: Budgets vs Actuals](https://www.teamprocure.com/blog/variance-report)
- [Budget Variance Analysis Step-by-Step Guide](https://finmark.com/budget-variance-analysis/)

---

*Confidence Level: MEDIUM — Based on web search findings across multiple authoritative sources (financial software vendors, accounting firms, database documentation). Each pitfall verified across 2-3 independent sources. Some domain-specific nuances (Immermex's specific account structure) require validation during implementation.*

*Research completed: 2026-03-15*
