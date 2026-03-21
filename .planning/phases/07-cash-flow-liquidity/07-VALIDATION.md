---
phase: 7
slug: cash-flow-liquidity
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-21
---

# Phase 7 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | None detected — Wave 0 must install Vitest |
| **Config file** | None — Wave 0 installs |
| **Quick run command** | `npx vitest run tests/lib/cashflow/` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run tests/lib/cashflow/`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 07-01-01 | 01 | 0 | ALL | infra | `npx vitest --version` | ❌ W0 | ⬜ pending |
| 07-01-02 | 01 | 1 | CASH-01 | unit | `npx vitest run tests/lib/cashflow/cash-flow.test.ts` | ❌ W0 | ⬜ pending |
| 07-01-03 | 01 | 1 | CASH-02 | unit | `npx vitest run tests/lib/cashflow/liquidity.test.ts` | ❌ W0 | ⬜ pending |
| 07-01-04 | 01 | 1 | CASH-03 | unit | `npx vitest run tests/lib/cashflow/break-even.test.ts` | ❌ W0 | ⬜ pending |
| 07-02-01 | 02 | 2 | CASH-01 | smoke | Manual — cash flow page renders | ❌ W0 | ⬜ pending |
| 07-02-02 | 02 | 2 | CASH-04 | smoke | Manual — waterfall chart renders | ❌ W0 | ⬜ pending |
| 07-02-03 | 02 | 2 | CASH-02 | smoke | Manual — liquidity metrics render | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] Install Vitest: `npm install -D vitest @testing-library/react`
- [ ] Create `vitest.config.ts` with TypeScript and path alias support
- [ ] Create `tests/lib/cashflow/cash-flow.test.ts` — stubs for CASH-01
- [ ] Create `tests/lib/cashflow/liquidity.test.ts` — stubs for CASH-02
- [ ] Create `tests/lib/cashflow/break-even.test.ts` — stubs for CASH-03
- [ ] Add test scripts to package.json: `"test": "vitest"`, `"test:run": "vitest run"`

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Waterfall chart colors (positive=green, negative=red, total=blue) | CASH-04 | Visual rendering | Open /cash-flow, verify bar colors match legend |
| Break-even gauge indicator position | CASH-03 | Visual rendering | Open /cash-flow, verify gauge shows current vs break-even |
| Cash flow waterfall cumulative totals | CASH-04 | Visual layout | Open /cash-flow, verify waterfall bars stack correctly from opening to closing |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
