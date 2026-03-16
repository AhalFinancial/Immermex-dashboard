# Phase 1: Foundation & Database Schema - Context

**Gathered:** 2026-03-15
**Status:** Ready for planning

<domain>
## Phase Boundary

Supabase project setup and core database structure: control tables for upload tracking, granular data tables for all 4 Excel sheets, and dimension tables for categorization. No ETL logic, no UI, no dashboards — just the schema that all subsequent phases build on.

</domain>

<decisions>
## Implementation Decisions

### Period & Fiscal Year Handling
- Calendar year (Jan-Dec), fiscal year matches calendar year, January is period 1
- Each Excel upload contains both monthly movements and YTD accumulated balances
- Balanza has: saldo inicial (opening debit), cargos (debits), abonos (credits), saldo final (closing debit)
- For cash flow derivation, use previous period's balance sheet comparison (not just movements)
- Store 3 years of history: current year + 2 prior years (dim_period should cover this range)
- Ventas sheet contains 8 years of history (2018-2026) — load ALL sales data, not just 3 years

### Account Hierarchy & Coding
- Account codes are segmented numeric format: `102-008-001` (3 segments separated by dashes)
- 4-level hierarchy: Category > Subcategory > Sub-sub > Account
- Balanza includes both parent/summary rows (e.g., "ACTIVO", "BANCOS") and leaf-level accounts
- Financial categorization: code prefix as default (1=Activo, 2=Pasivo, etc.), CSV seed overrides specific mappings
- Some rows at end of Balanza marked "BORRAR" — skip these during import

### Currency & Precision Rules
- All monetary amounts are in MXN (Mexican pesos), no USD columns in template
- MXN precision: 2 decimals (centavos) — stored as `NUMERIC(18,2)`
- Tonnage/weight (KGS): whole numbers — stored as integer or `NUMERIC(12,0)`
- USD conversion happens at display time using Banxico rates (Phase 4)

### Excel-to-DB Column Mapping
- Database column names in **Spanish** to match Excel headers (e.g., cuenta_codigo, saldo_inicial, ventas_netas)
- Template format is **fixed** — same 4 sheets with same columns every month, structure won't change
- Match Balanza columns by **position** (not header name) due to spaced headers and duplicate "Deudor" names:
  - A=cuenta_codigo, B=nombre, C=saldo_inicial, D=cargos, E=abonos, F=saldo_final
- **Ventas**: skip redundant columns (P.U. col L duplicate, 'pu' col P, 'Columna1' col Q)
- **Ventas**: convert 2-digit year (18, 19, ..., 26) to 4-digit (2018, 2019, ..., 2026) on storage
- **Inv Planta**: Producto column is inconsistent (descriptions, lot numbers, dots) — store as-is, not used for grouping
- **Inv Planta**: auto-skip phantom/empty rows (where Codigo or Existencia are empty/null)
- **Ventas granularity**: one row per transaction (not aggregated) — store at transaction level
- All units are KGS across all sheets

### Template Structure Reference
Extracted from `Plantilla Reporte.xlsx`:

**Balanza** (1,780 rows, 6 cols by position):
- A: cuenta_codigo (str, e.g., "102-008-001")
- B: nombre (str, e.g., "BANCOMER")
- C: saldo_inicial (float, 2 decimals)
- D: cargos (float, 2 decimals)
- E: abonos (float, 2 decimals)
- F: saldo_final (float, 2 decimals)

**Ventas** (26,444 rows, meaningful cols):
- A: cliente (str)
- B: ano (int, 2-digit → convert to 4-digit)
- C: mes (int, 1-12)
- D: ano_mes (int, composite e.g., 2602)
- E: codigo (str, product/SKU code)
- F: nombre_producto (str)
- G: micrage (str, zero-padded e.g., "0020")
- H: medida (str, zero-padded width e.g., "0310")
- I: kgs (float, 2 decimals)
- J: unidad (str, always "KGS")
- K: mxn (float, 2 decimals)
- M: neto_descuento (float, 2 decimals)
- N: impuesto (float, 2 decimals)
- O: total (float, 2 decimals)
- R: familia (str, e.g., "RBS0020")
- Skip cols: L (P.U.), P (pu), Q (Columna1)

**Inv Planta** (4,270 rows, 6 cols):
- A: codigo (str, product/SKU code)
- B: producto (str, inconsistent — store as-is)
- C: existencia (float, KGS)
- D: unidad (str, always "KGS")
- E: familia (str, e.g., "RBS0025")
- F: ancho (str, zero-padded width e.g., "0800")

**Inv Fiscal** (26 rows, 7 cols):
- A: imi (str, import permit e.g., "IM24-1807")
- B: material (str, material type)
- C: existencia (float, KGS)
- D: unidad (str, always "KGS")
- E: familia (str, e.g., "RBS0030")
- F: ancho (int, formatted zero-padded)
- G: proveedor (str, supplier name)

### Claude's Discretion
- Exact Supabase table names and index strategy
- Whether to store parent/summary rows separately or flag them in the same table
- Primary key strategy (UUID vs serial vs composite)
- RLS (Row Level Security) setup for single-user scenario
- How to structure dim_period seeding (generate all months upfront vs on-demand)

</decisions>

<specifics>
## Specific Ideas

- Product family codes (Familia) are consistent across Inv Planta, Inv Fiscal, and Ventas — use as a linking dimension
- Account codes in Balanza include client sub-accounts (103-xxx) and sales accounts (500-xxx) that correspond to Ventas data
- This is a bulk materials business (polypropylene/polyester films, BOPP) — all quantities in KGS
- Inv Fiscal tracks IMMEX regime imported materials that must be accounted for separately under Mexican customs law
- Same IMI (import permit) can appear on multiple rows with different widths

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 01-foundation-database-schema*
*Context gathered: 2026-03-15*
