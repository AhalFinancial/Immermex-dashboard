---
phase: 11-railway-production-deployment
plan: 01
subsystem: deployment
tags: [railway, next.js, standalone, health-check]
completed: 2026-03-23T20:07:42Z
duration_seconds: 634

dependency_graph:
  requires: []
  provides:
    - standalone-build-output
    - health-check-endpoint
  affects:
    - railway-deployment-config

tech_stack:
  added: []
  patterns:
    - Next.js standalone output mode
    - Railway health check pattern
    - outputFileTracingRoot configuration

key_files:
  created:
    - src/app/api/health/route.ts
  modified:
    - next.config.ts
    - package.json
    - src/app/inventory/components/InventoryHistoricalChart.tsx
    - src/components/charts/ComboChart.tsx
    - src/lib/sales/types.ts

decisions:
  - Use outputFileTracingRoot to fix standalone directory nesting
  - Keep health check simple (no DB queries) for fast Railway monitoring
  - Use force-dynamic to prevent health check response caching

metrics:
  tasks_completed: 2
  tasks_total: 2
  files_created: 1
  files_modified: 5
  commits: 2
  test_coverage_delta: 0
---

# Phase 11 Plan 01: Railway Production Configuration Summary

**One-liner:** Next.js standalone output (76MB builds) with /api/health endpoint for Railway deployment monitoring

## What Was Built

This plan configured Next.js for Railway production deployment by:

1. **Standalone output mode** - Reduced build size from 1.3GB to ~76MB by outputting a minimal production server bundle in `.next/standalone/`
2. **Health check endpoint** - Created `/api/health` route that returns HTTP 200 with JSON status for Railway's deployment health monitoring
3. **Build configuration fixes** - Set `outputFileTracingRoot` to prevent nested standalone directory structure caused by multiple lockfiles in workspace

The application is now ready for Railway deployment with optimized build output and proper health monitoring.

## Tasks Completed

### Task 1: Configure standalone output and update start script
- **Commit:** 15bc84c
- **Status:** Complete
- **Modified:** next.config.ts, package.json, 3 TypeScript fixes
- **Outcome:**
  - Added `output: "standalone"` to next.config.ts
  - Added `outputFileTracingRoot: path.join(__dirname)` to fix workspace root detection
  - Updated start script to `node .next/standalone/server.js`
  - Build verified producing `.next/standalone/server.js` at correct location
  - Fixed 3 pre-existing TypeScript errors blocking build (see Deviations)

### Task 2: Create /api/health endpoint for Railway monitoring
- **Commit:** 7eb6a20
- **Status:** Complete
- **Created:** src/app/api/health/route.ts
- **Outcome:**
  - Simple GET endpoint returning `{status: "ok", timestamp, service}`
  - No database dependencies for fast health checks
  - Uses `force-dynamic` to prevent caching
  - Verified in build output as dynamic route

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] TypeScript error in InventoryHistoricalChart Tooltip formatter**
- **Found during:** Task 1 build verification
- **Issue:** Tooltip formatter type signature didn't match Recharts' expected type - `name` parameter typed as `string` but should accept `NameType | undefined` (which includes `number`)
- **Fix:** Changed formatter signature from `(value: unknown, name: string)` to `(value: any, name: any)` matching pattern used in other components like ClientMonthlyChart
- **Files modified:** src/app/inventory/components/InventoryHistoricalChart.tsx
- **Commit:** Included in 15bc84c

**2. [Rule 3 - Blocking] Missing TopProduct interface in sales types**
- **Found during:** Task 1 build verification (after fixing #1)
- **Issue:** TopProductsTable.tsx imports `TopProduct` type from `@/lib/sales/types` but interface doesn't exist, causing compilation error
- **Fix:** Added TopProduct interface to sales types matching the component's usage pattern (product_name, current_ton, current_mxn, prior_year_ton, prior_year_mxn, yoy_delta_pct)
- **Files modified:** src/lib/sales/types.ts
- **Commit:** Included in 15bc84c

**3. [Rule 3 - Blocking] TypeScript error in ComboChart Bar label formatter**
- **Found during:** Task 1 build verification (after fixing #2)
- **Issue:** Bar label formatter typed as `(v: number)` but Recharts expects `LabelFormatter` which accepts `RenderableText` (can be undefined)
- **Fix:** Changed formatter signature to `(v: any)` with type guard `typeof v === 'number' ? v : 0` matching Recharts patterns
- **Files modified:** src/components/charts/ComboChart.tsx
- **Commit:** Included in 15bc84c

**4. [Rule 3 - Blocking] Nested standalone directory structure**
- **Found during:** Task 1 verification
- **Issue:** Next.js created standalone output at `.next/standalone/AHAL/IMMERMEX/server.js` instead of `.next/standalone/server.js` due to detecting wrong workspace root (multiple lockfiles warning)
- **Fix:** Added `outputFileTracingRoot: path.join(__dirname)` to next.config.ts to explicitly set project root, imported `path` module
- **Files modified:** next.config.ts
- **Commit:** Included in 15bc84c

All deviations were Rule 3 auto-fixes (blocking issues preventing task completion). No architectural changes or user decisions required.

## Verification Results

- ✅ `npm run build` completes successfully
- ✅ `.next/standalone/server.js` exists at correct location
- ✅ Build output shows `/api/health` as dynamic route (132B size)
- ✅ No workspace root warning in build (outputFileTracingRoot fixed it)
- ✅ All existing routes still compile correctly

## Known Stubs

None. This plan adds infrastructure configuration, not UI features.

## Next Steps

The codebase is now configured for Railway deployment. Next plan (11-02) will:
1. Create Railway project and configure environment variables
2. Deploy the railway-cron service for external data population
3. Deploy the main Next.js application
4. Verify health check endpoint responds in production

## Self-Check: PASSED

**Files created:**
```bash
$ ls -lh src/app/api/health/route.ts
-rw-r--r-- 1 eduar 197609 278 Mar 23 14:06 src/app/api/health/route.ts
```
FOUND: src/app/api/health/route.ts

**Commits exist:**
```bash
$ git log --oneline --all | grep -E "(15bc84c|7eb6a20)"
15bc84c feat(11-01): configure Next.js standalone output and fix TypeScript errors
7eb6a20 feat(11-01): add /api/health endpoint for Railway monitoring
```
FOUND: 15bc84c
FOUND: 7eb6a20

**Modified files verified:**
- next.config.ts: Contains `output: "standalone"` and `outputFileTracingRoot`
- package.json: Start script is `node .next/standalone/server.js`
- src/app/api/health/route.ts: Health endpoint with correct exports and JSON response

All artifacts confirmed on disk and in git history.
