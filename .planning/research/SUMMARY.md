# Project Research Summary

**Project:** Immermex Financial Dashboard
**Domain:** Financial management reporting for manufacturing (BOPP film production)
**Researched:** 2026-03-15
**Confidence:** HIGH

## Executive Summary

This is a single-user financial dashboard for a manufacturing business that replaces monthly Excel reporting with an automated, visual web application. Industry research shows the proven stack is Next.js 15 (App Router) with Supabase for backend services, focusing on server-side data processing to handle 26k+ row datasets efficiently. The critical path is getting Excel ETL pipeline right first—parsing 4 sheets (Balanza, Presupuesto, Ventas, Inventario) with strict validation—because all dashboards depend on clean data.

The recommended approach treats this as a data pipeline problem first, web UI second. Build idempotent ETL with versioning and control tables in Phase 1, then layer dashboards on top of validated data marts in subsequent phases. This differs from typical dashboard projects that start with UI—here, data quality gates are paramount because financial calculations compound errors silently. The single-user context simplifies architecture (no multi-tenancy, no collaboration features) allowing focus on analytical depth over access control.

Key risks center on Excel parsing (date/timezone failures, precision loss, balance validation) and database design (materialized view refresh, RLS performance at 26k+ rows, chart of accounts mapping maintenance). Mitigation strategies are well-documented: enforce ISO 8601 dates, validate balance equations server-side before commit, use batch_id versioning for idempotent reprocessing, and profile queries early to catch RLS-induced sequential scans. With proper ETL foundations and staged rollout (KPI overview first, detailed analytics later), this is a tractable 5-phase build.

## Key Findings

### Recommended Stack

**Core approach:** Next.js 15 (App Router) + Supabase + Railway deployment. Server Components for data fetching, Client Components only for interactivity (charts). This stack is industry-standard for financial dashboards in 2026, with excellent documentation and proven patterns for Excel ETL pipelines.

**Core technologies:**
- **Next.js 15 (App Router):** Full-stack framework with Server Components reducing client bundle size, Server Actions for file uploads, built-in caching for external APIs
- **Supabase:** PostgreSQL database (ACID compliance for financial data), file storage (Excel uploads with versioning), auth (ready for multi-user expansion)
- **SheetJS (xlsx) 0.19.x from CDN:** Excel parsing with `dense: true` mode for 26k+ row files; handles all 4 required sheets (Balanza 1.7k rows, Ventas 26k rows, Inventario, Presupuesto)
- **Recharts 3.8.x:** React charting library for financial visualizations; requires Client Components but data prep stays server-side
- **Zod + react-hook-form:** Schema validation on both client and server; enforces file type, size, required fields before parsing
- **date-fns v4:** Date manipulation with timezone support for FIX exchange rate alignment and period grouping
- **Tailwind CSS v4:** Utility-first styling with sub-100ms rebuilds; standard for dashboard layouts

**Critical version notes:**
- SheetJS stopped publishing to npm after 0.18.5; must install from CDN: `npm install https://cdn.sheetjs.com/xlsx-0.19.3/xlsx-0.19.3.tgz`
- Next.js 15 requires React 19; compatibility verified for all dependencies
- Recharts requires `"use client"` directive but works with Server Component data fetching pattern

### Expected Features

Research shows financial dashboards have clear table stakes vs. competitive features. For MVP, focus on parity with current Excel report plus visual improvements.

**Must have (table stakes):**
- Budget vs. Actual comparison with variance analysis (impossible to manage finances without this)
- Year-over-Year analysis (essential for cyclical manufacturing business)
- KPI overview section with traffic light indicators (executive expectation for at-a-glance health check)
- Cash flow visualization (critical for business survival; #1 reason small businesses fail)
- Sales analysis (TON + MXN) with period filtering
- Balance sheet overview with solvency ratios
- Export to PDF (must share with stakeholders; Excel replacement requirement)
- Responsive design (owner needs mobile access for on-the-go reviews)

**Should have (competitive differentiators):**
- Scenario comparison (Base/Optimista/Pesimista) - enables strategic planning; high value once core reporting stable
- Waterfall charts for cash flow - superior visualization vs. line charts; shows exactly where cash went
- Drill-down capability - enhances analysis but not critical for v1 adoption
- Break-even analysis - valuable for planning; not needed for monthly reporting
- AI-generated variance commentary - high-value differentiator but complex; requires stable data first

**Defer (v2+):**
- Full AI narrative insights (auto-commentary on all metrics)
- Advanced forecasting models beyond simple projections
- Multi-year comparative analysis (low priority for monthly reporting focus)
- Custom dashboard layouts (opinionated design is feature, not bug)
- Real-time second-by-second updates (financial data doesn't change that fast; daily refresh sufficient)

**Anti-features to avoid:**
- 100+ KPIs on dashboard (analysis paralysis; ruthlessly prioritize 8-12 key metrics)
- Multi-user collaboration features (single-user context; adds complexity without value)
- Pixel-perfect Excel replication (defeats purpose of dashboard; embrace better visualizations)

### Architecture Approach

**Pattern:** Staged ETL with control tables, server-side data processing, materialized views for dashboard performance. Upload creates immutable batch records with version tracking, data flows through validation gates before loading, dashboards query pre-aggregated views not raw tables.

**Major components:**

1. **ETL Pipeline Controller** - Orchestrates Extract (SheetJS parsing) → Validate (Zod schemas + business rules) → Transform (normalization, lookups) → Load (idempotent UPSERT with batch_id). Server Action with transaction handling ensures atomic all-or-nothing uploads. Validation creates detailed error records before any data commits.

2. **Control Tables Layer** - `upload_batches` tracks upload lifecycle (processing/completed/failed), `uploaded_files` registers file metadata, `upload_validation_errors` logs row-level issues. Provides full audit trail for lineage tracking and enables safe rollback of bad uploads. Critical for "who uploaded what when" diagnostics.

3. **Data Marts (Views)** - Pre-aggregated PostgreSQL views for dashboard queries instead of runtime aggregations. Example: `vw_sales_ton_yoy` with LAG window functions for Year-over-Year comparison. Eliminates complex joins in application code, centralizes financial logic in database, enables query optimization at database level. Materialized views for expensive calculations (>2s queries).

4. **Dashboard Pages (Server Components)** - Fetch data server-side close to database, pass serialized props to Client Components for interactivity. Keeps business logic and data access secure, reduces client JavaScript bundle, leverages Next.js built-in caching. Client Components only for charts (Recharts) and filters requiring state.

5. **External API Integration** - Banxico SIE API client with stale-while-revalidate caching (24hr TTL). Server-side only to protect API tokens, fetch with Next.js cache for automatic revalidation, fallback to previous rate if API fails. Decouple from upload process—cache rates daily via scheduled job.

**Critical architectural patterns:**
- **Idempotent ETL:** DELETE by batch_id then INSERT allows safe retries without duplicates
- **Server Component data fetching:** Security (no exposed secrets), performance (fewer API calls), smaller client bundles
- **Materialized view refresh:** Triggered after successful upload, concurrent mode to avoid read locking
- **Version control:** Every upload gets unique batch_id, views use MAX(batch_id) or explicit version selection

### Critical Pitfalls

Research identified 8 critical pitfalls that can derail the project, plus 4 moderate ones. Top 5 by impact:

1. **Excel Date/Timezone Parsing Failures** - Same date string "01/03/2026" parses as January 3 (US) vs. March 1 (Europe) depending on locale. With 26k+ Ventas rows, all transaction dates could shift incorrectly. **Prevention:** Enforce ISO 8601 format (YYYY-MM-DD) in templates, parse server-side with explicit format strings, validate Año/Mes columns match parsed dates, never rely on auto-detection.

2. **Balance Sheet Doesn't Balance After Upload** - Precision loss, chart of accounts mapping errors, or formula contamination cause assets ≠ liabilities + equity. Financial ratios become meaningless. **Prevention:** Server-side validation `SUM(activos) === SUM(pasivos + capital)` before accepting upload, parse full 15-digit precision (not displayed values), reject files containing formulas, dry-run preview with balance check before commit.

3. **Idempotent Loading Creates "Almost Duplicate" Data** - Re-uploading same month with corrections either blocks fixes or creates duplicates doubling amounts. **Prevention:** Immutable upload_id versioning, atomic transactions (all sheets succeed or rollback), "active version" pointer per period, UI shows version history with diff preview, test by uploading same file 3x and verifying single active version.

4. **Chart of Accounts Mapping Becomes Stale** - Accounting adds new GL accounts after CSV seed created, unmapped accounts silently excluded from financial statements. **Prevention:** Upload validation detects unmapped accounts and blocks with clear error, admin UI for quick mapping, materialized view surfaces unmapped accounts in dashboard, monthly reconciliation comparing Balanza total vs. sum of mapped categories.

5. **Financial Ratio Calculation Errors Compound Silently** - Individual 0.01% precision errors cascade through ratios. Research shows 94% of business spreadsheets contain critical errors. **Prevention:** Unit tests for every ratio with known-good trial balance, formula documentation with accounting definitions, denominator validation (fail fast on division by zero), reconciliation reports tying dashboard totals to source, second review protocol (self-checking catches only 34-69% of errors).

**Additional critical pitfalls:**
- **Budget Variance Analysis Compares Apples to Oranges:** Accrual-basis budget vs. cash-basis actuals makes variances meaningless. Normalize to same accounting basis and chart of accounts before comparison.
- **Supabase Materialized Views Don't Refresh:** Upload succeeds but dashboard shows stale data because views aren't refreshed. Implement refresh trigger as part of upload transaction.
- **Supabase RLS Policies Destroy Performance:** Non-LEAKPROOF functions prevent index usage, forcing sequential scans on 26k rows. Profile queries early, consider disabling RLS for single-user context.

## Implications for Roadmap

Based on research, recommended 5-phase structure with clear dependency chain and risk mitigation:

### Phase 1: Data Foundation & Excel ETL Pipeline
**Rationale:** Database schema must exist before any operations; ETL must work before dashboards can display data. This is the critical path—all downstream phases depend on clean, validated financial data loading correctly.

**Delivers:**
- Supabase schema (control tables, granular tables, dimension tables)
- Excel parser for 4 sheets with SheetJS dense mode
- Zod validation schemas (row-level + business rules)
- Idempotent loading with batch_id versioning
- Balance validation gate (`assets === liabilities + equity`)
- Upload UI with file dropzone and validation reporting

**Addresses features:**
- Foundation for all table stakes (data must exist before visualization)

**Avoids pitfalls:**
- Pitfall #1: Date parsing failures (ISO 8601 enforcement, explicit format strings)
- Pitfall #2: Balance validation (hard gate before commit)
- Pitfall #4: Idempotent versioning (test by uploading 3x, verify single active version)

**Research needs:** Standard patterns, skip `/gsd:research-phase`

---

### Phase 2: Chart of Accounts & Budget Infrastructure
**Rationale:** Data marts need dimension tables for categorization; budget comparison requires normalized structures. This establishes the semantic layer that interprets raw accounting data as financial categories.

**Delivers:**
- Chart of accounts CSV seed with validation test data
- Unmapped account detection in upload validation
- Budget upload workflow (Base/Optimista/Pesimista scenarios)
- Accounting basis normalization (accrual ↔ cash conversion)
- Dimension tables (dim_period, dim_account, dim_cliente, dim_producto)
- Banxico API integration with 24hr cache

**Addresses features:**
- Budget vs. Actual comparison (table stakes)
- Scenario comparison (competitive differentiator)

**Avoids pitfalls:**
- Pitfall #3: Stale chart of accounts mapping (unmapped account detection blocks upload)
- Pitfall #6: Budget variance apples-to-oranges (normalized basis before comparison)
- Pitfall #11: Banxico API failures (cached rates, fallback strategy)

**Research needs:** Standard patterns, skip `/gsd:research-phase`

---

### Phase 3: Overview Dashboard & Financial Calculations
**Rationale:** First user-facing value delivery. KPI overview provides at-a-glance health check that justifies switching from Excel. Financial calculations are foundation for all other dashboards.

**Delivers:**
- KPI overview section with traffic light indicators
- Financial ratios (liquidity, solvency, profitability)
- Budget vs. Actual variance analysis with threshold filtering
- Year-over-Year comparison views
- Materialized views for dashboard queries
- Materialized view refresh orchestration
- Responsive dashboard layout (mobile-friendly)

**Addresses features:**
- KPI overview section (table stakes)
- Budget vs. Actual comparison (table stakes)
- Year-over-Year analysis (table stakes)
- Traffic light indicators (competitive differentiator)
- Responsive design (table stakes)

**Avoids pitfalls:**
- Pitfall #5: Financial ratio calculation errors (unit tests with known-good data, documented formulas)
- Pitfall #7: Materialized views don't refresh (refresh trigger in upload transaction)
- Pitfall #8: RLS performance issues (profile queries, optimize before production)

**Research needs:** Medium - financial ratio definitions may need domain-specific validation during planning

---

### Phase 4: Detailed Dashboards (Sales, Cash Flow, Profitability, Inventory)
**Rationale:** Build on proven data pipeline and KPI foundation. Each dashboard adds analytical depth for specific business areas. Can develop in parallel once Phase 3 complete.

**Delivers:**
- Sales Analysis dashboard (TON + MXN metrics, customer/product filtering)
- Cash Flow visualization with waterfall charts
- Profitability dashboard (P&L, margin analysis, break-even)
- Balance Sheet overview with drill-down
- Inventory tracking with production integration
- Period selector with presets (MTD, QTD, YTD, custom)
- Export to PDF functionality

**Addresses features:**
- Sales Analysis (table stakes)
- Cash Flow visualization (table stakes)
- Balance Sheet overview (table stakes)
- Period selector (table stakes)
- Export to PDF (table stakes)
- Waterfall charts (competitive differentiator)
- Break-even analysis (competitive differentiator)
- Drill-down capability (competitive differentiator)

**Avoids pitfalls:**
- Pitfall #12: Missing Ventas validation (row-level checks: KGS > 0, Cliente not null)
- Performance traps: N+1 queries (use JOINs/views), missing indexes on filtered columns

**Research needs:** Low - chart types and visualization patterns well-documented

---

### Phase 5: Advanced Features & Performance Optimization
**Rationale:** Enhance with competitive differentiators once core reporting proven stable. Performance optimization needs production data volume to validate effectively.

**Delivers:**
- AI-generated variance commentary (NLP for "so what?" analysis)
- Scenario comparison toggle UI (side-by-side Base/Optimista/Pesimista)
- Cumulative trend lines with projection
- Customer/Product family filtering across dashboards
- Inventory-production-finance integration
- Performance profiling and optimization (query plans, index tuning)
- Load testing with 100k+ rows

**Addresses features:**
- Scenario comparison UI (competitive differentiator)
- AI variance commentary (competitive differentiator)
- Customer/Product filtering (competitive differentiator)
- Cumulative trends (competitive differentiator)
- Inventory integration (competitive differentiator)

**Avoids pitfalls:**
- Performance traps: Client-side filtering >10k rows (filter server-side)
- Supabase RLS at scale (validate query plans remain index-based)

**Research needs:** High - AI narrative generation needs `/gsd:research-phase` for LLM integration patterns in 2026

---

### Phase Ordering Rationale

**Dependency chain:** Database schema → ETL pipeline → Data validation → Dimension tables → Data marts → Dashboard queries → Interactive UI. Cannot visualize data before it's loaded, cannot load data before schema exists, cannot create meaningful metrics before chart of accounts maps raw data to financial categories.

**Risk mitigation order:** Address critical pitfalls early when architecture is flexible. Date parsing (P1) and balance validation (P1) must be correct from start—cannot retrofit data quality after 6 months of bad uploads. Chart of accounts mapping (P2) needs detection before stale mappings corrupt analytics. Financial calculation errors (P3) need unit tests before users depend on ratios for decisions.

**Value delivery:** Phase 3 delivers first usable dashboard (KPI overview) that justifies switch from Excel. Phases 1-2 are essential plumbing but no user-facing value. Phase 4 achieves feature parity with current Excel reports. Phase 5 adds competitive differentiators that exceed Excel capabilities.

**Parallel opportunities:** Phase 4's individual dashboards (Sales, Cash Flow, Profitability, Inventory) can be built in parallel once data marts from Phase 3 proven. Banxico integration in Phase 2 is independent of ETL pipeline (can mock API during development).

### Research Flags

**Phases likely needing deeper research during planning:**

- **Phase 5 (AI variance commentary):** AI narrative generation with LLMs is rapidly evolving in 2026. Need `/gsd:research-phase` to validate:
  - Current best practices for financial data → plain-language insights (OpenAI Structured Outputs, Anthropic Claude with MCP, local models)
  - Prompt engineering patterns for "explain this variance" that produce board-ready narratives
  - Cost/latency trade-offs (GPT-4o vs. Claude Opus vs. local Llama models)
  - Data privacy concerns (can financial data be sent to external APIs?)

- **Phase 3 (Financial ratio definitions):** Manufacturing-specific ratios may differ from general SaaS. Consider lightweight research to validate:
  - Inventory turnover calculation for BOPP film industry
  - Working capital norms for manufacturing vs. services
  - Break-even analysis with variable material costs and fixed production overhead

**Phases with standard patterns (skip research-phase):**

- **Phase 1 (ETL Pipeline):** Excel parsing with SheetJS is well-documented; Supabase schema design has extensive examples; idempotent loading patterns are standard
- **Phase 2 (Chart of Accounts):** Dimension table design and CSV seeding are textbook data warehouse patterns
- **Phase 4 (Detailed Dashboards):** Recharts documentation covers all needed chart types; SQL view patterns well-established

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | **HIGH** | All technologies verified via npm registry (versions published March 2026) and official documentation. Next.js 15 + Supabase + Railway is proven stack for financial dashboards. SheetJS CDN caveat well-documented. |
| Features | **HIGH** | Research cross-referenced 25+ sources (Qlik, ThoughtSpot, NetSuite, industry benchmarks). Table stakes vs. differentiators validated across multiple financial dashboard examples. Manufacturing-specific features (inventory integration) confirmed in 3+ manufacturing KPI guides. |
| Architecture | **HIGH** | Architectural patterns sourced from official Next.js docs (Server Components), Supabase architecture guide, and established ETL best practices (Matillion, Airbyte). Project structure recommendations align with 2026 Next.js conventions. Control table pattern standard in enterprise data warehousing. |
| Pitfalls | **MEDIUM** | Each critical pitfall verified across 2-3 independent sources (accounting firms, database documentation, financial software vendors). Excel error statistics (94% of spreadsheets have errors) from peer-reviewed studies. Supabase RLS performance issues documented in official advisors and community blogs. Some domain-specific nuances (Immermex's exact account structure) require validation during implementation. |

**Overall confidence: HIGH**

Research grounded in official documentation, current (2026) sources, and cross-validated findings. Stack choices are industry-standard with proven track records. Architecture patterns are established best practices, not experimental. Pitfalls identified through real-world failure cases documented by practitioners.

### Gaps to Address

**During planning/execution:**

1. **Chart of Accounts CSV structure:** Research identifies need for CSV seed but doesn't specify Immermex's exact account hierarchy. **Action:** In Phase 2 requirements, work with finance team to export current chart of accounts and validate categorization logic (Activo/Pasivo/Capital breakdown). Use known trial balance to test mapping accuracy.

2. **Budget file format:** Research assumes budget uses similar structure to Balanza but this needs validation. **Action:** In Phase 2, inspect actual budget Excel files to confirm sheet structure, period granularity (monthly vs. quarterly), and scenario naming conventions (Base/Optimista/Pesimista confirmed in project context).

3. **Banxico API specifics:** Research identifies Banxico SIE API for FIX USD/MXN rates but doesn't detail authentication or rate limits. **Action:** During Phase 2 implementation, reference Banxico API documentation for token format, verify series ID for FIX rate, determine if rate limiting requires request throttling.

4. **Manufacturing-specific ratio definitions:** General financial ratios researched but manufacturing context may require adjustments. **Action:** Validate inventory turnover, days inventory outstanding, and production cost per kg formulas with finance team during Phase 3 requirements. Cross-check against industry benchmarks for BOPP film production.

5. **Production data volume for performance testing:** Research recommends load testing at 100k+ rows but current data volume unknown. **Action:** In Phase 5, establish baseline (current Ventas rows per year × 3-5 years projection) and use data generation to simulate growth scenarios. Profile queries at 50k, 100k, 250k row levels.

6. **AI narrative generation patterns:** Phase 5 flagged for research due to rapidly evolving LLM landscape. **Action:** Defer architecture decisions until Phase 5 planning. At that time, evaluate current state of OpenAI Structured Outputs, Anthropic MCP integration, and cost/latency of API calls vs. local models for financial commentary generation.

## Sources

### Primary Sources (HIGH confidence - Official Documentation)

**Stack Research:**
- [Next.js 15 App Router Documentation](https://nextjs.org/docs/app) - Server Components, Server Actions, routing patterns
- [Supabase JavaScript Client npm](https://www.npmjs.com/package/@supabase/supabase-js) - Version 2.99.x verified March 2026
- [Supabase Architecture Documentation](https://supabase.com/docs/guides/getting-started/architecture) - Official architecture guide
- [Recharts npm](https://www.npmjs.com/package/recharts) - Version 3.8.0 verified March 2026
- [SheetJS CDN Migration](https://cdn.sheetjs.com/xlsx/) - npm deprecation notice, CDN installation instructions
- [Railway Next.js Deployment](https://railway.com/deploy/nextjs) - Official deployment documentation
- [date-fns v4.0 Release](https://blog.date-fns.org/v40-with-time-zone-support/) - Timezone support announcement

**Architecture Research:**
- [Next.js Project Structure Guide](https://nextjs.org/docs/app/getting-started/project-structure) - Official structure recommendations
- [Next.js Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components) - Official Next.js 16 documentation

### Secondary Sources (MEDIUM confidence - Industry Best Practices)

**Features Research:**
- [12 Financial Dashboard Examples & Templates - Qlik](https://www.qlik.com/us/dashboard-examples/financial-dashboards) - Table stakes feature analysis
- [Top Finance Dashboard Examples Every Company Needs in 2026 - FanRuan](https://www.fanruan.com/en/blog/top-finance-dashboard-examples-for-businesses) - Industry benchmarks
- [21 financial KPIs and metrics you should track in 2026 - ThoughtSpot](https://www.thoughtspot.com/data-trends/dashboard/financial-kpis-and-metrics-dashboard-examples) - KPI best practices
- [NetSuite 2026.1 Brings New AI Narrative Insights](https://www.netsuite.com/portal/resource/articles/business-intelligence/netsuite-2026-1-brings-new-ai-narrative-insights-llm-connector-for-data-warehouse-and-ipaas-solutions-to-help-boost-insights.shtml) - AI features in financial software
- [40+ Manufacturing KPIs and Metrics for Reporting in 2025 - Insightsoftware](https://insightsoftware.com/blog/30-manufacturing-kpis-and-metric-examples/) - Manufacturing-specific metrics

**Architecture Research:**
- [Next.js Dashboard Template 2026: Financial & Banking Edition](https://www.aniq-ui.com/en/templates/next-js-dashboard-template) - Financial dashboard patterns
- [How to Structure a Full-Stack Next.js 15 Project in 2026](https://www.groovyweb.co/blog/nextjs-project-structure-full-stack) - Full-stack architecture
- [ETL Architecture and Design Patterns](https://www.matillion.com/blog/etl-architecture-design-patterns-modern-data-pipelines) - ETL best practices
- [Understanding Idempotency in Data Pipelines](https://airbyte.com/data-engineering-resources/idempotency-in-data-pipelines) - Idempotent design patterns
- [Data Mart Architecture Guide](https://www.owox.com/glossary/data-mart-architecture) - Data mart patterns

**Pitfalls Research:**
- [The Worst Financial Services Excel Errors](https://www.qashqade.com/insights/the-worst-financial-services-excel-errors-of-all-time) - Excel parsing failures
- [Why Excel Spreadsheets Are a Problem for Investment Firms](https://www.empaxis.com/blog/excel-spreadsheet-problems) - 94% error rate statistic
- [Common Postgres Row-Level-Security Footguns](https://www.bytebase.com/blog/postgres-row-level-security-footguns/) - RLS performance issues
- [Optimizing Postgres Row Level Security for Performance](https://scottpierce.dev/posts/optimizing-postgres-rls/) - LEAKPROOF function requirements
- [The Elusive Idempotent Data Load/ETL](https://www.confessionsofadataguy.com/the-elusive-idempotent-data-load-etl/) - Idempotency pitfalls
- [Balance Sheet Reconciliation Best Practices 2026](https://www.solvexia.com/blog/balance-sheet-account-reconciliation) - Balance validation strategies
- [Optimize Read Performance with Postgres Materialized Views](https://dev.to/kovidr/optimize-read-performance-in-supabase-with-postgres-materialized-views-12k5) - Materialized view refresh patterns

### Tertiary Sources (LOW confidence - Needs Validation)

None identified. All recommendations cross-referenced with official sources or multiple independent practitioners.

---

**Research completed:** 2026-03-15
**Ready for roadmap:** Yes

**Next steps for orchestrator:**
1. Load this SUMMARY.md as context for requirements definition
2. Use suggested phase structure as starting point for roadmap
3. Flag Phase 5 (AI features) for `/gsd:research-phase` during planning
4. Validate chart of accounts structure and budget file format with user before Phase 2 requirements
