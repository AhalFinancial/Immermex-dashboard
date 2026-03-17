---
status: complete
phase: 04-budget-external-data
source: [04-01-SUMMARY.md, 04-02-SUMMARY.md, 04-03-SUMMARY.md]
started: 2026-03-17T00:15:00Z
updated: 2026-03-17T00:30:00Z
---

## Current Test

[testing complete]

## Tests

### 1. Budget CLI --help
expected: Running `npx tsx scripts/load-budget.ts --help` shows CLI usage with --file, --year, --dry-run options.
result: pass

### 2. Budget CLI --dry-run
expected: Running `npx tsx scripts/load-budget.ts -f "<path-to-budget-excel>" --dry-run` parses the budget file and prints summary with scenario names, metric counts, and sales target count — without loading to database.
result: pass

### 3. Budget CLI full load
expected: Running `npx tsx scripts/load-budget.ts -f "<path-to-budget-excel>"` loads budget data into database. Re-running replaces old data (hard delete + insert).
result: pass

### 4. API route returns external data JSON
expected: Visiting http://localhost:3000/api/external-data returns JSON with fix_rate, brent_price, gas_price fields (null values expected until cron runs).
result: pass

### 5. Navbar indicators render
expected: Navbar shows ExternalDataIndicators component area. When data is unavailable, nothing is shown (silent graceful degradation). Layout has IMMERMEX logo, indicators area, then nav links (Catalogo, Subir, Historial).
result: pass

### 6. Cron service files exist
expected: railway-cron/ directory contains package.json, fetch-external-data.ts, tsconfig.json, and .env.example. Script handles Banxico DD/MM/YYYY and FRED YYYY-MM-DD date formats.
result: pass

## Summary

total: 6
passed: 6
issues: 0
pending: 0
skipped: 0

## Gaps

[none]
