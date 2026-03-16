---
phase: 02-excel-etl-pipeline
plan: 03
subsystem: frontend
tags: [upload-ui, server-actions, drag-drop, react-dropzone, state-machine, period-confirmation]

# Dependency graph
requires:
  - phase: 02-01
    provides: "Excel parsing library with SheetJS, Zod validators, period detection"
  - phase: 02-02
    provides: "Transactional batch loading RPC functions with version tracking"
provides:
  - "Complete upload page at /upload with drag-and-drop UI"
  - "Server Actions for 2-step upload flow (validate & preview, confirm & load)"
  - "Period confirmation dialog with re-upload warnings and row count diff"
  - "Success summary and validation error display components"
affects: [upload-history, data-pipeline, user-workflow]

# Tech tracking
tech-stack:
  added: ["react-dropzone integration", "Next.js Server Actions pattern", "State machine UI pattern"]
  patterns: ["2-step upload flow (validate → confirm → load)", "Stateless Server Actions with data roundtrip", "Grouped validation error display"]

key-files:
  created:
    - "src/app/upload/actions.ts"
    - "src/app/upload/page.tsx"
    - "src/app/upload/components/FileDropzone.tsx"
    - "src/app/upload/components/PeriodConfirmation.tsx"
    - "src/app/upload/components/UploadSummary.tsx"
    - "src/app/upload/components/ValidationErrors.tsx"
  modified:
    - "types/database.types.ts"

key-decisions:
  - "Use 2-step Server Action flow: validateAndPreview returns parsed data, confirmAndLoad receives it back (stateless)"
  - "Implement state machine for upload flow: idle → validating → preview → confirming → success/error"
  - "Auto-expand first sheet in ValidationErrors for better UX"
  - "Show destructive warning and row count diff on re-upload confirmation"
  - "Update database types to include RPC functions and row_counts JSONB field"

patterns-established:
  - "Server Actions for multi-step flows: return preview data, accept it back on confirmation"
  - "State machine pattern for complex UI flows with multiple async steps"
  - "Grouped error display with expandable sections per sheet"
  - "Success card with inline summary (user stays on upload page per requirement)"

requirements-completed: [DATA-01, DATA-02, DATA-07]

# Metrics
duration: 7min
completed: 2026-03-16
---

# Phase 02 Plan 03: Upload Page with Server Actions Summary

**Complete upload page at /upload with drag-and-drop UI, period confirmation, and Server Actions for 2-step upload flow (validate & preview, confirm & load)**

## Performance

- **Duration:** 7 minutes
- **Started:** 2026-03-16T05:21:38Z
- **Completed:** 2026-03-16T05:28:54Z
- **Tasks:** 3
- **Files created:** 6
- **Files modified:** 1

## Accomplishments

- Created Server Actions for 2-step upload flow: validateAndPreview and confirmAndLoad
- Implemented FileDropzone component with react-dropzone for drag-and-drop .xlsx upload
- Built PeriodConfirmation dialog with re-upload warnings and row count comparison table
- Created UploadSummary success card showing period, version, and per-sheet row counts
- Implemented ValidationErrors component with grouped expandable error display
- Orchestrated complete upload flow with state machine pattern in page.tsx
- Updated database types to include RPC functions and row_counts JSONB field
- All user decisions implemented: all-or-nothing validation, stay on page after success, period confirmation before loading

## Task Commits

Each task was committed atomically:

1. **Task 1: Create Server Actions for upload processing** - `f0d55e7` (feat)
2. **Task 2: Create upload UI components** - `ab30b5d` (feat)
3. **Task 3: Create upload page orchestrating full flow** - `7584504` (feat)

## Files Created/Modified

**Created:**
- `src/app/upload/actions.ts` - Server Actions for validateAndPreview, confirmAndLoad, checkExistingBatch
- `src/app/upload/page.tsx` - Upload page with state machine orchestrating complete flow
- `src/app/upload/components/FileDropzone.tsx` - Drag-and-drop zone using react-dropzone
- `src/app/upload/components/PeriodConfirmation.tsx` - Dialog for period confirmation with re-upload diff
- `src/app/upload/components/UploadSummary.tsx` - Post-upload success card with row counts
- `src/app/upload/components/ValidationErrors.tsx` - Expandable error display grouped by sheet

**Modified:**
- `types/database.types.ts` - Added RPC function types (load_batch_data, delete_batch_data, get_upload_history) and row_counts field to upload_batches

## Decisions Made

1. **2-step Server Action flow:** Implemented stateless Server Actions where validateAndPreview returns parsed data to client, and confirmAndLoad receives it back on user confirmation. This avoids server-side session storage while keeping validation logic on server.

2. **State machine UI pattern:** Used explicit state machine (idle → validating → preview → confirming → success/error) for clear flow control and appropriate loading states at each step.

3. **Database type updates:** Extended Database type definition to include RPC functions with proper Args/Returns types, enabling type-safe Server Action calls to Supabase RPC.

4. **Auto-expand first error sheet:** ValidationErrors component auto-expands the first sheet with errors for immediate visibility while keeping others collapsed for cleaner UX.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Fixed TypeScript compilation errors in Server Actions**
- **Found during:** Task 1 (npx tsc --noEmit after creating actions.ts)
- **Issue:** Supabase query results inferred as `never` type due to missing RPC function definitions in database types, causing property access errors for `version` and `row_counts`
- **Fix:** Updated types/database.types.ts to include Functions section with load_batch_data, delete_batch_data, and get_upload_history RPC definitions. Added row_counts field to upload_batches table Row/Insert/Update types. Used type assertions for query results to handle Json type from Supabase.
- **Files modified:** types/database.types.ts, src/app/upload/actions.ts
- **Verification:** npx tsc --noEmit passes successfully, npm run build succeeds
- **Committed in:** f0d55e7 (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking TypeScript issue)
**Impact on plan:** Type system extension was necessary for type-safe RPC calls. No scope creep - fixed missing type definitions to enable plan execution.

## Issues Encountered

None beyond the auto-fixed TypeScript compilation issue above.

## User Setup Required

None - all dependencies already installed in plan 02-01.

## Next Phase Readiness

**Ready for Phase 02 Plan 04 (Upload History View):**
- Upload page complete at /upload with full flow working
- Server Actions handle validation, preview, and loading
- All 4 UI components functional and composable
- Success summary includes "View upload history" link to /upload/history
- RPC function types defined for get_upload_history integration

**No blockers.** The upload flow is complete and ready for end-to-end testing. Upload history view can now be built on top of this foundation.

## Self-Check: PASSED

**Files created verification:**
```
FOUND: src/app/upload/actions.ts
FOUND: src/app/upload/page.tsx
FOUND: src/app/upload/components/FileDropzone.tsx
FOUND: src/app/upload/components/PeriodConfirmation.tsx
FOUND: src/app/upload/components/UploadSummary.tsx
FOUND: src/app/upload/components/ValidationErrors.tsx
```

**Commits verification:**
```
FOUND: f0d55e7 (Task 1: Server Actions for upload processing)
FOUND: ab30b5d (Task 2: Upload UI components)
FOUND: 7584504 (Task 3: Upload page orchestrating full flow)
```

**Build verification:**
```
✓ Compiled successfully
✓ Route /upload exists and renders
✓ All components compile without errors
```

---
*Phase: 02-excel-etl-pipeline*
*Completed: 2026-03-16*
