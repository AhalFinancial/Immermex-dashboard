# Project Research Summary

**Project:** Immermex Financial Dashboard v1.1 - Production & Macro Trends
**Domain:** Financial dashboard deployment and macroeconomic data visualization
**Researched:** 2026-03-22
**Confidence:** HIGH

## Executive Summary

This milestone extends an existing Next.js 15 + Supabase financial dashboard by adding production deployment to Railway and macroeconomic trend visualization. The research reveals this is a **configuration-only deployment** requiring no new dependencies - the existing stack (Recharts 3.8.0, date-fns 4.1.0, Next.js 15.1.6) fully supports both features.

The recommended approach is sequential: deploy to Railway first (Phase 1) to establish production infrastructure and verify the external data cron service is populating the `external_data` table, then build macro trend charts (Phase 2) that query this now-validated data source. The key architectural insight is that Railway requires standalone output mode for optimal performance (76MB vs 1.3GB builds) and the external data pipeline already exists - this milestone only adds visualization on top of it.

Critical risks center on Railway deployment configuration (environment variable build-time vs runtime confusion, health check timeouts) and Recharts server-side rendering incompatibility. Both are preventable with explicit configuration (`output: "standalone"`, `"use client"` directives) and testing production builds locally before deployment. The Supabase pagination limit (1000 rows) must be handled with manual pagination for multi-year time series data.

## Key Findings

### Recommended Stack

**NO new dependencies required.** This milestone uses only configuration changes to existing infrastructure.

**Core technologies:**
- **Next.js 15.1.6** (already installed): Standalone output mode for Railway deployment - produces minimal 76MB production builds vs 1.3GB standard builds
- **Recharts 3.8.0** (already installed): Multi-series LineChart with dual Y-axis support for FIX + commodities visualization
- **date-fns 4.1.0** (already installed): Date formatting via tickFormatter for time series X-axis labels
- **Supabase client** (already installed): Queries `external_data` table populated by existing Railway cron service
- **Railway platform**: Zero-config deployment via Railpack (successor to Nixpacks, launched March 2026) with automatic HTTPS and domain generation

**Configuration requirements:**
- `next.config.ts`: Add `output: "standalone"`
- `package.json`: Update start script to `"node .next/standalone/server.js"`
- `/api/health` endpoint: New health check route for Railway deployment verification
- Railway environment variables: Supabase credentials configured via dashboard

### Expected Features

**Must have (table stakes):**
- **Public URL deployment** - Railway auto-generates HTTPS domains, must explicitly enable in Networking settings
- **Environment variables in production** - Railway supports service-scoped, shared, and sealed variables
- **Health check endpoint** - `/api/health` returning 200 OK for Railway container monitoring
- **Historical trend lines** - Recharts LineChart with multiple series (FIX, Brent, Gas) from `external_data` table
- **Date range selection** - Filter macro data by last 30/90/365 days or custom range
- **Axis labeling and legend** - X-axis dates, dual Y-axis (FIX in MXN, commodities in USD), color-coded series
- **Responsive chart sizing** - ResponsiveContainer pattern already used in existing dashboard
- **Print-friendly charts** - CSS @media print rules for `/report` page

**Should have (competitive):**
- **Dual-axis charts for correlation** - Recharts supports multiple Y-axes to show FIX + commodity correlation with separate scales
- **Staging environment with PR previews** - Railway PR environments auto-create/delete
- **Cron-based data refresh indicator** - Show "Last updated: X hours ago" from `external_data` max date
- **Export trend data to CSV** - Button to download filtered data for external analysis
- **Rolling average overlay** - 7-day or 30-day moving average as additional Line series

**Defer (v2+):**
- **Contextual annotations on charts** - Mark key events (policy changes, market shocks) with custom dots/labels
- **Macro overlay on business metrics** - Complex integration requiring date alignment between business and macro data
- **Automatic outlier detection** - Statistical threshold (±2σ) with visual indicators
- **Real-time macro updates** - Data is daily; websockets unnecessary

### Architecture Approach

This milestone integrates with existing architecture without structural changes. Railway deployment requires only configuration files (`next.config.ts`, `package.json`) and environment variable setup. The macro trend visualization follows the existing pattern: server components fetch data from Supabase, client components render Recharts with dual Y-axis for different-scale series (FIX 18-22 MXN vs Brent 60-90 USD).

**Major components:**
1. **Railway Next.js Service** - Host dashboard, serve pages, execute Server Actions (MODIFIED: config only)
2. **Railway Cron Service** - Fetch external data daily via existing `railway-cron/` service (EXISTING: no changes)
3. **fetchMacroTrendData()** - Server function querying `external_data` table, combining series by date (NEW)
4. **MacroTrendChart** - Client component rendering multi-series LineChart with dual Y-axis (NEW)
5. **Dashboard/Report Pages** - Modified to add macro trends section (MODIFIED: add section)

**Data flow:**
- External data already populated by Railway cron (Banxico FIX, FRED Brent/Gas) → `external_data` table
- Page server component calls `fetchMacroTrendData(startDate, endDate)` → parallel queries for three series
- Combine series on date timeline (outer join) → return `MacroDataPoint[]`
- Pass to `MacroTrendChart` client component → Recharts LineChart renders with dual Y-axis

### Critical Pitfalls

1. **Environment Variable Build-Time vs Runtime Confusion** - `NEXT_PUBLIC_` variables are frozen at build time and baked into JavaScript bundle. Changing them in Railway UI has no effect until rebuild. Prevention: Use server-side env vars for sensitive data, document which require rebuild vs restart, test production builds locally.

2. **Recharts Server-Side Rendering Incompatibility** - Recharts requires browser DOM, fails in Next.js server components. Prevention: **Always** add `"use client"` directive to chart components, fetch data server-side and pass as props, test production builds with `next build && next start`.

3. **Railway Health Check Timeouts on Cold Starts** - Railway marks deployments failed when app doesn't respond within 300s. Prevention: Increase timeout with `RAILWAY_HEALTHCHECK_TIMEOUT_SEC`, bind to `0.0.0.0:$PORT` not `localhost`, create custom `/api/health` endpoint.

4. **Supabase Pagination Limit Ignored** - PostgREST hard 1000-row limit means multi-year time series are truncated. Prevention: **Always paginate manually** with `.range(offset, offset+999)` loop until `data.length < PAGE_SIZE`, following existing `fetchTrialBalancePaginated` pattern.

5. **Print Styles Break Chart Layout** - SVG charts rely on JavaScript-calculated dimensions unavailable during print. Prevention: Test print preview frequently, use `@media print` with fixed dimensions, apply `break-inside: avoid` to chart containers, set explicit height/width for ResponsiveContainer.

## Implications for Roadmap

Based on research, this milestone requires **sequential phases** not parallel work:

### Phase 1: Railway Production Deployment
**Rationale:** Infrastructure must be live before adding features users can access online. Phase 2 depends on Railway cron service populating `external_data` table and production environment for testing.

**Delivers:** Public HTTPS URL, production environment with Supabase connection, cron service fetching external data daily

**Addresses:**
- Public URL deployment (table stakes)
- Environment variables in production (table stakes)
- Health check endpoint (table stakes)

**Avoids:**
- Pitfall #1 (Environment Variable Confusion) - explicit documentation of NEXT_PUBLIC_ vs server-side vars
- Pitfall #3 (Health Check Timeouts) - configure timeout, bind to correct port, test health endpoint
- Pitfall #14 (Missing Standalone Output) - configure `output: "standalone"` immediately

**Tasks:**
1. Update `next.config.ts` (add `output: "standalone"`)
2. Update `package.json` start script
3. Create Railway service from GitHub repo
4. Configure environment variables (Supabase URL, keys)
5. Deploy and verify dashboard loads
6. Deploy `railway-cron/` as separate cron service
7. Verify cron job populates `external_data` table

**Validation:** Dashboard accessible via Railway URL, external data updates daily, health check responds 200

### Phase 2: Macro Trend Visualization
**Rationale:** Depends on Phase 1 infrastructure (external_data table populated by production cron). Visualization follows existing TrendSection pattern with minimal new code.

**Delivers:** Historical trend charts for FIX USD/MXN, Brent, Gas with date range filtering, dual Y-axis, print-friendly layout

**Addresses:**
- Historical trend lines (table stakes)
- Date range selection (table stakes)
- Axis labeling and legend (table stakes)
- Responsive chart sizing (table stakes)
- Print-friendly charts (table stakes)

**Avoids:**
- Pitfall #2 (Recharts SSR) - all chart components marked `"use client"`
- Pitfall #4 (Supabase Pagination) - manual pagination for time series queries
- Pitfall #8 (Print Styles) - test print preview, add @media print CSS
- Pitfall #12 (Chart Performance) - limit initial data to 12 months, downsample for longer ranges

**Uses:**
- Recharts 3.8.0 LineChart with dual Y-axis
- date-fns 4.1.0 for date formatting
- Existing Supabase client patterns

**Implements:**
- `src/lib/macro/data-fetching.ts` - `fetchMacroTrendData()` server function
- `src/components/charts/MacroTrendChart.tsx` - client component with dual Y-axis
- Modify `/dashboard/page.tsx` and `/report/page.tsx` - add macro sections

**Validation:** Macro trends visible on dashboard and report, dual Y-axis scales correctly, print layout works, no performance regression

### Phase Ordering Rationale

**Sequential not parallel** because:
- Phase 2 depends on Phase 1 infrastructure (Railway deployment must be live)
- Phase 2 components query `external_data` table (must be populated by cron)
- Testing Phase 2 requires production environment (local dev may not have historical data)

**Could parallelize:** Component development (Phase 2) while waiting for Railway setup (Phase 1), but final testing requires Phase 1 complete.

**Why this grouping:**
- Phase 1 is pure infrastructure (no feature code) - clean separation
- Phase 2 is pure features (no deployment concerns) - focus on UX
- Both phases avoid pitfall clusters: Phase 1 handles deployment pitfalls, Phase 2 handles chart/data pitfalls

### Research Flags

**Phases with standard patterns (skip research-phase):**
- **Phase 1 (Railway Deployment)** - Railway + Next.js deployment is well-documented with official guides current as of March 2026, configuration is straightforward
- **Phase 2 (Macro Trends)** - Recharts multi-series charts follow established patterns, existing TrendSection provides proven template

**No additional research needed.** All pitfalls identified with clear prevention strategies. Both phases use well-documented, stable technologies.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All components verified with official docs (Railway Next.js guide, Recharts 3.8.0 release notes, Next.js deployment docs) current as of March 2026 |
| Features | HIGH | Railway features documented in official guides, Recharts patterns verified with examples, print CSS tested with community best practices |
| Architecture | HIGH | Existing architecture unchanged, new components follow established patterns, data flow simple (query → transform → render) |
| Pitfalls | HIGH | Railway deployment pitfalls verified with official docs + community issues, Recharts SSR issues documented in GitHub, Supabase pagination documented in project memory |

**Overall confidence:** HIGH

### Gaps to Address

**Minor gaps requiring phase-specific validation:**
- **Banxico API rate limits** - Documentation in Spanish, rate limits not clearly specified in English sources. Mitigation: Existing cron service handles this server-side, dashboard only queries Supabase cache.
- **Optimal date range for dashboard** - Research suggests 90-180 days default. Validation: Test with stakeholders during Phase 2 implementation.
- **Print layout specifics** - Page orientation (landscape vs portrait), chart placement for multi-page reports. Validation: Test with actual `/report` page structure during Phase 2.

**No blockers.** All gaps are implementation details testable during development, not architectural uncertainties.

## Sources

### Primary (HIGH confidence)
- [Next.js Deployment Guide](https://nextjs.org/docs/app/getting-started/deploying) - Official Next.js standalone output configuration
- [Railway Next.js Guide](https://docs.railway.com/guides/nextjs) - Official Railway deployment guide for Next.js
- [Railway Healthchecks Reference](https://docs.railway.com/reference/healthchecks) - Health check configuration and timeout settings
- [Railway Variables Reference](https://docs.railway.com/reference/variables) - Environment variable management
- [Recharts 3.8.0 Release](https://github.com/recharts/recharts/releases) - March 6, 2026 release with TypeScript generics support
- [Recharts LineChart API](https://recharts.org/en-US/api/LineChart) - Official multi-series examples and dual Y-axis patterns
- [Next.js Environment Variables](https://nextjs.org/docs/pages/guides/environment-variables) - Build-time vs runtime variable handling

### Secondary (MEDIUM confidence)
- [Railpack vs Nixpacks 2026](https://www.bitdoze.com/nixpacks-vs-railpack/) - Railway's new build system launched March 2026
- [PostHog Recharts Tutorial](https://posthog.com/tutorials/recharts) - Time series chart patterns and performance optimization
- [Recharts Time Series Issue #956](https://github.com/recharts/recharts/issues/956) - Community solutions for timestamp-based X-axis
- [Railway Environment Variables Discussion](https://station.railway.com/questions/environment-variables-not-loading-in-rai-a5e90a5c) - Troubleshooting NEXT_PUBLIC_ variables
- [CSS for Print: Designing Web Content](https://blog.openreplay.com/css-for-print--designing-web-content-for-physical-output/) - Print media query best practices

### Tertiary (Project-Specific)
- Project Memory (MEMORY.md) - Supabase pagination requirements, chart of accounts structure
- Existing codebase - `fetchTrialBalancePaginated` pattern, TrendSection component structure, `/report` page print patterns

---
*Research completed: 2026-03-22*
*Ready for roadmap: yes*
