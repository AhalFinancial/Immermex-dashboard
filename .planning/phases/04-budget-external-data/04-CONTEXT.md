# Phase 4: Budget & External Data - Context

**Gathered:** 2026-03-16
**Status:** Ready for planning

<domain>
## Phase Boundary

Load budget scenarios (Base/Optimista/Pesimista) and per-customer sales targets from the Presupuesto Excel file, fetch FIX USD/MXN from Banxico API and commodity prices (Brent Crude Oil, Natural Gas) from FRED API, and store everything in Supabase for downstream dashboard consumption. No budget upload UI — data loaded via script.

</domain>

<decisions>
## Implementation Decisions

### Budget file & loading
- Source file: `IMM - Presupuesto 2026 V1.xlsx` from shared drive
- No upload UI — load directly via seed/script; UI deferred to later phase
- Re-loading (e.g., V2 of presupuesto) done by re-running the script manually
- Support any year (not hardcoded to 2026) so future budgets can be loaded

### Budget structure (from Excel analysis)
- **3 scenario sheets**: `Presupuesto (Optimista)`, `Presupuesto (Base)`, `Presupuesto (Pesimista)`
- Each has monthly 2026 data (12 columns, Jan-Dec) with P&L metrics:
  - Toneladas Vendidas, Precio del Material, Costo del material
  - Ventas MXN, Costos, Utilidad Bruta, Margen bruto
  - Gastos Operativos, Utilidad Operativa
  - Gastos Financieros, Utilidad antes de impuestos
  - Impuestos, Utilidad neta
- All 3 scenarios share same price/cost per kg; differ in tonnage assumptions
- **Meta Ventas sheet**: per-customer sales targets (Meta 2026 in KGs) with strategy classification (Clientes Grandes, Clientes Medianos, Recuperacion de Clientes) and historical data by year (2018-2025)

### Scenario handling
- Default comparison scenario: **Base**
- User can switch to Optimista/Pesimista via dropdown
- **One scenario at a time** — no range bands or simultaneous display
- Per-customer Real vs Meta comparison in a **separate tab** (not on main dashboard)

### Banxico API (FIX USD/MXN)
- API: Banxico SIE API
- Token: `1ddf0e1c23f3506d0b26c6bdebd6c52b9aa843d83372fedd3c9b1296f7f2c65f`
- Series: FIX USD/MXN only (TIIE/Cetes not needed yet)
- Historical data: last 3 years (2024-2026)
- Display: **header indicator** (small "FIX: $X.XX" in navbar, always visible)

### FRED API (Commodity Prices)
- API: FRED (Federal Reserve Economic Data)
- API key: `66d3667f047fdeda505ce0020edf7bfc`
- Series: `DCOILBRENTEU` (Brent Crude Oil), `DHHNGSP` (Natural Gas Henry Hub)
- Historical data: last 3 years
- Display: **header indicators** alongside FIX in navbar

### Update & refresh behavior
- **Daily cron/scheduled job** — fetches all external data (FIX + Brent + Gas) once daily
- Configure cron on Railway in this phase (not deferred)
- On API failure: **show last known value** silently (no warning banner)
- Cache with 24-hour TTL

### Claude's Discretion
- Database table design for budget metrics and external data
- Cron job scheduling details (time of day, retry logic)
- Header indicator styling and layout
- Script CLI interface for budget loading

</decisions>

<specifics>
## Specific Ideas

- Budget Excel is on shared drive at `H:\Shared drives\AHAL Financial Drive\Clientes\Immermex (IMM)\IMM-Data Room\IMM-Estrategia de Financiamiento\IMM - Presupuesto 2026 V1.xlsx`
- The Presupuesto sheets use Excel serial dates for months (e.g., 46053 = Jan 2026)
- Meta Ventas has ~784 rows with customer names, yearly historical KGs (cols 18-25), and Meta 2026 target
- FRED API confirmed working — Brent at $94.35 and Gas at $3.25 as of Mar 9, 2026
- Banxico token confirmed working in prior phases

</specifics>

<deferred>
## Deferred Ideas

- Budget upload UI (user explicitly deferred — "we'll work on that later")
- TIIE / Cetes interest rate fetching (not needed yet)
- Per-customer Real vs Meta dashboard tab (data loaded here, UI in a dashboard phase)

</deferred>

---

*Phase: 04-budget-external-data*
*Context gathered: 2026-03-16*
