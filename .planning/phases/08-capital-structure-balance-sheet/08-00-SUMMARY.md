---
phase: 08-capital-structure-balance-sheet
plan: 00
subsystem: testing
tags: [vitest, tdd, trial-balance, balance-sheet, solvency-metrics]

# Dependency graph
requires:
  - phase: 07-cash-flow-liquidity
    provides: Test patterns for financial calculations, TrialBalanceRow type interface
provides:
  - Test fixtures with mock trial balance data covering all balance sheet account ranges
  - Failing test stubs for computeBalanceSheet, computeSolvencyMetrics, computeMonthlyPL, getSolvencyTrafficLight
  - Contract definition for Plan 08-01 implementation
affects: [08-01, 08-02]

# Tech tracking
tech-stack:
  added: []
  patterns: [TDD Wave 0, shared test fixtures, failing-first test stubs]

key-files:
  created:
    - tests/lib/capital/fixtures.ts
    - tests/lib/capital/calculations.test.ts
  modified: []

key-decisions:
  - "Mock trial balance fixtures use 3-segment account code format (AAA-BBB-CCC) consistent with existing system"
  - "Boundary accounts 209 (corto plazo) and 210 (largo plazo) included to test D-05 decision compliance"
  - "P&L computation fixtures use YTD delta pattern established in Phase 05"
  - "15 test cases cover all four calculation functions with edge cases (null handling, zero division)"

patterns-established:
  - "Pattern 1: Shared fixtures in separate file (fixtures.ts) for reuse across test suites"
  - "Pattern 2: Expected values documented inline as comments for clarity"
  - "Pattern 3: Test organization by function (4 describe blocks matching source exports)"

requirements-completed: [CAPT-01, CAPT-02, CAPT-03]

# Metrics
duration: 2min
completed: 2026-03-21
---

# Phase 08 Plan 00: Capital Structure Balance Sheet - Test Stubs Summary

**Shared test fixtures and 15 failing test cases define contract for balance sheet and solvency calculation functions**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-21T21:55:57Z
- **Completed:** 2026-03-21T21:58:09Z
- **Tasks:** 1
- **Files modified:** 2

## Accomplishments

- Created shared mock trial balance fixtures covering all balance sheet account ranges (102-199 assets, 200-299 liabilities, 300-399 capital)
- Added 15 test cases across 4 describe blocks defining expected behavior for all capital calculation functions
- Tests fail as expected (RED phase) - source module @/lib/capital/calculations does not exist yet
- Boundary test data included: account 209 in corto plazo range, account 210 in largo plazo range per D-05 decision

## Task Commits

Each task was committed atomically:

1. **Task 1: Create test fixtures and failing test stubs for all capital calculations** - `c1094cf` (test)

## Files Created/Modified

- `tests/lib/capital/fixtures.ts` - Shared mock TrialBalanceRow arrays with known values for balance sheet and solvency tests (exports mockCurrentTB, mockPriorYearTB, mockPriorMonthTB)
- `tests/lib/capital/calculations.test.ts` - 15 failing test cases across 4 describe blocks (computeBalanceSheet, computeMonthlyPL, computeSolvencyMetrics, getSolvencyTrafficLight)

## Decisions Made

None - followed plan as specified. All design decisions were already captured in the plan from Phase 08 UI-SPEC and VALIDATION.md.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## Known Stubs

No stubs created - this plan only creates test fixtures and failing tests (TDD Wave 0). Implementation will occur in Plan 08-01.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Ready for Plan 08-01 (implementation). Test contract is complete:
- All 4 calculation functions have test coverage
- Expected values documented with inline comments
- Boundary cases included (null handling, zero division, account range boundaries)
- Tests verified to fail (source module missing)

---
*Phase: 08-capital-structure-balance-sheet*
*Completed: 2026-03-21*

## Self-Check: PASSED

Files created:
✓ tests/lib/capital/fixtures.ts exists
✓ tests/lib/capital/calculations.test.ts exists

Commit exists:
✓ c1094cf found in git log

Test structure:
✓ 4 describe blocks found
✓ 15 it() test cases found
✓ 3 fixture exports (mockCurrentTB, mockPriorYearTB, mockPriorMonthTB)

Test failure verified:
✓ Tests fail with "Cannot find package '@/lib/capital/calculations'" (expected RED phase)
