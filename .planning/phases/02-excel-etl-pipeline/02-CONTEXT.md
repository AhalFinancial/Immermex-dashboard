# Phase 2: Excel ETL Pipeline - Context

**Gathered:** 2026-03-15
**Status:** Ready for planning

<domain>
## Phase Boundary

Upload, parse, validate, and load a 4-sheet Excel template (Balanza, Ventas, Inv Planta, Inv Fiscal) into granular database tables with version tracking. Users can re-upload to replace data, view upload history, and delete periods. Creating dashboards or reports from this data belongs in later phases.

</domain>

<decisions>
## Implementation Decisions

### Upload experience
- Drag-and-drop zone with a fallback "browse" button inside it — covers both preferences
- System auto-detects the period (month/year) from the file and shows it for user confirmation before loading
- After successful upload, show a summary card with row counts per sheet and a link to upload history
- Stay on the upload page after success (summary card appears in-place)

### Validation & errors
- All-or-nothing: if any sheet fails validation, nothing gets loaded — data stays consistent across all 4 tables
- Strict data type validation: any mismatch (e.g., text in numeric column) is a rejection error — user must fix the Excel
- Errors displayed grouped by sheet tab: "Balanza: 3 errors, Ventas: 1 error" — expandable to see details
- Each error includes row + column reference: "Balanza > Row 15, Column D (Saldo Final): expected number, got text"

### Re-upload & versioning
- When uploading for an already-loaded period: show confirmation warning with diff summary (row count comparison per sheet between old and new data)
- On confirm, hard delete old data from fact tables and load new data — no soft delete
- Track version counter per period (e.g., "Jan 2026 v3") — increments on each re-upload

### Upload history
- Compact rows: period, upload date, version number, status (completed/failed) — expandable to see row counts and details
- Sorted by period (newest period first), grouped by year
- Show both successful and failed uploads — failed ones include error summary
- Delete action available per row with confirmation dialog: "Delete Jan 2026 data? This removes all loaded rows."

### Claude's Discretion
- Progress feedback approach during file processing (step-by-step vs spinner vs other)
- Exact layout and styling of the upload page, summary card, and history table
- Error message wording and formatting details
- Empty state for upload history (when no uploads exist yet)

</decisions>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 02-excel-etl-pipeline*
*Context gathered: 2026-03-15*
