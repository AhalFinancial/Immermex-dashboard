---
phase: 10
slug: visualization-filtering
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-21
---

# Phase 10 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 4.1.0 |
| **Config file** | vitest.config.ts |
| **Quick run command** | `npm test` |
| **Full suite command** | `npm test -- --run` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm test` (targeted test for modified files)
- **After every plan wave:** Run `npm test -- --run` (full suite)
- **Before `/gsd:verify-work`:** Full suite must be green + manual print preview
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 10-01-01 | 01 | 0 | VIZ-01 | unit | `npm test src/app/sales/components/ComboChart.test.tsx` | ❌ W0 | ⬜ pending |
| 10-01-02 | 01 | 0 | VIZ-02 | unit | `npm test src/app/sales/components/ComboChart.test.tsx` | ❌ W0 | ⬜ pending |
| 10-01-03 | 01 | 0 | FILT-03 | unit | `npm test src/components/filters/EntityFilterBar.test.tsx` | ❌ W0 | ⬜ pending |
| 10-01-04 | 01 | 0 | VIZ-03 | unit | `npm test src/lib/filters/cascading.test.ts` | ❌ W0 | ⬜ pending |
| 10-02-01 | 02 | 1 | VIZ-01 | integration | `npm test -- --run` | ❌ W0 | ⬜ pending |
| 10-02-02 | 02 | 1 | FILT-01 | unit | Existing tests (Phases 5-6) | ✅ | ⬜ pending |
| 10-02-03 | 02 | 1 | FILT-02 | unit | Existing tests (Phases 5-6) | ✅ | ⬜ pending |
| 10-03-01 | 03 | 2 | VIZ-04 | manual | Browser print preview | Manual | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/app/sales/components/ComboChart.test.tsx` — stubs for VIZ-01, VIZ-02 (combo chart rendering, YTD line overlay)
- [ ] `src/lib/filters/cascading.test.ts` — stubs for VIZ-03 (cascading filter logic)
- [ ] `src/components/filters/EntityFilterBar.test.tsx` — stubs for FILT-03 (multi-select URL param sync)
- [ ] Framework install: N/A — Vitest already configured

*Existing infrastructure covers FILT-01 and FILT-02 (PeriodSelector, ScenarioSelector tests from Phases 5-6).*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Report page print layout with page breaks | VIZ-04 | CSS @media print can only be verified in browser print preview | 1. Navigate to /report 2. Ctrl+P 3. Verify sections break between pages 4. Verify charts don't split across pages |
| Sidebar hover expansion | D-24 | CSS transition behavior requires visual verification | 1. Hover over collapsed sidebar 2. Verify labels appear with smooth transition 3. Verify content doesn't shift |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
