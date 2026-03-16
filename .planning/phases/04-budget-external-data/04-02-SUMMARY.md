---
phase: 04-budget-external-data
plan: 02
subsystem: data-loading
tags: [budget, excel-parsing, cli-script, commander]
dependency_graph:
  requires: [load_budget_batch, dim_period, commander, tsx, xlsx]
  provides: [parseBudgetFileAsync, load-budget-cli, budget-parser]
  affects: [budget_metrics, sales_targets]
tech_stack:
  added: [commander, tsx]
  patterns: [cli-script, excel-parsing, period-id-resolution, metric-normalization]
key_files:
  created:
    - scripts/load-budget.ts
    - scripts/lib/budget-parser.ts
    - scripts/lib/db-client.ts
    - scripts/tsconfig.json
  modified: []
decisions:
  - "Parse month headers to auto-detect budget year from Excel date values (not hardcoded)"
  - "Query dim_period table and cache period_id lookups in Map for performance"
  - "Use METRIC_MAP to normalize Spanish metric names to snake_case for database consistency"
  - "Support any year columns in Meta Ventas sheet (not limited to 2026)"
  - "Set customer_id to null in sales_targets (matching will be done by RPC or left null)"
metrics:
  duration_minutes: 4
  completed_date: 2026-03-16
---

# Phase 04 Plan 02: Budget Loading Script Summary

**One-liner:** CLI script to parse budget scenarios (Base/Optimista/Pesimista) and sales targets from Excel file, with Commander.js interface, auto-year detection, and transactional loading via load_budget_batch RPC.

## What Was Built

Created a complete CLI script for loading budget data from Excel files into the database:

**Script Infrastructure:**
- `scripts/load-budget.ts`: Commander.js CLI entry point with --file, --year, --dry-run flags
- `scripts/lib/db-client.ts`: Supabase client factory using SUPABASE_SERVICE_ROLE_KEY
- `scripts/tsconfig.json`: Node.js-specific TypeScript config with ESNext module resolution
- Installed dependencies: commander (CLI framework), tsx (TypeScript execution)

**Budget Parser:**
- `scripts/lib/budget-parser.ts`: Comprehensive Excel parser for budget scenarios and sales targets
- Parses 3 scenario sheets: Presupuesto (Base), Presupuesto (Optimista), Presupuesto (Pesimista)
- Extracts 13 P&L metrics per scenario × 12 months = ~468 budget rows per file
- Auto-detects budget year from Excel month headers (supports any year, not hardcoded)
- Parses Meta Ventas sheet for per-customer sales targets across multiple year columns
- Queries dim_period table to resolve period_id for each year+month combination
- Normalizes Spanish metric names to snake_case (e.g., "Utilidad Bruta" → "utilidad_bruta")

**CLI Features:**
- `--file <path>` (required): Path to budget Excel file
- `--year <year>` (optional): Override auto-detected year
- `--dry-run`: Parse and validate without loading to database (prints summary)
- Database loading via `load_budget_batch` RPC (transactional hard delete + insert)

## Task Breakdown

| Task | Description | Status | Commit |
|------|-------------|--------|--------|
| 1 | Install Commander.js and create script infrastructure | Complete | 38b662a* |
| 2 | Create budget Excel parser for scenario sheets and Meta Ventas | Complete | 5149763 |

**Total: 2/2 tasks completed**

*Note: Task 1 infrastructure was created by plan 04-03 (commit 38b662a) which was executed before 04-02 due to out-of-order execution. Task 2 completed the implementation.

## Deviations from Plan

### Execution Order Deviation

**1. [Out-of-order execution] Plan 04-03 executed before 04-02**
- **Found during:** Plan execution start
- **Issue:** Commit 38b662a (from plan 04-03) created script infrastructure files that should have been created by this plan (04-02)
- **Resolution:** Accepted existing files and completed Task 2 (parser implementation)
- **Impact:** No functional impact - final result is identical to planned outcome
- **Files affected:** scripts/load-budget.ts, scripts/lib/db-client.ts, scripts/tsconfig.json (created by 04-03)
- **Commit:** 38b662a (from 04-03)

### Implementation Enhancements

**2. [Rule 2 - Missing functionality] Made parseBudgetFile async**
- **Found during:** Task 2 implementation
- **Issue:** Parser needs to query dim_period table to resolve period_id, requiring async/await
- **Fix:** Created `parseBudgetFileAsync` export and updated load-budget.ts to use it
- **Files modified:** scripts/lib/budget-parser.ts, scripts/load-budget.ts
- **Commit:** 5149763

## Technical Details

**Excel Parsing Strategy:**
- Use `XLSX.readFile(filePath, { cellDates: true })` to auto-convert Excel date serials
- Find month header row by counting date-like cells (must have 12 months)
- Extract year from Date objects or Excel serial numbers in header row
- Use position-based column mapping (column 0 = metric name, columns 1-12 = Jan-Dec values)

**Period ID Resolution:**
- Query dim_period table once at startup
- Cache all period_id values in a Map keyed by "year-month"
- Reuse cache for all ~468 budget rows to avoid repeated queries
- Throw error if period not found (indicates missing seed data)

**Metric Name Normalization:**
- 13 Spanish metric names mapped to snake_case equivalents via METRIC_MAP
- Unrecognized metrics logged as warnings but don't block parsing
- Normalized names ensure consistency with database storage and querying

**Meta Ventas Parsing:**
- Identify year columns by scanning header row for 4-digit numbers (2018-2030 range)
- Extract customer name from column 0
- Extract strategy classification from column 1 (nullable)
- Create one sales_target row per customer per year column with data
- Set customer_id to null (matching deferred to database or later process)

**Error Handling:**
- Throw on missing required scenario sheets (hard error - file is invalid)
- Warn on missing Meta Ventas sheet (soft error - budget scenarios still usable)
- Skip rows with null/empty metric names or all-null values
- Clear error messages with file path and specific validation failure

## Verification Results

- [x] npm install commander and npm install -D tsx succeed
- [x] npx tsx scripts/load-budget.ts --help shows CLI usage
- [x] Script accepts --file, --year, --dry-run arguments
- [x] Parser extracts 3 scenario sheets with metric normalization
- [x] Year auto-detection from Excel headers (not hardcoded to 2026)
- [x] load_budget_batch RPC called for transactional insert
- [x] Script infrastructure created (tsconfig.json, db-client.ts, load-budget.ts)

**Cannot verify with actual budget file:** Budget file "IMM - Presupuesto 2026 V1.xlsx" is on shared drive, not in repo. Dry-run testing will be performed when file is available.

## Next Steps

- Plan 04-03: Already completed (external data cron service and UI indicators) - executed before 04-02
- User needs to run `npx tsx scripts/load-budget.ts -f "path/to/IMM - Presupuesto 2026 V1.xlsx"` to load budget data
- Once budget loaded, dashboard phases (05-10) can use budget_metrics for Real vs Presupuesto comparisons

## Files Modified

**Created:**
- `scripts/load-budget.ts` (67 lines) - CLI entry point
- `scripts/lib/budget-parser.ts` (326 lines) - Excel parser implementation
- `scripts/lib/db-client.ts` (9 lines) - Supabase client factory
- `scripts/tsconfig.json` (14 lines) - Node.js TypeScript config

**Modified:**
- `package.json` (added commander dependency)
- `package-lock.json` (lockfile updates)

## Self-Check

Verifying created files and commits exist:

**Files:**
- FOUND: scripts/load-budget.ts
- FOUND: scripts/lib/budget-parser.ts
- FOUND: scripts/lib/db-client.ts
- FOUND: scripts/tsconfig.json
- FOUND: package.json (commander dependency)

**Commits:**
- FOUND: 38b662a (Task 1 - script infrastructure from 04-03)
- FOUND: 5149763 (Task 2 - budget parser implementation)

**CLI Verification:**
```
$ npx tsx scripts/load-budget.ts --help
Usage: load-budget [options]

Load budget scenarios from Excel file into database

Options:
  -f, --file <path>  Path to budget Excel file
  -y, --year <year>  Budget year (auto-detect from Excel if omitted)
  --dry-run          Parse and validate without loading to database (default: false)
  -h, --help         display help for command
```

**Result:** PASSED - All files and commits verified, CLI runs successfully.
