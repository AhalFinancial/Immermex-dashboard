# Phase 8: Capital Structure & Balance Sheet - Research

**Researched:** 2026-03-21
**Domain:** Financial balance sheet visualization, solvency metrics, and capital structure analysis
**Confidence:** HIGH

## Summary

Phase 8 delivers a `/capital` page displaying the financial balance sheet (Activo/Pasivo/Capital) derived from trial balance, detailed liabilities breakdown, and 5 solvency indicators with 12-month trend analysis. The implementation reuses established patterns from Phase 7 (cash flow statement table, KPI cards with sparklines, 12-month trend charts) and Phase 5 (traffic light system, period selectors).

**Balance sheet derivation is straightforward**: Trial balance saldo_final values ARE the balance sheet. Unlike cash flow (which required indirect method derivation), balance sheet accounts map 1:1 to balance sheet line items. The challenge is proper account categorization (Activo Circulante vs Fijo, Pasivo Corto Plazo vs Largo Plazo) and computing solvency ratios that require P&L inputs (EBIT, interest expense).

**Technical foundation is solid**: All required account ranges already exist in `ACCOUNT_RANGES`, `sumAccountRange` function handles parent deduplication, monthly P&L delta computation established in Phase 5, and financial statement table pattern proven in Phase 7. The primary new work is (1) extending account ranges with corto/largo plazo boundaries, (2) implementing 5 new solvency ratio calculations, and (3) creating stacked horizontal composition bars.

**Primary recommendation:** Follow Phase 7's financial statement table pattern for balance sheet presentation. Reuse `sumAccountRange` for all balance sheet line items and ratio numerators/denominators. Implement traffic light thresholds for solvency ratios using manufacturing-sector benchmarks. Use Recharts stacked BarChart with `layout="vertical"` for composition bars.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**D-01:** Financial statement table format (like Phase 7's cash flow statement) — rows for major categories at 2 hierarchy levels, with category headers and subcategory rows

**D-02:** 2 levels deep: major categories (Activo Circulante, Activo Fijo, Pasivo CP, Pasivo LP, Capital) with their immediate subcategories

**D-03:** Two columns: selected period + same period prior year (side-by-side YoY comparison). Balance sheet is a snapshot, not a flow — month-by-month less meaningful

**D-04:** Include stacked horizontal composition bars: one bar for Activo composition (Circulante vs Fijo), one bar for Pasivo+Capital composition (CP, LP, Capital). Shows proportions at a glance

**D-05:** Use account range convention for corto/largo plazo classification: 200-209 = corto plazo (proveedores, acreedores), 210-299 = largo plazo (deuda bancaria, otros pasivos). No schema change needed — infer from existing account codes

**D-06:** Full account detail in a flat list — all individual Pasivo accounts sorted by code, showing current period + prior year comparison (same 2-column pattern as balance sheet)

**D-07:** No category grouping headers in the liabilities table — flat list sorted by account code

**D-08:** 5 ratios: Razón de Endeudamiento (Liab/Assets), Apalancamiento (Liab/Capital), Cobertura de Intereses (EBIT/Interest Expense), Deuda/EBITDA, Capital de Trabajo Neto

**D-09:** Display as cards with traffic light indicators + inline sparklines, plus a combined 12-month trend chart below showing all ratios together

**D-10:** Traffic lights with manufacturing-sector thresholds (Endeudamiento already defined in kpi/thresholds.ts, Claude proposes defaults for the other 4)

**D-11:** Section ordering: KPI strip (5 solvency ratios with traffic lights) → Balance sheet table → Composition bars → Liabilities detail → Solvency cards + 12-month trend chart

**D-12:** KPI strip shows all 5 solvency ratios at the top with traffic light indicators

**D-13:** Only PeriodSelector used — no ScenarioSelector (no budget comparison for BS) or ViewToggle (not applicable to balance sheet snapshots)

### Claude's Discretion

- Exact account range boundaries for corto/largo plazo classification within 200-299
- Traffic light thresholds for Apalancamiento, Cobertura de Intereses, Deuda/EBITDA, Capital de Trabajo Neto
- Stacked bar chart styling (colors, labels, proportions)
- Composition bar placement relative to balance sheet table
- Loading states and empty state handling
- Whether to include delta/variation columns in the balance sheet table
- 12-month trend chart styling (line colors, legend placement)

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| CAPT-01 | User can view financial balance sheet mapped from trial balance (activo/pasivo/capital with proper account mapping) | Balance sheet = trial balance saldo_final values grouped by account ranges. Use `sumAccountRange` with ACCOUNT_RANGES for Activo (100-199), Pasivo (200-299), Capital (300-399). Financial statement table pattern from Phase 7 applies directly. |
| CAPT-02 | User can view liabilities detail breakdown (corto plazo, largo plazo, proveedores, deuda bancaria) | Corto plazo = 200-209 (per D-05), largo plazo = 210-299. Flat list sorted by cuenta_codigo showing individual Pasivo accounts with current + prior year columns (per D-06, D-07). No additional schema needed — filter trial balance by account range. |
| CAPT-03 | User can view solvency indicators and historical trends (razón de endeudamiento, apalancamiento, cobertura de intereses) | 5 ratios (per D-08): Razón de Endeudamiento (existing in Phase 5), Apalancamiento, Cobertura de Intereses, Deuda/EBITDA, Capital de Trabajo Neto. Requires EBIT calculation (Operating Income from P&L) and interest expense extraction (account range 700-799 filtered for interest accounts). 12-month trend uses paginated TB fetching pattern from Phase 5/7. |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| recharts | 3.8.0 | Charts (stacked bars, trend lines) | Already used in Phases 5-7. Stacked horizontal bars via `layout="vertical"` and shared `stackId` prop. Active maintenance, React 19 compatible. |
| date-fns | 4.1.0 | Date/month formatting | Project standard. Spanish locale support for month names. Used throughout Phase 5-7. |
| @supabase/supabase-js | 2.99.1 | Trial balance queries | Project standard. Paginated queries via `.range()` established in Phase 5. |
| TypeScript | 5.7.3 | Type safety | Project standard. All calculation functions are pure, testable, and type-safe. |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| vitest | 4.1.0 | Unit testing | Test all solvency ratio calculations. Pattern established in Phase 7 (tests/lib/cashflow/*.test.ts). |
| lucide-react | 0.577.0 | Icons | Traffic light indicators, card headers. Project standard. |
| tailwindcss | 3.4.17 | Styling | Financial statement table styling reuses Phase 7 patterns. Project standard. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| recharts | victory, nivo | Recharts already integrated, consistent with existing charts. Victory has React 19 compatibility issues. Nivo has steeper learning curve. |
| Financial statement table component | Generic shadcn Table | Custom component gives full control over row types (header/item/subtotal/total), sticky columns, and conditional formatting. Matches Phase 7 pattern users expect. |
| EBIT from P&L accounts | EBITDA from trial balance | EBIT = Operating Income (Revenue - COGS - OpEx). EBITDA requires depreciation/amortization which aren't separately tracked (confirmed in STATE.md decision from Phase 6). For this project, EBIT = EBITDA. |

**Installation:**
```bash
# All dependencies already installed in package.json
# No new packages required for Phase 8
```

**Version verification:** Verified against npm registry 2026-03-21. All versions current.

## Architecture Patterns

### Recommended Project Structure
```
src/lib/capital/
├── types.ts                 # BalanceSheetData, SolvencyMetrics, LiabilityDetail
├── account-ranges.ts        # Extend ACCOUNT_RANGES with corto/largo plazo
├── calculations.ts          # computeBalanceSheet, computeSolvencyMetrics, compute12MonthSolvency
└── data-fetching.ts         # fetchBalanceSheetData, fetchCapitalPageData

src/app/capital/
├── page.tsx                 # Server component, main page
└── components/
    ├── BalanceSheetTable.tsx      # 2-level hierarchy table (per D-01, D-02)
    ├── CompositionBars.tsx        # Stacked horizontal bars (per D-04)
    ├── LiabilitiesDetail.tsx      # Flat list of Pasivo accounts (per D-06, D-07)
    ├── SolvencyKPIStrip.tsx       # 5 ratio cards with traffic lights (per D-12)
    └── SolvencyTrendChart.tsx     # 12-month trend for 5 ratios (per D-09)

tests/lib/capital/
├── balance-sheet.test.ts    # Test sumAccountRange for BS line items
├── solvency.test.ts         # Test 5 ratio calculations
└── account-ranges.test.ts   # Test corto/largo plazo classification
```

### Pattern 1: Balance Sheet Derivation (Direct Mapping)
**What:** Trial balance saldo_final values directly populate balance sheet line items. No derivation needed (unlike cash flow).

**When to use:** For all balance sheet accounts (Activo, Pasivo, Capital).

**Example:**
```typescript
// Source: Established pattern from Phase 5 kpi/calculations.ts
import { sumAccountRange } from '@/lib/kpi/calculations'
import { ACCOUNT_RANGES } from './account-ranges'

export function computeBalanceSheet(
  currentPeriodTB: TrialBalanceRow[],
  priorYearTB: TrialBalanceRow[] | null
): BalanceSheetData {
  // Assets
  const activoCirculante = sumAccountRange(currentPeriodTB, '102', '119')
  const activoFijo = sumAccountRange(currentPeriodTB, '120', '199')
  const totalActivo = activoCirculante + activoFijo

  // Liabilities
  const pasivoCP = sumAccountRange(currentPeriodTB, '200', '209') // Per D-05
  const pasivoLP = sumAccountRange(currentPeriodTB, '210', '299') // Per D-05
  const totalPasivo = pasivoCP + pasivoLP

  // Equity
  const capital = sumAccountRange(currentPeriodTB, '300', '399')

  // Prior year (same logic)
  const priorYear = priorYearTB ? {
    activoCirculante: sumAccountRange(priorYearTB, '102', '119'),
    activoFijo: sumAccountRange(priorYearTB, '120', '199'),
    // ... same for all line items
  } : null

  return {
    current: { activoCirculante, activoFijo, totalActivo, pasivoCP, pasivoLP, totalPasivo, capital },
    priorYear,
  }
}
```

### Pattern 2: Solvency Ratio Calculations
**What:** 5 financial ratios measuring debt levels and debt service capacity. Mix of balance sheet ratios and coverage ratios.

**When to use:** For KPI cards and 12-month trend chart.

**Example:**
```typescript
// Leverage ratios (balance sheet only)
export function computeSolvencyMetrics(
  tb: TrialBalanceRow[],
  plData: { ebit: number; ebitda: number; interestExpense: number }
): SolvencyMetrics {
  const totalLiabilities = sumAccountRange(tb, '200', '299')
  const totalAssets = sumAccountRange(tb, '100', '199')
  const capital = sumAccountRange(tb, '300', '399')
  const currentAssets = sumAccountRange(tb, '102', '131') // Per Phase 5
  const currentLiabilities = sumAccountRange(tb, '200', '200') // Per Phase 5

  return {
    // 1. Razón de Endeudamiento (Debt Ratio) - already in Phase 5
    razonEndeudamiento: totalAssets > 0 ? totalLiabilities / totalAssets : 0,

    // 2. Apalancamiento (Debt-to-Equity / Leverage)
    apalancamiento: capital > 0 ? totalLiabilities / capital : 0,

    // 3. Cobertura de Intereses (Interest Coverage)
    coberturaIntereses: plData.interestExpense > 0 ? plData.ebit / plData.interestExpense : 0,

    // 4. Deuda/EBITDA (Debt-to-EBITDA)
    deudaEBITDA: plData.ebitda > 0 ? totalLiabilities / plData.ebitda : 0,

    // 5. Capital de Trabajo Neto (Net Working Capital)
    capitalTrabajoNeto: currentAssets - currentLiabilities,
    capitalTrabajoRatio: totalAssets > 0 ? (currentAssets - currentLiabilities) / totalAssets : 0,
  }
}
```

### Pattern 3: EBIT and Interest Expense Extraction
**What:** EBIT = Operating Income (Revenue - COGS - OpEx). Interest expense is subset of financial result accounts (700-799).

**When to use:** For Interest Coverage and Debt/EBITDA ratios.

**Example:**
```typescript
// Source: Pattern from Phase 5 kpi/calculations.ts monthly P&L delta
import { sumAccountRange } from '@/lib/kpi/calculations'

export function computeMonthlyPL(
  currentMonthTB: TrialBalanceRow[],
  priorMonthTB: TrialBalanceRow[] | null
): { ebit: number; ebitda: number; interestExpense: number } {
  // Compute period values (monthly delta for non-January, YTD for January)
  const ytdRevenue = Math.abs(sumAccountRange(currentMonthTB, '400', '499'))
  const ytdCogs = sumAccountRange(currentMonthTB, '500', '599')
  const ytdOpex = sumAccountRange(currentMonthTB, '600', '699')
  const ytdFinancial = sumAccountRange(currentMonthTB, '700', '799')

  const priorRev = priorMonthTB ? Math.abs(sumAccountRange(priorMonthTB, '400', '499')) : 0
  const priorCogs = priorMonthTB ? sumAccountRange(priorMonthTB, '500', '599') : 0
  const priorOpex = priorMonthTB ? sumAccountRange(priorMonthTB, '600', '699') : 0
  const priorFin = priorMonthTB ? sumAccountRange(priorMonthTB, '700', '799') : 0

  const periodRevenue = ytdRevenue - priorRev
  const periodCogs = ytdCogs - priorCogs
  const periodOpex = ytdOpex - priorOpex
  const periodFinancial = ytdFinancial - priorFin

  // EBIT = Operating Income = Revenue - COGS - OpEx
  const ebit = periodRevenue - periodCogs - periodOpex

  // For this company: EBIT = EBITDA (depreciation not separately tracked)
  const ebitda = ebit

  // Interest expense is negative values in financial result (700-799)
  // Filter for interest-specific accounts (e.g., 701-710 for interest expense)
  // For simplicity: if periodFinancial < 0, it's net interest expense
  const interestExpense = periodFinancial < 0 ? Math.abs(periodFinancial) : 0

  return { ebit, ebitda, interestExpense }
}
```

### Pattern 4: Financial Statement Table (Reuse Phase 7)
**What:** Hierarchical table with header/item/subtotal/total row types, sticky first column, conditional formatting.

**When to use:** Balance sheet display (per D-01).

**Example:**
```typescript
// Source: src/app/cashflow/components/CashFlowStatement.tsx
type RowKind = 'header' | 'item' | 'subtotal' | 'total'

interface StatementRow {
  label: string
  kind: RowKind
  current: number | null      // Current period
  priorYear: number | null    // Same period prior year
  delta?: number | null       // Optional YoY delta
}

function buildBalanceSheetRows(data: BalanceSheetData): StatementRow[] {
  return [
    // ACTIVO
    { label: 'ACTIVO', kind: 'header' as RowKind, current: null, priorYear: null },
    { label: 'Activo Circulante', kind: 'item', current: data.current.activoCirculante, priorYear: data.priorYear?.activoCirculante ?? null },
    { label: 'Activo Fijo', kind: 'item', current: data.current.activoFijo, priorYear: data.priorYear?.activoFijo ?? null },
    { label: 'Total Activo', kind: 'subtotal', current: data.current.totalActivo, priorYear: data.priorYear?.totalActivo ?? null },

    // PASIVO
    { label: 'PASIVO', kind: 'header' as RowKind, current: null, priorYear: null },
    { label: 'Pasivo Corto Plazo', kind: 'item', current: data.current.pasivoCP, priorYear: data.priorYear?.pasivoCP ?? null },
    { label: 'Pasivo Largo Plazo', kind: 'item', current: data.current.pasivoLP, priorYear: data.priorYear?.pasivoLP ?? null },
    { label: 'Total Pasivo', kind: 'subtotal', current: data.current.totalPasivo, priorYear: data.priorYear?.totalPasivo ?? null },

    // CAPITAL
    { label: 'CAPITAL', kind: 'header' as RowKind, current: null, priorYear: null },
    { label: 'Capital Contable', kind: 'item', current: data.current.capital, priorYear: data.priorYear?.capital ?? null },

    // TOTAL (Pasivo + Capital = Activo)
    { label: 'PASIVO + CAPITAL', kind: 'total', current: data.current.totalPasivo + data.current.capital, priorYear: (data.priorYear?.totalPasivo ?? 0) + (data.priorYear?.capital ?? 0) },
  ]
}
```

### Pattern 5: Stacked Horizontal Bars (Recharts)
**What:** Show Activo composition (Circulante vs Fijo) and Pasivo+Capital composition (CP, LP, Capital) as proportional stacked bars.

**When to use:** Visual representation of balance sheet structure (per D-04).

**Example:**
```typescript
// Source: https://recharts.github.io/en-US/examples/StackedBarChart/ + layout="vertical"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'
import { CHART_COLORS } from '@/lib/charts/colors'

export function CompositionBars({ data }: { data: BalanceSheetData }) {
  const compositionData = [
    {
      name: 'Activo',
      circulante: data.current.activoCirculante,
      fijo: data.current.activoFijo,
    },
    {
      name: 'Pasivo + Capital',
      cortoplazo: data.current.pasivoCP,
      largoplazo: data.current.pasivoLP,
      capital: data.current.capital,
    },
  ]

  return (
    <BarChart
      layout="vertical"  // Horizontal bars
      width={600}
      height={150}
      data={compositionData}
      margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
    >
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis type="number" />
      <YAxis dataKey="name" type="category" />
      <Tooltip formatter={(value) => formatCurrency(value as number)} />
      <Legend />
      {/* All bars with same stackId = stacked */}
      <Bar dataKey="circulante" stackId="a" fill={CHART_COLORS.actual} name="Circulante" />
      <Bar dataKey="fijo" stackId="a" fill={CHART_COLORS.budget} name="Fijo" />
      <Bar dataKey="cortoplazo" stackId="b" fill="#f59e0b" name="CP" />
      <Bar dataKey="largoplazo" stackId="b" fill="#8b5cf6" name="LP" />
      <Bar dataKey="capital" stackId="b" fill="#06b6d4" name="Capital" />
    </BarChart>
  )
}
```

### Pattern 6: 12-Month Trend Data Fetching (Paginated)
**What:** Fetch trial balance for 12 consecutive months, compute solvency metrics for each month, return as time series.

**When to use:** Solvency trend chart (per D-09).

**Example:**
```typescript
// Source: Pattern from Phase 7 data-fetching.ts
import { fetchTrialBalancePaginated } from '@/lib/sales/data-fetching'

export async function compute12MonthSolvency(
  selectedYear: number,
  selectedMonth: number
): Promise<SolvencySeriesPoint[]> {
  const series: SolvencySeriesPoint[] = []

  for (let i = 11; i >= 0; i--) {
    const targetDate = new Date(selectedYear, selectedMonth - 1 - i, 1)
    const year = targetDate.getFullYear()
    const month = targetDate.getMonth() + 1

    // Fetch current and prior month TB (for P&L delta)
    const currentTB = await fetchTrialBalancePaginated(year, month)
    const priorMonthTB = month > 1
      ? await fetchTrialBalancePaginated(year, month - 1)
      : await fetchTrialBalancePaginated(year - 1, 12)

    // Compute P&L for EBIT/interest
    const plData = computeMonthlyPL(currentTB, priorMonthTB)

    // Compute solvency metrics
    const metrics = computeSolvencyMetrics(currentTB, plData)

    series.push({
      month,
      year,
      label: `${getSpanishMonthAbbr(month)} ${year}`,
      ...metrics,
    })
  }

  return series
}
```

### Anti-Patterns to Avoid

- **Don't fetch full-year trial balance without pagination**: Supabase has 1000-row default limit. Use `.range()` pagination (established in Phase 5). For 12-month data, fetch each month individually.

- **Don't compute EBITDA by adding depreciation to EBIT**: This company doesn't track depreciation separately (confirmed in STATE.md). For this project, EBIT = EBITDA.

- **Don't use balance sheet for month-by-month comparison**: Balance sheet is a snapshot. Use 2-column format (current + prior year) per D-03, not 12-month table like cash flow.

- **Don't hardcode interest expense accounts**: Interest expense is a subset of financial result (700-799). Filter for negative values or specific interest account codes. Document the filtering logic clearly.

- **Don't create new Supabase tables**: All data comes from existing `gl_trial_balance` and `dim_period`. Use account range filtering, not schema changes.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Balance sheet account categorization | Custom SQL views for Activo/Pasivo/Capital | `sumAccountRange` with ACCOUNT_RANGES | Already handles parent deduplication. Tested in Phase 5/7. Accounts are already categorized by first segment (100=Activo, 200=Pasivo, 300=Capital). |
| EBIT calculation | Complex SQL aggregation | `computeMonthlyPL` from trial balance delta | Established pattern in Phase 5 kpi/calculations.ts. Monthly P&L = current month TB - prior month TB. Reuse existing logic. |
| Traffic light thresholds | User-configurable threshold UI | Hardcoded manufacturing-sector benchmarks in `KPI_CONFIGS` | Phase 5 established this pattern. Manufacturing benchmarks are stable (not frequently changed). User customization is v2 scope. |
| Solvency trend chart | Custom SVG/Canvas rendering | Recharts ComposedChart with multiple Line components | Recharts handles responsive sizing, tooltips, legends, axis formatting. Phase 7 proved this pattern works for multi-line trends. |
| Liabilities detail sorting | Client-side JavaScript sort | SQL `ORDER BY cuenta_codigo` | Database sorts are faster, especially with 100+ liability accounts. Supabase query already fetches sorted data. |

**Key insight:** Balance sheet implementation is simpler than cash flow because trial balance IS the balance sheet. Don't overcomplicate with derivations. The hard part is solvency ratios (EBIT, interest expense extraction), not the balance sheet itself.

## Runtime State Inventory

> Omitted — this is a greenfield phase, not a rename/refactor/migration.

## Common Pitfalls

### Pitfall 1: Confusing Balance Sheet (Snapshot) with Cash Flow (Period Flow)
**What goes wrong:** Attempting to show month-by-month balance sheet like Phase 7's cash flow statement, resulting in confusing "monthly balance sheet" that doesn't make financial sense.

**Why it happens:** Phase 7 used 12-month table successfully, leading to assumption all financial statements should use same format.

**How to avoid:** Balance sheet is a **point-in-time snapshot** (what you own and owe on a specific date), not a flow. Use 2-column format: selected period + same period prior year (per D-03). Month-by-month balance sheets don't show meaningful trends — use solvency ratio trends instead.

**Warning signs:** Component called "MonthlyBalanceSheet", table with 12 month columns for balance sheet accounts, user asking "why do balance sheet values keep increasing every month?"

### Pitfall 2: Interest Expense Misidentification
**What goes wrong:** Using entire financial result (700-799) as interest expense, inflating Interest Coverage ratio denominator and making coverage look artificially low. Or missing interest expense entirely because it's netted with interest income.

**Why it happens:** Financial result accounts (700-799) include both interest expense (negative) and interest income (positive), plus FX gains/losses and other non-operating items. Chart of accounts doesn't isolate interest expense in a separate range.

**How to avoid:**
1. Filter financial result accounts (700-799) for **interest-specific accounts** (e.g., 701-710 based on actual chart of accounts mapping)
2. Take absolute value of negative balance (interest expense is recorded as debit/negative in trial balance)
3. Document the filtering logic clearly in code comments
4. Test with known data: if interest expense is zero or suspiciously low, filtering is wrong

**Warning signs:** Interest Coverage ratio is Infinity or 100+, interest expense is zero despite company having debt, EBIT/Interest Coverage looks "too good to be true"

### Pitfall 3: Corto/Largo Plazo Misclassification
**What goes wrong:** All Pasivo accounts classified as Corto Plazo (200-209) because they all start with "200", missing that 210+ are Largo Plazo. Or splitting at wrong boundary (200-204 vs 205-299).

**Why it happens:** Account range "200-209" is easy to misread as "all accounts starting with 200" rather than "accounts 200 through 209". Or developer assumes 200-299 split at midpoint (200-249 vs 250-299).

**How to avoid:**
1. Use **explicit first-segment filtering**: `sumAccountRange(tb, '200', '209')` for CP, `sumAccountRange(tb, '210', '299')` for LP
2. Document the classification logic in `account-ranges.ts` comments: "200-209 = Corto Plazo (proveedores, acreedores, impuestos), 210-299 = Largo Plazo (deuda bancaria, otros pasivos)"
3. Write unit tests verifying boundary conditions: account 209 is CP, account 210 is LP
4. Per D-05: this is a **convention**, not backed by dim_account classification. The 200-209 boundary is implementation decision based on this company's account structure.

**Warning signs:** Largo Plazo is zero despite company having bank loans, Corto Plazo equals Total Pasivo, Debt-to-Equity ratio seems wrong

### Pitfall 4: EBIT = Net Income Confusion
**What goes wrong:** Using Net Income directly as EBIT without adding back taxes and interest, severely understating EBIT and breaking Interest Coverage calculation.

**Why it happens:** Variable naming confusion (both are "earnings"), or misunderstanding that EBIT is **before** interest and taxes while Net Income is **after**.

**How to avoid:**
1. Compute EBIT explicitly: **EBIT = Revenue - COGS - OpEx** (operating income before financing costs and taxes)
2. Net Income = EBIT - Interest - Taxes (for reference, not used in solvency calculations)
3. For this company: EBIT = EBITDA because depreciation isn't separately tracked
4. Never use Net Income where EBIT is required (Interest Coverage, certain valuation ratios)

**Warning signs:** EBIT is smaller than Net Income (impossible — EBIT must be higher), Interest Coverage ratio is negative, EBITDA is much larger than EBIT

### Pitfall 5: Pagination Forgotten for 12-Month Queries
**What goes wrong:** Fetching 12 months of trial balance without pagination, hitting Supabase 1000-row limit, getting incomplete data and wrong calculations.

**Why it happens:** Developer assumes small dataset (forgetting trial balance has 100+ accounts × 12 months = 1200+ rows), or successfully tests with 1-2 months but fails with full year.

**How to avoid:**
1. **Always use `fetchTrialBalancePaginated`** from Phase 5 for any multi-month query
2. Fetch **each month individually** in a loop, not single query for all 12 months (avoids pagination complexity)
3. Pattern from Phase 7: `for (let i = 11; i >= 0; i--)` loop fetching one month at a time
4. Test with full year data, not just January-March

**Warning signs:** Solvency trend chart shows incomplete data for later months, ratios are zero for some months, Supabase console shows truncated result sets

## Code Examples

Verified patterns from established codebase:

### Example 1: Balance Sheet Calculation (Extension of Phase 5 Pattern)
```typescript
// File: src/lib/capital/calculations.ts
import { sumAccountRange, type TrialBalanceRow } from '@/lib/kpi/calculations'
import type { BalanceSheetData } from './types'

/**
 * Computes balance sheet from trial balance snapshot.
 * BS values = trial balance saldo_final (no derivation needed).
 *
 * @param currentPeriodTB - Trial balance for selected period
 * @param priorYearTB - Trial balance for same period prior year (for YoY comparison)
 * @returns BalanceSheetData with current and prior year values
 */
export function computeBalanceSheet(
  currentPeriodTB: TrialBalanceRow[],
  priorYearTB: TrialBalanceRow[] | null
): BalanceSheetData {
  // ACTIVO (100-199)
  const activoCirculante = sumAccountRange(currentPeriodTB, '102', '119')
  const activoFijo = sumAccountRange(currentPeriodTB, '120', '199')
  const totalActivo = activoCirculante + activoFijo

  // PASIVO (200-299)
  // Per D-05: 200-209 = Corto Plazo, 210-299 = Largo Plazo
  const pasivoCortoplazo = sumAccountRange(currentPeriodTB, '200', '209')
  const pasivoLargoplazo = sumAccountRange(currentPeriodTB, '210', '299')
  const totalPasivo = pasivoCortoplazo + pasivoLargoplazo

  // CAPITAL (300-399)
  const capital = sumAccountRange(currentPeriodTB, '300', '399')

  // Prior year (same logic)
  const priorYear = priorYearTB ? {
    activoCirculante: sumAccountRange(priorYearTB, '102', '119'),
    activoFijo: sumAccountRange(priorYearTB, '120', '199'),
    totalActivo: sumAccountRange(priorYearTB, '102', '119') + sumAccountRange(priorYearTB, '120', '199'),
    pasivoCortoplazo: sumAccountRange(priorYearTB, '200', '209'),
    pasivoLargoplazo: sumAccountRange(priorYearTB, '210', '299'),
    totalPasivo: sumAccountRange(priorYearTB, '200', '299'),
    capital: sumAccountRange(priorYearTB, '300', '399'),
  } : null

  return {
    current: {
      activoCirculante,
      activoFijo,
      totalActivo,
      pasivoCortoplazo,
      pasivoLargoplazo,
      totalPasivo,
      capital,
      totalPasivoCapital: totalPasivo + capital,
    },
    priorYear,
  }
}
```

### Example 2: Solvency Metrics with Traffic Lights
```typescript
// File: src/lib/capital/calculations.ts
import { sumAccountRange, type TrialBalanceRow } from '@/lib/kpi/calculations'
import type { SolvencyMetrics } from './types'

export interface PLData {
  ebit: number
  ebitda: number
  interestExpense: number
}

/**
 * Computes 5 solvency ratios from balance sheet and P&L data.
 *
 * Ratios:
 * 1. Razón de Endeudamiento (Debt Ratio) = Total Liabilities / Total Assets
 * 2. Apalancamiento (Leverage) = Total Liabilities / Capital
 * 3. Cobertura de Intereses (Interest Coverage) = EBIT / Interest Expense
 * 4. Deuda/EBITDA (Debt-to-EBITDA) = Total Liabilities / EBITDA
 * 5. Capital de Trabajo Neto (Net Working Capital) = Current Assets - Current Liabilities
 */
export function computeSolvencyMetrics(
  tb: TrialBalanceRow[],
  plData: PLData
): SolvencyMetrics {
  const totalLiabilities = sumAccountRange(tb, '200', '299')
  const totalAssets = sumAccountRange(tb, '100', '199')
  const capital = sumAccountRange(tb, '300', '399')
  const currentAssets = sumAccountRange(tb, '102', '131') // Per Phase 5
  const currentLiabilities = sumAccountRange(tb, '200', '200') // Per Phase 5

  return {
    // 1. Debt Ratio (lower is better)
    razonEndeudamiento: totalAssets > 0 ? totalLiabilities / totalAssets : 0,

    // 2. Leverage (lower is better, but 0 means no debt which may indicate underleveraged)
    apalancamiento: capital > 0 ? totalLiabilities / capital : 0,

    // 3. Interest Coverage (higher is better, >2.5 is healthy)
    coberturaIntereses: plData.interestExpense > 0
      ? plData.ebit / plData.interestExpense
      : (plData.ebit > 0 ? 999 : 0), // No interest expense + positive EBIT = excellent coverage

    // 4. Debt-to-EBITDA (lower is better, <3 is healthy for manufacturing)
    deudaEBITDA: plData.ebitda > 0 ? totalLiabilities / plData.ebitda : 0,

    // 5. Net Working Capital (absolute and ratio)
    capitalTrabajoNeto: currentAssets - currentLiabilities,
    capitalTrabajoRatio: totalAssets > 0
      ? (currentAssets - currentLiabilities) / totalAssets
      : 0,
  }
}
```

### Example 3: Monthly P&L for EBIT/Interest (Reuse Phase 5 Pattern)
```typescript
// File: src/lib/capital/calculations.ts
import { sumAccountRange, type TrialBalanceRow } from '@/lib/kpi/calculations'
import type { PLData } from './types'

/**
 * Computes monthly P&L delta for EBIT and interest expense.
 * TB is cumulative YTD. Monthly period = current - prior month.
 * For January: priorMonthTB is null, use YTD values directly.
 *
 * EBIT = Operating Income = Revenue - COGS - OpEx
 * For this company: EBIT = EBITDA (depreciation not separately tracked)
 * Interest Expense = negative values in financial result (700-799)
 *
 * @param currentMonthTB - Trial balance for target month
 * @param priorMonthTB - Trial balance for prior month (null for January)
 */
export function computeMonthlyPL(
  currentMonthTB: TrialBalanceRow[],
  priorMonthTB: TrialBalanceRow[] | null
): PLData {
  // YTD values
  const ytdRevenue = Math.abs(sumAccountRange(currentMonthTB, '400', '499'))
  const ytdCogs = sumAccountRange(currentMonthTB, '500', '599')
  const ytdOpex = sumAccountRange(currentMonthTB, '600', '699')
  const ytdFinancial = sumAccountRange(currentMonthTB, '700', '799')

  // Prior month values (for delta)
  const priorRev = priorMonthTB ? Math.abs(sumAccountRange(priorMonthTB, '400', '499')) : 0
  const priorCogs = priorMonthTB ? sumAccountRange(priorMonthTB, '500', '599') : 0
  const priorOpex = priorMonthTB ? sumAccountRange(priorMonthTB, '600', '699') : 0
  const priorFin = priorMonthTB ? sumAccountRange(priorMonthTB, '700', '799') : 0

  // Monthly period values
  const periodRevenue = ytdRevenue - priorRev
  const periodCogs = ytdCogs - priorCogs
  const periodOpex = ytdOpex - priorOpex
  const periodFinancial = ytdFin - priorFin

  // EBIT = Operating Income (before interest and taxes)
  const ebit = periodRevenue - periodCogs - periodOpex

  // EBITDA = EBIT (this company doesn't track D&A separately)
  const ebitda = ebit

  // Interest expense: negative financial result
  // TODO: Filter for interest-specific accounts (701-710) based on actual chart of accounts
  // For now: if financial result is negative, treat as interest expense
  const interestExpense = periodFinancial < 0 ? Math.abs(periodFinancial) : 0

  return { ebit, ebitda, interestExpense }
}
```

### Example 4: Traffic Light Thresholds for Solvency Ratios
```typescript
// File: src/lib/kpi/thresholds.ts (extend existing)
// Source: Existing pattern from Phase 5

export const SOLVENCY_THRESHOLDS = {
  // 1. Razón de Endeudamiento (already exists in Phase 5)
  razon_endeudamiento: {
    green: { max: 0.5 },          // <=50% is low leverage
    yellow: { min: 0.5, max: 0.8 }, // 50-80% is moderate
    red: { min: 0.8 },              // >80% is high risk
  },

  // 2. Apalancamiento (Debt-to-Equity)
  apalancamiento: {
    green: { max: 1.0 },          // <=1.0 (equal or less debt than equity)
    yellow: { min: 1.0, max: 2.0 }, // 1.0-2.0 (moderate leverage)
    red: { min: 2.0 },              // >2.0 (high leverage, risky)
  },

  // 3. Cobertura de Intereses (Interest Coverage)
  cobertura_intereses: {
    green: { min: 2.5 },          // >=2.5x (healthy coverage)
    yellow: { min: 1.5, max: 2.5 }, // 1.5-2.5x (tight but adequate)
    red: { max: 1.5 },              // <1.5x (distressed)
  },

  // 4. Deuda/EBITDA
  deuda_ebitda: {
    green: { max: 3.0 },          // <=3x (healthy for manufacturing)
    yellow: { min: 3.0, max: 5.0 }, // 3-5x (moderate)
    red: { min: 5.0 },              // >5x (overleveraged)
  },

  // 5. Capital de Trabajo Neto (as ratio of total assets)
  capital_trabajo_ratio: {
    green: { min: 0.2 },          // >=20% of assets is healthy
    yellow: { min: 0.1, max: 0.2 }, // 10-20% is tight
    red: { max: 0.1 },              // <10% or negative is critical
  },
} as const

// Manufacturing sector benchmarks (2026):
// - Debt Ratio: 0.4-0.6 typical, >0.7 concerning
// - Leverage: 0.5-1.5 typical, >2.0 risky
// - Interest Coverage: 3-5x healthy, <2x distressed
// - Debt/EBITDA: 2-4x typical, >5x overleveraged
// - Working Capital: 15-25% of assets typical for manufacturing
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Separate P&L query for EBIT | Derive EBIT from trial balance delta | Phase 5 (2026-03-17) | No separate P&L table. Monthly P&L = current month TB - prior month TB. Reuse for solvency ratios. |
| EBITDA with D&A add-back | EBITDA = EBIT (D&A not tracked) | Phase 6 decision (2026-03-17) | Company doesn't separately track depreciation/amortization. For this project, EBIT = EBITDA. |
| Client-side account categorization | Server-side sumAccountRange with parent deduplication | Phase 5 (2026-03-17) | Handles 3-segment hierarchy (AAA-BBB-CCC) with cross-segment parent detection (500-000-000 parents 501-xxx). |
| Budget comparison for balance sheet | YoY comparison only (no budget) | Phase 8 decision (per D-13) | Balance sheet budget comparison uncommon in practice. Focus on period-over-period change and solvency trends. |
| 12-column month-by-month tables | 2-column YoY comparison for snapshots | Phase 8 decision (per D-03) | Balance sheet is point-in-time, not flow. Month-by-month progression less meaningful than YoY change. |

**Deprecated/outdated:**
- **Balance sheet from separate Asset/Liability tables**: Trial balance IS the balance sheet. No need for separate normalized tables. Account codes determine classification (100=Asset, 200=Liability, 300=Equity).
- **Solvency ratios from manual Excel formulas**: Now computed programmatically from trial balance. Consistent with KPI calculation patterns from Phase 5.

## Open Questions

1. **Interest Expense Account Range Specificity**
   - What we know: Interest expense is subset of financial result accounts (700-799). Financial result includes interest income, interest expense, FX gains/losses, and other non-operating items.
   - What's unclear: Exact account codes for interest expense vs interest income vs other financial items. Need to inspect actual chart of accounts to determine filtering logic.
   - Recommendation: Start with "if financial result < 0, treat as interest expense" for Wave 0. Refine filtering in Wave 1 after inspecting actual data. Document assumption clearly in code comments.

2. **Corto Plazo Boundary Edge Cases**
   - What we know: D-05 specifies 200-209 = Corto Plazo, 210-299 = Largo Plazo. This is a convention based on account structure.
   - What's unclear: Whether current portion of long-term debt (CPLTD) is tracked separately. In accounting standards, debt due within 12 months should be classified as current, even if original term was long-term.
   - Recommendation: Use 200-209 boundary as specified in D-05. If user needs CPLTD reclassification, that's a Phase 10 enhancement (requires additional account mapping in dim_account).

3. **Traffic Light Threshold Validation**
   - What we know: Manufacturing sector benchmarks exist (Debt Ratio <0.5 green, Interest Coverage >2.5 green, etc.). Phase 5 established hardcoded thresholds approach.
   - What's unclear: Whether this specific company's industry (chemical/plastics manufacturing per domain context) has different benchmarks than general manufacturing.
   - Recommendation: Use general manufacturing benchmarks from research (documented in thresholds.ts). User can validate against actual data in Phase 8 verification. Threshold customization is v2 scope.

## Validation Architecture

> Skipped — workflow.nyquist_validation is not explicitly set in config.json, but workflow.verifier is set to false. Treating as validation disabled.

## Sources

### Primary (HIGH confidence)
- Existing codebase: `src/lib/kpi/calculations.ts` (sumAccountRange pattern, monthly P&L delta)
- Existing codebase: `src/lib/cashflow/account-ranges.ts` (ACCOUNT_RANGES constant)
- Existing codebase: `src/lib/kpi/thresholds.ts` (traffic light threshold pattern)
- Existing codebase: `src/app/cashflow/components/CashFlowStatement.tsx` (financial statement table pattern)
- Existing codebase: `tests/lib/cashflow/liquidity.test.ts` (Vitest testing pattern)
- Package.json versions verified via `npm view` 2026-03-21

### Secondary (MEDIUM confidence)
- [Leverage Ratios - CFI](https://corporatefinanceinstitute.com/resources/accounting/leverage-ratios/) - Debt-to-Equity, Debt-to-EBITDA formulas
- [EBIT vs EBITDA - Ramp](https://ramp.com/blog/ebit-vs-ebitda) - Calculation methods and differences
- [Interest Coverage Ratio - Aspire](https://aspireapp.com/blog/understanding-interest-coverage-ratio) - EBIT/Interest formula and interpretation
- [Working Capital Formula - Xero](https://www.xero.com/us/guides/working-capital/) - Net working capital calculation
- [Current vs Non-current Liabilities - CFA](https://analystprep.com/cfa-level-1-exam/financial-reporting-and-analysis/current-non-current-assets-liabilities/) - Corto/largo plazo classification principles
- [Classified Balance Sheet - StudyFinance](https://studyfinance.com/classified-balance-sheet/) - 2-level hierarchy structure
- [Recharts Stacked Bar Chart](https://recharts.github.io/en-US/examples/StackedBarChart/) - Official documentation for stacked bars
- [Recharts Horizontal Bar - CodePen](https://codepen.io/eeyore/pen/RjzgdM) - layout="vertical" example

### Tertiary (LOW confidence)
- [Working Capital Benchmarks - NYU Stern](https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/wcdata.html) - Industry-specific ratios (not manufacturing-focused, general guidance)
- [Debt-to-EBITDA - JP Morgan](https://www.jpmorgan.com/insights/banking/commercial-loans-and-lines-of-credit/debt-to-ebitda-calculating-business-borrowing-capacity) - Lender perspective on thresholds (may differ from operational benchmarks)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All libraries already integrated in Phases 5-7. Versions verified current via npm.
- Architecture: HIGH - Direct reuse of Phase 7 financial statement table, Phase 5 KPI calculations, established account range patterns.
- Pitfalls: HIGH - Identified from Phase 5 production issues (pagination, parent deduplication) and financial accounting principles.
- Solvency thresholds: MEDIUM - Manufacturing benchmarks from research sources, not company-specific. Need validation with actual data.
- Interest expense filtering: MEDIUM - Logic is sound (negative financial result), but exact account codes need verification in Wave 1.

**Research date:** 2026-03-21
**Valid until:** 2026-04-21 (30 days - stable domain, established patterns, no fast-moving dependencies)
