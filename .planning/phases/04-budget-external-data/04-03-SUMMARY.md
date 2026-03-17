---
phase: 04-budget-external-data
plan: 03
subsystem: infra
tags: [railway, cron, banxico, fred, external-data, api, navbar]

# Dependency graph
requires:
  - phase: 04-01
    provides: Migrations 00007 and 00008 with external_data table and get_latest_external_data RPC
provides:
  - Railway cron service for daily Banxico FIX USD/MXN and FRED Brent/Gas data fetching
  - Navbar header indicators displaying latest external data values
  - Cached API route (/api/external-data) with 24-hour revalidation
  - Graceful degradation when APIs fail or data unavailable
affects: [05-dashboard-ui, 06-comparative-metrics]

# Tech tracking
tech-stack:
  added: [railway-cron, native fetch, ts-node]
  patterns: [graceful-degradation, upsert-idempotency, 24h-cache, cron-service]

key-files:
  created:
    - railway-cron/fetch-external-data.ts
    - railway-cron/package.json
    - railway-cron/tsconfig.json
    - railway-cron/.env.example
    - src/app/api/external-data/route.ts
    - src/components/ExternalDataIndicators.tsx
  modified:
    - src/app/layout.tsx

key-decisions:
  - "Use separate railway-cron/ directory for cron service with its own package.json (isolated from main app)"
  - "Fetch last 7 days by default, support BACKFILL=true env var for 3-year initial load"
  - "Exit with code 0 even on API failure to prevent Railway retry loops (graceful degradation)"
  - "Use upsert with onConflict: 'series_id,date' for idempotent data insertion"
  - "Display nothing in navbar when data unavailable (silent graceful degradation)"
  - "Use Banxico DD/MM/YYYY date format and FRED YYYY-MM-DD format in fetch logic"

patterns-established:
  - "Cron service pattern: separate directory, minimal dependencies, exit 0 on partial failure"
  - "External data fetching: parallel Promise.all for multiple APIs, timeout via AbortSignal"
  - "Graceful degradation: return empty array on error, upsert only successful data, show nothing in UI if unavailable"
  - "Route segment config for caching: export const revalidate = 86400 for 24-hour cache"

requirements-completed: [DATA-06]

# Metrics
duration: 5 min
completed: 2026-03-16
---

# Phase 4 Plan 3: External Data Cron & UI Summary

**Railway cron service for daily Banxico FIX USD/MXN and FRED Brent/Gas fetching with navbar indicators showing latest cached values**

## Performance

- **Duration:** 5 min
- **Started:** 2026-03-16T23:49:00Z (estimate from git log)
- **Completed:** 2026-03-16T23:54:00Z (estimate from git log)
- **Tasks:** 3 (2 auto + 1 checkpoint)
- **Files modified:** 7 (4 created, 3 modified)

## Accomplishments

- Railway cron service ready for deployment with Banxico + FRED data fetchers
- Navbar header indicators displaying FIX USD/MXN, Brent Crude Oil, and Natural Gas prices
- API route with 24-hour cache serving latest external data
- Graceful degradation throughout: silent failures, empty UI when unavailable, exit 0 for Railway retries

## Task Commits

Each task was committed atomically:

1. **Task 1: Create Railway cron service for Banxico and FRED API fetching** - `38b662a` (feat)
2. **Task 2: Create navbar header indicators and API route for external data** - `4bb9be1` (feat)
3. **Task 3: Verify navbar indicators and cron service readiness** - N/A (checkpoint - approved)

## Files Created/Modified

**Created:**
- `railway-cron/fetch-external-data.ts` - Main cron script with Banxico FIX and FRED Brent/Gas fetchers, handles DD/MM/YYYY and YYYY-MM-DD formats
- `railway-cron/package.json` - Minimal cron service package with @supabase/supabase-js, typescript, ts-node
- `railway-cron/tsconfig.json` - ES2022 target with ESNext modules for native fetch
- `railway-cron/.env.example` - API key placeholders (BANXICO_TOKEN, FRED_API_KEY, Supabase credentials)
- `src/app/api/external-data/route.ts` - Cached API route calling get_latest_external_data RPC
- `src/components/ExternalDataIndicators.tsx` - Client component for navbar display with locale-formatted values

**Modified:**
- `src/app/layout.tsx` - Added ExternalDataIndicators to navbar

## Decisions Made

1. **Separate cron directory:** Created railway-cron/ as isolated service with its own package.json to keep main app dependencies lean
2. **Backfill support:** Default 7-day fetch for daily cron, BACKFILL=true env var fetches 3 years for initial load
3. **Graceful degradation strategy:** Exit code 0 even on API failure (prevents Railway retry loops), show nothing in UI when data unavailable
4. **Date format handling:** Implemented separate parsers for Banxico DD/MM/YYYY and FRED YYYY-MM-DD formats
5. **Idempotent upsert:** Use onConflict: 'series_id,date' to handle re-runs without duplicates
6. **24-hour cache:** Route segment config with revalidate=86400 and Cache-Control headers for CDN caching

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None - all tasks completed smoothly. User confirmed navbar renders correctly and API route responds with JSON.

## User Setup Required

**External services require manual configuration.** See [04-USER-SETUP.md](./04-USER-SETUP.md) for:
- Railway cron service deployment (schedule: '0 12 * * 1-5' - noon UTC weekdays)
- Supabase migrations 00007 and 00008 (already applied by user)
- Environment variables (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, API keys)
- Verification commands (manual backfill, check data insertion)

Note: User has already applied migrations 00007 and 00008 during checkpoint verification.

## Next Phase Readiness

Railway cron service ready for deployment. Navbar indicators will populate automatically once cron runs. Next plan (phase completion) can proceed.

All 3 plans in Phase 4 now complete. Ready for phase transition to Phase 5.

## Self-Check: PASSED

All key files verified:
- FOUND: railway-cron/fetch-external-data.ts
- FOUND: src/components/ExternalDataIndicators.tsx
- FOUND: src/app/api/external-data/route.ts

All commits verified:
- FOUND: 38b662a (Task 1)
- FOUND: 4bb9be1 (Task 2)

---
*Phase: 04-budget-external-data*
*Completed: 2026-03-16*
