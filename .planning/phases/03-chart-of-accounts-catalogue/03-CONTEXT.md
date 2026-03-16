# Phase 3: Chart of Accounts & Catalogue - Context

**Gathered:** 2026-03-16
**Status:** Ready for planning

<domain>
## Phase Boundary

Semantic mapping layer connecting raw GL account numbers from the Balanza to financial categories (Activo, Pasivo, Capital, Ingresos, Gastos, etc.) through a 4-level hierarchy. Auto-populates dimension tables (customers, products, families) from uploaded Excel data. Enforces mapping completeness at upload time. Does NOT include budget loading, dashboard views, or reporting — those are separate phases.

</domain>

<decisions>
## Implementation Decisions

### CSV seed & mapping structure
- 4-level hierarchy: Grupo → Categoría → Subcategoría → Cuenta
- No CSV upload needed — system extracts accounts directly from Balanza sheet data
- Hierarchy is inferred from account number patterns (e.g., 1xxx = Activo, 11xx = Circulante, 110x = Bancos, 1101 = cuenta específica)
- New accounts appearing in future Balanza uploads are auto-mapped using the same number-pattern inference
- If inference fails (ambiguous pattern), system assigns best guess and flags for review
- User corrections persist permanently but remain reviewable/editable

### Unmapped account enforcement
- Detection happens at upload time, during Excel upload validation
- Upload proceeds with best-guess mappings for ambiguous accounts
- Upload blocks only when an account has zero pattern match (completely unrecognizable format)
- Upload summary shows warning banner: "X accounts auto-mapped with low confidence — review recommended"
- Banner links to a dedicated review page for corrections

### Dimension auto-population
- Extraction happens during the Excel upload flow (same pipeline, not a separate step)
- Customers, products, and families extracted from Ventas and Inventory sheets
- Fuzzy matching for deduplication (e.g., "CLIENTE ABC" vs "Cliente ABC S.A. de C.V.")
- Fuzzy matches require user confirmation before merging — system shows potential matches and waits for approval
- Product families derived from product codes using pattern logic: find where numeric part starts, take prefix + fixed-length numeric portion (replicates user's Excel formula: `=LET(c,{código},p,MIN(IFERROR(FIND({"0"..."9"},{código}),9999)),g,IF(p<=4,4,2),LEFT({código},p-1)&MID({código},p,g))`)

### Mapping verification UI
- Two views: expandable tree view (hierarchy browser) + flat table with filters/search
- Tree view shows 4-level hierarchy like a file explorer (Grupo → Categoría → Subcategoría → Cuenta)
- Table view allows searching/filtering by category, name, or account number
- Inline editing: click on an account's category to reassign directly in either view
- Flagged accounts (best-guess mappings) show subtle indicator (small icon/dot) — visible but not distracting
- Can filter to show only flagged accounts
- Accessible from main navigation as a top-level menu item (e.g., "Catálogo" or "Cuentas")

### Claude's Discretion
- Exact fuzzy matching algorithm and threshold
- Tree view expand/collapse behavior and default state
- Table pagination and sorting defaults
- Account number pattern rules for hierarchy inference
- How to handle the family derivation when product codes don't match expected pattern

</decisions>

<specifics>
## Specific Ideas

- User currently uses an Excel formula to derive product families from codes — system should replicate this logic natively so the Excel formula is no longer needed
- Account hierarchy inference should be based on Mexican COA conventions (1xxx = Activo, 2xxx = Pasivo, 3xxx = Capital, 4xxx = Ingresos, 5xxx = Costos, etc.)
- The system should feel like it "just works" for standard accounts — only unusual accounts should require attention

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 03-chart-of-accounts-catalogue*
*Context gathered: 2026-03-16*
