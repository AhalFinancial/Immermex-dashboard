---
phase: 8
slug: capital-structure-balance-sheet
status: draft
nyquist_compliant: true
wave_0_complete: true
created: 2026-03-21
---

# Phase 8 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest |
| **Config file** | vitest.config.ts |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run --reporter=verbose` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose`
- **After every plan wave:** Run `npx vitest run --reporter=verbose`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 08-00-01 | 00 | 0 | CAPT-01/02/03 | stub | `npx vitest run tests/lib/capital` | W0 creates | ⬜ pending |
| 08-01-01 | 01 | 1 | CAPT-01 | unit | `npx vitest run tests/lib/capital` | ✅ W0 | ⬜ pending |
| 08-01-02 | 01 | 1 | CAPT-02/03 | unit | `npx vitest run tests/lib/capital` | ✅ W0 | ⬜ pending |
| 08-01-03 | 01 | 1 | CAPT-03 | unit | `npx vitest run tests/lib/capital` | ✅ W0 | ⬜ pending |
| 08-02-01 | 02 | 2 | CAPT-01 | type-check | `npx tsc --noEmit` | N/A | ⬜ pending |
| 08-02-02 | 02 | 2 | CAPT-01/02/03 | type-check | `npx tsc --noEmit` | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `tests/lib/capital/fixtures.ts` — shared test fixtures (mock trial balance rows)
- [x] `tests/lib/capital/calculations.test.ts` — stubs for computeBalanceSheet, computeMonthlyPL, computeSolvencyMetrics, getSolvencyTrafficLight

*Wave 0 addressed by Plan 08-00. Test stubs created before implementation (Nyquist compliant).*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Balance sheet table renders with correct hierarchy | CAPT-01 | Visual layout verification | Navigate to /capital, verify 2-level hierarchy with Activo/Pasivo/Capital sections |
| Composition bars show correct proportions | CAPT-01 | Visual chart verification | Verify stacked bars match table values |
| Traffic light colors on solvency cards | CAPT-03 | Visual styling verification | Check red/yellow/green matches threshold ranges |
| 12-month trend chart renders all 5 ratios | CAPT-03 | Visual chart verification | Verify line chart shows all solvency ratios with legend |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 15s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved
