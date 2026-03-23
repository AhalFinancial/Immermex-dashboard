---
phase: 11
slug: railway-production-deployment
status: draft
nyquist_compliant: true
wave_0_complete: true
created: 2026-03-22
---

# Phase 11 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (existing) |
| **Config file** | vitest.config.ts |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run --reporter=verbose` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose`
- **After every plan wave:** Run `npx vitest run --reporter=verbose`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 5 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 11-01-01 | 01 | 1 | DEPLOY-01 | integration | `next build` exits 0 with standalone output | ✅ build | ⬜ pending |
| 11-01-02 | 01 | 1 | DEPLOY-03 | integration | `curl /api/health` returns 200 | ✅ build | ⬜ pending |
| 11-02-01 | 02 | 2 | DEPLOY-02 | manual | Verify env vars in Railway dashboard | N/A | ⬜ pending |
| 11-02-02 | 02 | 2 | DEPLOY-04 | manual | Verify cron service running in Railway | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

*Phase 11 is infrastructure/deployment — automated verification happens through actual build and deployment processes. Unit tests for build configuration would duplicate what `next build` already verifies. The build command IS the test. Wave 0 test stubs are not needed.*

- [x] `next build` with standalone output serves as integration test for DEPLOY-01
- [x] `/api/health` endpoint verified through actual HTTP request during deployment for DEPLOY-03

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| App accessible via Railway HTTPS URL | DEPLOY-01 | Requires live Railway deployment | Deploy to Railway, access generated URL in browser |
| Env vars configured in Railway | DEPLOY-02 | Railway dashboard configuration | Check Railway dashboard Variables tab for all required vars |
| Cron service running on schedule | DEPLOY-04 | Requires Railway cron scheduler | Check Railway dashboard for cron service status and logs |
| External data populated | DEPLOY-04 | Requires live cron execution | Query external_data table for recent FIX/Brent/Gas entries |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 5s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
