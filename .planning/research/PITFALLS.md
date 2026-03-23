# Domain Pitfalls

**Domain:** Financial Dashboard — Production Deployment and Macroeconomic Trend Visualization
**Researched:** 2026-03-22
**Confidence:** MEDIUM

This document focuses on pitfalls when **adding** Railway deployment and macroeconomic trend features to an **existing** Next.js + Supabase financial dashboard.

---

## Critical Pitfalls

Mistakes that cause rewrites, deployment failures, or major production issues.

### Pitfall 1: Environment Variable Build-Time vs Runtime Confusion
**What goes wrong:** NEXT_PUBLIC_ environment variables are frozen at build time and baked into the JavaScript bundle. Changing them in Railway's environment variables UI after deployment has no effect until the app is rebuilt. This causes production apps to use stale API URLs, wrong database connections, or incorrect feature flags.

**Why it happens:** Next.js builds a static JavaScript bundle where NEXT_PUBLIC_ variables are replaced with their literal values during compilation. Developers assume Railway's env var updates automatically propagate to running apps.

**Consequences:**
- Supabase connections fail with "missing environment variable" errors in production while working locally
- API calls hit wrong endpoints (dev vs prod URLs)
- Rebuilding is required for every NEXT_PUBLIC_ variable change
- "Build once, deploy many" patterns break

**Prevention:**
- Use NEXT_PUBLIC_ only for truly public, build-time constants (like analytics IDs)
- Use server-side environment variables (accessible in API routes, server components) for sensitive or changeable values
- Document which variables require rebuild vs restart
- For Dockerized deployments, pass NEXT_PUBLIC_ vars as build args in Dockerfile
- Store Supabase URLs/keys as regular env vars and access them server-side only

**Detection:** App works in development but fails in production with "undefined" for expected configuration values

**Phase Warning:** Phase 1 (Railway Setup) and Phase 2 (Macro Data Fetching) — misunderstanding this breaks both deployment and API integration

**Sources:**
- [Next.js Environment Variables Guide](https://nextjs.org/docs/pages/guides/environment-variables)
- [Environment Variables with Containerized Next.js](https://medium.com/@scalablecto/environment-variables-with-containerized-next-js-c13cc05ee099)
- [Railway Environment Variables Discussion](https://station.railway.com/questions/environment-variables-railway-error-ee399eac)

---

### Pitfall 2: Recharts Server-Side Rendering Incompatibility
**What goes wrong:** Recharts charts fail to render or cause hydration errors when used in Next.js server components. Charts that work perfectly in development break in production builds with "Super expression must either be null or a function" errors or useLayoutEffect warnings.

**Why it happens:** Recharts uses D3.js internally, which requires direct DOM access only available in browsers. Next.js App Router defaults to server-side rendering. Developers add chart components to pages without marking them as client components.

**Consequences:**
- Build failures with cryptic errors about DOM APIs
- Hydration mismatches between server and client
- Charts render blank in production
- ResponsiveContainer doesn't work (needs browser dimensions)
- Print functionality breaks (charts missing from printed pages)

**Prevention:**
- **Always** add `"use client"` directive at top of components containing Recharts
- Fetch data server-side, pass to client chart components as props
- Use dynamic imports with `{ ssr: false }` if needed
- Test production builds locally with `next build && next start` before deploying
- For macro trend charts: create dedicated client components for each chart type

**Detection:** Development works fine, but production build fails or charts are blank in deployed app

**Phase Warning:** Phase 3 (Macro Trend Charts) — affects all chart integration work

**Sources:**
- [Mastering SSR and CSR in Next.js: Data Visualizations](https://dzone.com/articles/mastering-ssr-and-csr-in-nextjs)
- [Server-side rendering not working with Next.js · Issue #4336](https://github.com/recharts/recharts/issues/4336)
- [Next.js Charts with Recharts - A Useful Guide](https://app-generator.dev/docs/technologies/nextjs/integrate-recharts.html)

---

### Pitfall 3: Railway Health Check Timeouts on Cold Starts
**What goes wrong:** Railway marks deployments as failed when Next.js apps don't respond with 200 status within the 300-second (5 minute) health check timeout. This is especially problematic with large Next.js builds, data seeding, or database migrations that run on startup.

**Why it happens:** Railway expects apps to be serving requests within 5 minutes. Large Next.js applications with many pages/routes, or apps that perform initialization tasks (like fetching initial data, warming caches, or running migrations), can take longer than expected to start serving traffic.

**Consequences:**
- Deployments marked as failed despite app eventually becoming healthy
- Rollbacks to previous versions triggered automatically
- Serverless wake-up issues (502 Bad Gateway on first request after sleep)
- Wasted deployment attempts and debugging time

**Prevention:**
- Increase health check timeout with `RAILWAY_HEALTHCHECK_TIMEOUT_SEC` service variable
- Ensure app binds to `0.0.0.0:$PORT` not `localhost:$PORT`
- Add `healthcheck.railway.app` to allowed hosts if using host validation
- Configure custom health check path that responds quickly (e.g., `/api/health`)
- Disable serverless mode if experiencing 502 errors on wake-up (Settings > Networking > Serverless)
- Move heavy initialization to background jobs after server starts

**Detection:** Deployments fail with "Application failed to respond" despite logs showing app started successfully

**Phase Warning:** Phase 1 (Railway Setup) — critical for successful deployment

**Sources:**
- [Railway Healthchecks Documentation](https://docs.railway.com/reference/healthchecks)
- [502 Bad Gateway on Next.js wake-up](https://station.railway.com/questions/502-bad-gateway-application-failed-to-cd857963)
- [Why healthcheck always fail](https://station.railway.com/questions/why-healthcheck-always-fail-e38ca94a)

---

### Pitfall 4: Static to Dynamic Route Errors in Production
**What goes wrong:** Pages that work fine in development (next dev) fail to build or throw runtime errors in production because Next.js tries to statically generate routes that depend on runtime values (cookies, headers, dynamic API calls).

**Why it happens:** Next.js defaults to static generation for pages in the App Router. When pages use dynamic server values during build time or revalidation, Next.js throws errors because it can't switch between static and dynamic rendering at runtime. Common triggers: using cookies() or headers() in server components, fetch without proper caching configuration.

**Consequences:**
- Build failures with "Static to Dynamic Error"
- 404 errors on dynamically generated pages
- Incorrect page data served (stale static content)
- Dashboard filtering features broken (date ranges, scenarios, clients)

**Prevention:**
- Add `export const dynamic = 'force-dynamic'` to pages needing runtime values
- Use `generateStaticParams()` for dynamic routes you want pre-rendered
- Configure fetch caching explicitly: `fetch(url, { cache: 'no-store' })` for dynamic data
- For dashboard filters (period, scenario): use client-side state or search params
- Test production builds locally before deploying

**Detection:** "Error: Page /your-page changed from static to dynamic during runtime" or 404s on valid routes in production

**Phase Warning:** Phase 4 (Navigation Integration) — affects how macro trend pages integrate with existing dashboard routing

**Sources:**
- [Resolving "app/ Static to Dynamic Error" in Next.js](https://nextjs.org/docs/messages/app-static-to-dynamic-error)
- [How to Fix 'generateStaticParams' Errors in Next.js](https://oneuptime.com/blog/post/2026-01-24-nextjs-generatestaticparams-errors/view)
- [Advanced Troubleshooting in Next.js](https://mindfulchase.com/explore/troubleshooting-tips/front-end-frameworks/advanced-troubleshooting-in-next-js-build-failures,-routing,-and-performance-optimization.html)

---

## Moderate Pitfalls

Mistakes causing significant issues but not requiring rewrites.

### Pitfall 5: API Rate Limiting Not Handled for External Time Series
**What goes wrong:** Production apps crash or return errors to users when Banxico/FRED API rate limits are exceeded. This happens during high-traffic periods or when multiple users (or background jobs) fetch macro data simultaneously.

**Why it happens:** External APIs enforce rate limits (FRED API documented, Banxico limits vary). Developers test with single users and low request volumes, never hitting limits. Production traffic patterns trigger limits.

**Consequences:**
- 429 "Too Many Requests" errors shown to users
- Missing macroeconomic data in charts
- Failed deployments if data fetching happens at build time
- No macro trends displayed, breaking dashboard completeness

**Prevention:**
- Implement caching for time series data (store in Supabase `external_data` table)
- Use Next.js Data Cache with revalidation: `fetch(url, { next: { revalidate: 3600 } })`
- Add retry logic with exponential backoff for API failures
- Fetch data in background jobs (cron/scheduled tasks) not on-demand
- Cache daily/weekly data aggressively (USD/MXN doesn't change retroactively)
- Implement circuit breaker pattern for external APIs
- Monitor API usage to stay under limits

**Detection:** "Rate limit exceeded" errors in production logs, intermittent missing data

**Phase Warning:** Phase 2 (Macro Data Fetching) — affects reliability of external data integration

**Sources:**
- [FRED API Errors Documentation](https://fred.stlouisfed.org/docs/api/fred/errors.html)
- [Handling API rate limits with Next.js](https://www.jussivirtanen.fi/writing/handling-api-rate-limits-with-nextjs)
- [Rate Limiting Next.js API Routes](https://upstash.com/blog/nextjs-ratelimiting)

---

### Pitfall 6: Supabase Pagination Limit Ignored for External Time Series
**What goes wrong:** Fetching macroeconomic time series from Supabase `external_data` table returns only 1000 rows despite expecting years of daily data. Charts show incomplete trends, missing historical context.

**Why it happens:** Supabase PostgREST has a hard 1000-row default limit. `.range(0, 4999)` does NOT override it. Developers assume range() changes the limit. Project memory documents this for trial balance but developers forget it applies to ALL Supabase queries.

**Consequences:**
- Macro trend charts missing historical data (e.g., only 1000 days of USD/MXN instead of 5+ years)
- Incomplete time series analysis
- Silent data truncation (no error, just missing data)
- Charts look correct but with wrong date ranges

**Prevention:**
- **Always paginate manually** for queries returning >1000 rows
- Use pattern from existing code: `fetchTrialBalancePaginated` in `src/lib/kpi/data-fetching.ts`
- Loop with `.range(offset, offset + 999)` until `data.length < PAGE_SIZE`
- Document time series expected row counts (daily data for 5 years = 1,825 rows)
- Add data validation: check expected date range vs returned date range
- Consider using TimescaleDB extension for time series optimization

**Detection:** Charts showing recent data but missing older periods, row counts always exactly 1000

**Phase Warning:** Phase 2 (Macro Data Fetching) and Phase 3 (Macro Trend Charts) — affects data completeness

**Sources:**
- [Project Memory: Supabase Pagination](C:\Users\eduar\.claude\projects\C--Users-eduar-AHAL-IMMERMEX\memory\MEMORY.md)
- [Supabase Tables and Data Documentation](https://supabase.com/docs/guides/database/tables)

---

### Pitfall 7: External Data Schema Not Optimized for Time Series
**What goes wrong:** Querying macroeconomic time series from `external_data` table is slow (multi-second queries), charts take forever to load, users see spinners. Filtering by date range, series type (USD/MXN vs Brent), or aggregating data causes full table scans.

**Why it happens:** Generic external_data table design without time series optimization. Missing indexes on timestamp and series identifier columns. No partitioning for large datasets. Developers assume Postgres is "fast enough" without profiling.

**Consequences:**
- Slow page loads (macro trend section takes 5+ seconds)
- Poor user experience
- Increased database load
- Timeout errors under traffic
- Expensive queries consuming database resources

**Prevention:**
- Index timestamp columns: `CREATE INDEX idx_external_data_date ON external_data(date)`
- Index series identifiers: `CREATE INDEX idx_external_data_series ON external_data(series_code)`
- Composite index for common filters: `CREATE INDEX idx_external_data_series_date ON external_data(series_code, date)`
- Consider TimescaleDB extension for automatic time-based partitioning
- Use hypertables for datasets >100K rows
- Enable compression for historical data (older than 30 days)
- Pre-aggregate commonly used time windows (monthly averages)

**Detection:** Slow query logs showing sequential scans, EXPLAIN ANALYZE showing missing index usage

**Phase Warning:** Phase 2 (Macro Data Fetching) — schema design affects all subsequent phases

**Sources:**
- [Supabase TimescaleDB Extension](https://supabase.com/docs/guides/database/extensions/timescaledb)
- [How to implement time-series data storage in Supabase](https://bootstrapped.app/guide/how-to-implement-time-series-data-storage-in-supabase)
- [Supabase Best Practices](https://www.leanware.co/insights/supabase-best-practices)

---

### Pitfall 8: Print Styles Break Chart Layout
**What goes wrong:** The `/report` page looks perfect on screen but prints incorrectly. Macro trend charts are cut off, overflow pages, have wrong aspect ratios, or are completely missing from printed output. CSS that works for interactive view fails in print context.

**Why it happens:** Browsers optimize for screen, not print. SVG charts (Recharts) rely on JavaScript-calculated dimensions that may not be available during print. Print CSS requires different layout strategies. @media print styles not tested during development.

**Consequences:**
- Printed reports missing critical macro trend visualizations
- Charts spanning multiple pages incorrectly
- Unprofessional printed output
- Users unable to share physical reports

**Prevention:**
- Test print preview frequently during chart development
- Use `@media print` styles explicitly: set fixed dimensions for chart containers
- Use `break-inside: avoid` on chart containers to prevent page breaks mid-chart
- Set explicit height/width for ResponsiveContainer in print: `@media print { .chart-container { height: 300px; width: 100%; } }`
- Consider page-break-before/after for logical chart groupings
- Use CSS Grid/Flexbox that adapt to print layout
- Test with different browsers (Chrome, Firefox print differently)
- Add print-specific chart sizing: smaller for better fit

**Detection:** Print preview shows blank spaces or cut-off charts, screen looks perfect

**Phase Warning:** Phase 4 (Navigation Integration) — print functionality is critical for financial reports

**Sources:**
- [@media print styles applied incorrectly · Issue #33946](https://github.com/vercel/next.js/issues/33946)
- [How do I include print-only css? · Discussion #23039](https://github.com/vercel/next.js/discussions/23039)
- [Optimizing Chart Rendering in React](https://medium.com/@balakumaran428/optimizing-chart-rendering-in-react-ensuring-smooth-performance-in-print-and-export-78206813496f)

---

### Pitfall 9: Cache Strategy Not Aligned with Data Freshness Needs
**What goes wrong:** Macro trends show stale exchange rates (days old) or dashboard over-fetches data (hitting Banxico/FRED APIs on every page load). Users see outdated USD/MXN rates or app performance suffers from unnecessary API calls.

**Why it happens:** Developers choose wrong caching strategy for data characteristics. Daily exchange rates don't need real-time updates but also shouldn't be cached for weeks. Different data types (FIX daily, Brent monthly) need different revalidation periods. Supabase client caching conflicts with Next.js Data Cache.

**Consequences:**
- Stale macroeconomic data misleading financial decisions
- Excessive API calls wasting rate limits
- Inconsistent data freshness across dashboard sections
- Performance degradation from over-fetching

**Prevention:**
- Match cache duration to data update frequency:
  - Daily data (USD/MXN): revalidate every 24 hours, fetch after market close
  - Monthly data (Brent, Gas): revalidate weekly
  - Historical data (older than current month): cache indefinitely
- Use Next.js Data Cache with fetch: `fetch(url, { next: { revalidate: 86400 } })`
- Override Supabase client fetch to use Next.js cache: custom fetch wrapper
- Implement cache tags for selective invalidation: `fetch(url, { next: { tags: ['macro-data'] } })`
- Use Supabase webhooks to invalidate cache when external_data updates
- Document caching strategy in code comments
- Add cache hit/miss monitoring

**Detection:** Users report seeing yesterday's exchange rate, or slow page loads from repeated fetching

**Phase Warning:** Phase 2 (Macro Data Fetching) — caching strategy is architectural decision

**Sources:**
- [Fetching and caching Supabase data in Next.js 13 Server Components](https://supabase.com/blog/fetching-and-caching-supabase-data-in-next-js-server-components)
- [Enhancing Data Caching in NextJS 14 with Supabase Webhooks](https://tylermarshall.medium.com/enhancing-data-caching-in-nextjs-14-with-supabase-webhooks-124524e4acdd)
- [Implementing Caching with unstable_cache](https://tylermarshall.medium.com/implementing-caching-with-unstable-cache-in-nextjs-14-and-supabase-8963c13f388b)

---

## Minor Pitfalls

Common mistakes with straightforward fixes.

### Pitfall 10: Navigation Integration Breaks Existing Links
**What goes wrong:** Adding new "Macro Trends" navigation links causes existing dashboard navigation to break. Routes change, breadcrumbs show incorrect paths, active states highlight wrong menu items, or links 404.

**Why it happens:** Next.js App Router uses file-system routing. Adding new routes affects route matching. Developers change Link hrefs without testing all navigation states. Existing navigation components have hardcoded assumptions about route structure.

**Consequences:**
- Users can't navigate to existing sections
- Confusion from incorrect active states
- Broken breadcrumbs or page titles
- 404 errors on previously working pages

**Prevention:**
- Use Link component consistently (avoid <a> tags)
- Define navigation config centrally (array of routes, not scattered)
- Test all existing navigation after adding new routes
- Use route helpers: `pathname.startsWith('/macro')` for active states
- Implement e2e tests for navigation flows
- Check Link hrefs match actual file routes

**Detection:** Manual navigation testing reveals broken links, 404 errors on existing pages

**Phase Warning:** Phase 4 (Navigation Integration) — straightforward but requires thorough testing

**Sources:**
- [App Router: Navigating Between Pages](https://nextjs.org/learn/dashboard-app/navigating-between-pages)
- [Getting Started: Linking and Navigating](https://nextjs.org/docs/app/getting-started/linking-and-navigating)

---

### Pitfall 11: Time Zone Inconsistencies in Time Series Data
**What goes wrong:** Macroeconomic data points show wrong dates (off by one day) or charts have gaps. USD/MXN for "March 22" appears under "March 21" or "March 23" depending on user timezone or server location.

**Why it happens:** Banxico/FRED APIs return dates without timezone info or in UTC. Supabase stores timestamps with timezone. JavaScript Date objects convert to local timezone. Recharts renders based on client timezone. No consistent timezone handling across pipeline.

**Consequences:**
- Data misaligned with actual trading dates
- Users see wrong dates for macro events
- Comparative analysis broken (Real vs Macro trends misaligned)
- Confusion in financial decision-making

**Prevention:**
- Normalize all dates to UTC when storing in Supabase
- Store dates as DATE type (not TIMESTAMP) for day-level data
- Parse API responses explicitly: `new Date(dateString + 'T00:00:00Z')`
- Display dates in consistent timezone: format with `toLocaleDateString('en-US', { timeZone: 'America/Mexico_City' })`
- Document timezone assumptions in schema and code
- Test with servers/clients in different timezones

**Detection:** Dates off by one day, gaps in time series that shouldn't exist

**Phase Warning:** Phase 2 (Macro Data Fetching) — prevents data integrity issues

---

### Pitfall 12: Chart Performance Degrades with Large Time Series
**What goes wrong:** Macro trend charts become sluggish, unresponsive, or crash when displaying multi-year daily data (1,000+ points). Interactions (hover, zoom) lag noticeably.

**Why it happens:** Recharts renders every data point. Daily data for 5 years = 1,825 points. Each point adds DOM elements, event listeners. No data aggregation or downsampling.

**Consequences:**
- Poor user experience (laggy interactions)
- Browser memory issues
- Mobile devices struggle
- Users avoid using macro trend features

**Prevention:**
- Downsample data for display: show every 7th point for multi-year views
- Aggregate to appropriate granularity: weekly/monthly averages for long ranges
- Implement zoom levels: year view (monthly avg), quarter view (weekly avg), month view (daily)
- Limit initial data load: default to last 12 months, load more on demand
- Use React.memo for chart components
- Consider virtualization for very large datasets
- Test performance with production data volumes

**Detection:** Noticeable lag when hovering over charts, browser becoming unresponsive

**Phase Warning:** Phase 3 (Macro Trend Charts) — affects user experience

**Sources:**
- [Data Visualisation in React — Part I: An Introduction to Recharts](https://medium.com/swlh/data-visualisation-in-react-part-i-an-introduction-to-recharts-33249e504f50)
- [How to use Recharts to visualize analytics data](https://posthog.com/tutorials/recharts)

---

### Pitfall 13: Railway Build Cache Issues with Dependency Updates
**What goes wrong:** Deploying to Railway uses cached dependencies despite package.json changes. New packages don't get installed, updated packages stay at old versions, builds succeed but runtime errors occur.

**Why it happens:** Railway uses Nixpacks (deprecated) or Railpack for builds with aggressive layer caching. If build process doesn't properly invalidate cache when dependencies change, stale node_modules persist.

**Consequences:**
- Runtime errors from missing packages
- Old package versions with known bugs
- Inconsistent behavior (works locally, breaks in production)
- Wasted debugging time

**Prevention:**
- Migrate to Railpack (new services use it automatically)
- Clear build cache manually if seeing stale dependencies (Railway dashboard)
- Use lock files (package-lock.json, yarn.lock) and commit them
- Set `RAILWAY_RUN_UID` to force cache invalidation (forces rebuild)
- Verify deployed package versions match package.json in logs
- Use exact versions in package.json (not ^ or ~) for critical packages

**Detection:** "Cannot find module" errors in production logs despite package being in package.json

**Phase Warning:** Phase 1 (Railway Setup) — prevents deployment issues

**Sources:**
- [Is Railway caching .next build output?](https://station.railway.com/questions/is-railway-caching-next-build-output-428629e6)
- [Why We're Moving on From Nix](https://blog.railway.com/p/introducing-railpack)
- [Nixpacks Documentation](https://docs.railway.com/reference/nixpacks)

---

### Pitfall 14: Missing Standalone Output Configuration for Railway
**What goes wrong:** Railway deployments are slow, Docker images are huge (1GB+), or builds fail with out-of-memory errors. Deployments work but consume excessive resources.

**Why it happens:** Next.js defaults to including all node_modules in production builds. Railway builds unnecessarily large images. Developers don't configure standalone output mode that creates minimal production bundles.

**Consequences:**
- Slow deployments (longer build times)
- Higher Railway costs (larger images, more memory)
- Deployment failures on resource limits
- Slower cold starts

**Prevention:**
- Add to next.config.js: `output: 'standalone'`
- Update Dockerfile to use multi-stage build (builder + runner)
- Copy only .next/standalone, .next/static, and public to final image
- Verify image size reduction (should be 100-200MB, not 1GB)
- Include 'sharp' in package.json for next/image optimization
- Test standalone build locally before deploying

**Detection:** Railway build logs showing large image sizes, slow deployment times

**Phase Warning:** Phase 1 (Railway Setup) — optimization step often skipped

**Sources:**
- [Getting Started: Deploying](https://nextjs.org/docs/app/getting-started/deploying)
- [Deploy a Next.js App - Railway Guides](https://docs.railway.com/guides/nextjs)
- [Next.js standalone output configuration](https://nextjs.org/docs/pages/api-reference/config/next-config-js/output)

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|---------------|------------|
| Railway Setup (Phase 1) | Environment Variable Build-Time Confusion (Critical #1) | Document which vars require rebuild, use server-side vars |
| Railway Setup (Phase 1) | Health Check Timeouts (Critical #3) | Increase timeout, bind to 0.0.0.0:$PORT, test health endpoint |
| Railway Setup (Phase 1) | Missing Standalone Output (Minor #14) | Configure output: 'standalone' immediately |
| Railway Setup (Phase 1) | Build Cache Issues (Minor #13) | Migrate to Railpack, commit lock files |
| Macro Data Fetching (Phase 2) | API Rate Limiting (Moderate #5) | Implement caching + background fetching |
| Macro Data Fetching (Phase 2) | Supabase Pagination Limit (Moderate #6) | Manual pagination for all time series queries |
| Macro Data Fetching (Phase 2) | External Data Schema Not Optimized (Moderate #7) | Index timestamp and series columns, consider TimescaleDB |
| Macro Data Fetching (Phase 2) | Cache Strategy Misalignment (Moderate #9) | Match revalidation to data update frequency |
| Macro Data Fetching (Phase 2) | Time Zone Inconsistencies (Minor #11) | Normalize to UTC, use DATE type for daily data |
| Macro Trend Charts (Phase 3) | Recharts SSR Incompatibility (Critical #2) | Always use "use client" directive for chart components |
| Macro Trend Charts (Phase 3) | Chart Performance with Large Data (Minor #12) | Downsample data, aggregate by zoom level |
| Navigation Integration (Phase 4) | Static to Dynamic Route Errors (Critical #4) | Test production builds, configure dynamic routes explicitly |
| Navigation Integration (Phase 4) | Print Styles Breaking Charts (Moderate #8) | Test print preview, add @media print styles |
| Navigation Integration (Phase 4) | Navigation Links Breaking (Minor #10) | Centralize route config, test all navigation states |

---

## Research Confidence Assessment

| Area | Confidence | Rationale |
|------|------------|-----------|
| Railway Deployment | HIGH | Official Railway + Next.js docs, recent community issues (March 2026) |
| Environment Variables | HIGH | Next.js official documentation, multiple verified sources |
| Recharts SSR | HIGH | Official GitHub issues, technical documentation |
| Supabase Integration | MEDIUM | Community docs, official Supabase guides (some generic, not Railway-specific) |
| API Rate Limiting | MEDIUM | FRED official docs, Banxico not specifically verified |
| Time Series Performance | MEDIUM | General PostgreSQL + Recharts best practices, not Supabase-specific benchmarks |
| Print Styling | MEDIUM | Next.js community issues, general web print challenges |

---

## Research Gaps

**Areas where research was inconclusive:**
- Banxico API specific rate limits (documentation in Spanish, rate limits not clearly specified in English sources)
- Optimal TimescaleDB configuration for this specific use case (generic guidance found)
- Actual Railway resource limits and pricing implications for this app size

**Topics needing phase-specific research:**
- Phase 2: Exact Banxico SIE API authentication flow and error handling patterns
- Phase 3: Performance benchmarking with actual IMMERMEX data volumes (how many data points cause lag?)
- Phase 4: Specific print CSS requirements for IMMERMEX report format (multi-page layout, chart placement)

---

## Sources Summary

This research drew from:
- **Official Documentation:** Next.js, Railway, Supabase, FRED API, Recharts
- **Community Issues:** GitHub issues/discussions for Next.js, Recharts, Railway Help Station
- **Technical Articles:** DZone, Medium (verified technical authors), framework-specific guides
- **Best Practice Guides:** Performance optimization, caching strategies, database indexing

All findings verified against multiple sources where possible. Areas marked MEDIUM confidence indicate single-source or unverified claims requiring validation during implementation.
