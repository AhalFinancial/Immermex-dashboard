# Phase 7: Cash Flow & Liquidity - Research

**Researched:** 2026-03-20
**Domain:** Cash flow statement derivation (indirect method), liquidity metrics, break-even analysis
**Confidence:** HIGH

## Summary

Phase 7 delivers a comprehensive cash flow and liquidity analysis page at `/cashflow`. The phase builds on existing trial balance infrastructure to compute cash flow using the indirect method (start from net income, adjust for non-cash items and working capital changes). The implementation reuses established patterns from Phase 5 and Phase 6, including data fetching with pagination, monthly P&L delta calculations, and Recharts visualization components.

Research confirms that Recharts 3.8.0 (installed, published 2026-03-06) supports all required chart types: waterfall charts via Bar component with range values, radial bar charts for gauge visualization, and grouped bar charts for monthly cash flow series. The indirect method for cash flow is well-established and maps cleanly to the existing chart of accounts structure with clear account ranges for operating, investing, and financing activities.

**Primary recommendation:** Extend the existing `sumAccountRange` calculation pattern to derive cash flow components from trial balance deltas. Use Recharts Bar component with `[low, high]` range values for waterfall visualization, RadialBarChart for break-even gauge, and reuse existing GroupedBarSection for monthly series.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Cash flow derivation:**
- D-01: Use indirect method — start from net income, add back non-cash items, adjust for working capital changes (delta in receivables, payables, inventory)
- D-02: Full detail breakdown in 3 sections: Operating (net income + individual WC line items), Investing (fixed asset changes), Financing (debt/equity changes)
- D-03: Two cash flow visualizations:
  - (A) Category waterfall for selected month: net income → individual WC adjustments → investing items → financing items → closing cash
  - (B) Monthly bar chart showing each month's net cash flow as individual bars with a cumulative total as the final column
- D-04: Cash flow comparison table is YoY only (no budget columns) — cash flow is not budgeted line-by-line in this system

**Liquidity metrics display:**
- D-05: Cards + 12-month trend chart for razón circulante, prueba ácida, capital de trabajo
- D-06: Liquidity cards show raw ratio values with inline 12-month sparklines (NOT YoY deltas like overview dashboard)
- D-07: Prueba ácida excludes inventory accounts from current assets (standard acid test formula)
- D-08: Capital de trabajo shown as both absolute MXN value AND WC/Total Assets ratio

**Break-even analysis:**
- D-09: Cost classification: COGS (500-599) = variable costs, OpEx (600-699) = fixed costs
- D-10: Break-even calculated in both MXN (revenue-based) and TON (volume-based)
- D-11: Gauge/thermometer visualization showing break-even point as threshold line with current revenue position as filled bar
- D-12: No margin of safety percentage — the gauge communicates position visually

**Page layout & sections:**
- D-13: Section ordering: KPI summary strip → Category waterfall (hero) → Monthly cash flow bars + table → Liquidity cards + trend chart → Break-even gauge
- D-14: KPI summary strip at top showing: Net Cash Flow (month), Razón Circulante, Prueba Ácida, Capital de Trabajo
- D-15: Reuse same selectors (PeriodSelector + ScenarioSelector + ViewToggle) from dashboard/sales for consistency

### Claude's Discretion

- Exact account ranges for cash/bank accounts, receivables, payables, fixed assets within the chart of accounts
- Waterfall chart styling (colors for inflows vs outflows, connector lines)
- Gauge/thermometer design and color coding
- Sparkline styling within liquidity cards
- Loading states and empty state handling
- Whether to show a data table below the category waterfall

</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| CASH-01 | User can view historical cash flow derived from trial balance movements | Indirect method maps cleanly to trial balance structure; working capital changes computed as month-over-month deltas in receivables/payables/inventory accounts |
| CASH-02 | User can view liquidity metrics (razón circulante, prueba ácida, capital de trabajo) | Standard formulas verified: Current Ratio = Current Assets / Current Liabilities; Quick Ratio = (Current Assets - Inventory) / Current Liabilities; Working Capital = Current Assets - Current Liabilities |
| CASH-03 | User can view break-even analysis (fixed costs / contribution margin, current position vs break-even point) | Break-even formula verified: BEP(MXN) = Fixed Costs / Contribution Margin Ratio; BEP(TON) = Fixed Costs / (Price per TON - Variable Cost per TON); existing account structure separates COGS (variable) from OpEx (fixed) |
| CASH-04 | User can view cash flow waterfall chart showing inflows/outflows bridging opening to closing cash | Recharts waterfall implementation confirmed: use Bar component with range values `[low, high]` and custom shape function for color coding positive/negative flows |

</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| recharts | 3.8.0 | Charting library | Already installed and used extensively in Phases 5-6; supports all required chart types (waterfall via Bar ranges, radial bar for gauge, grouped bars for series) |
| date-fns | 4.1.0 | Date manipulation | Already installed; used for period calculations and formatting |
| @supabase/supabase-js | 2.99.1 | Database client | Already installed; used for all trial balance and sales data queries |

**Version verification:** All packages verified current via npm registry on 2026-03-20.

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| lucide-react | 0.577.0 | Icons for UI | Already installed; use for liquidity card icons, trend indicators |
| clsx | 2.1.1 | Conditional classes | Already installed; use for dynamic styling of waterfall bars, gauge colors |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Recharts | D3.js direct | More control but requires custom implementation; Recharts provides React-friendly abstraction with sufficient customization |
| Recharts | ApexCharts | Native gauge support but adds new dependency; Recharts RadialBarChart can create gauge-style charts |
| Recharts | CanvasJS/Syncfusion | Better waterfall support but commercial licenses required; Recharts is free and sufficient with custom logic |

**Installation:**
No new packages required — all dependencies already installed.

## Architecture Patterns

### Recommended Project Structure
```
src/lib/cashflow/
├── types.ts                 # CashFlowData, LiquidityMetrics, BreakEvenData
├── calculations.ts          # Indirect method calculations, liquidity formulas, break-even logic
├── data-fetching.ts         # Paginated TB fetching for cash flow periods
└── account-ranges.ts        # Account range constants (cash, AR, AP, inventory, fixed assets, debt)

src/app/cashflow/
├── page.tsx                 # Main cash flow page (layout + section orchestration)
└── components/
    ├── CashFlowSummary.tsx           # KPI strip (net cash flow, ratios)
    ├── WaterfallSection.tsx          # Category waterfall chart
    ├── MonthlyCashFlowSection.tsx    # Monthly bars + comparison table
    ├── LiquiditySection.tsx          # Cards + 12-month trend chart
    └── BreakEvenSection.tsx          # Gauge + metrics
```

### Pattern 1: Indirect Method Cash Flow Calculation
**What:** Start from net income (revenue - COGS - OpEx - financial result - tax), add back non-cash expenses (depreciation if tracked), adjust for working capital changes (increase in AR = cash outflow, increase in AP = cash inflow, increase in inventory = cash outflow).

**When to use:** CASH-01 requirement — derive operating cash flow from trial balance.

**Example:**
```typescript
// Reuse existing sumAccountRange and computeMonthlyPLSeries patterns
export function computeMonthlyCashFlow(
  trialBalances: Array<{ month: number; tb: TrialBalanceRow[] }>,
  salesAggregates: SalesAggregates[]
): CashFlowData[] {
  return trialBalances.map((current, idx) => {
    const tb = current.tb
    const priorTb = idx > 0 ? trialBalances[idx - 1].tb : null

    // 1. Start from net income (from P&L calculation)
    const plData = computeMonthlyPLSeries([current])[0]
    let operatingCashFlow = plData.net_income

    // 2. Add back non-cash expenses (depreciation not tracked separately in this system)
    // Skip this step per State.md: EBITDA = Operating Income

    // 3. Adjust for working capital changes (month-over-month deltas)
    if (priorTb) {
      // Accounts Receivable: increase = cash outflow (negative adjustment)
      const currentAR = sumAccountRange(tb, '103', '103') // Example range
      const priorAR = sumAccountRange(priorTb, '103', '103')
      const deltaAR = currentAR - priorAR
      operatingCashFlow -= deltaAR

      // Inventory: increase = cash outflow
      const currentInv = sumAccountRange(tb, '115', '119') // Example range
      const priorInv = sumAccountRange(priorTb, '115', '119')
      const deltaInv = currentInv - priorInv
      operatingCashFlow -= deltaInv

      // Accounts Payable: increase = cash inflow (positive adjustment)
      const currentAP = sumAccountRange(tb, '201', '201') // Example range
      const priorAP = sumAccountRange(priorTb, '201', '201')
      const deltaAP = currentAP - priorAP
      operatingCashFlow += deltaAP
    }

    // 4. Investing activities (fixed asset purchases/sales)
    const investingCashFlow = priorTb
      ? sumAccountRange(priorTb, '120', '131') - sumAccountRange(tb, '120', '131')
      : 0

    // 5. Financing activities (debt/equity changes)
    const financingCashFlow = priorTb
      ? sumAccountRange(tb, '200', '299') - sumAccountRange(priorTb, '200', '299')
      : 0

    return {
      month: current.month,
      operatingCashFlow,
      investingCashFlow,
      financingCashFlow,
      netCashFlow: operatingCashFlow + investingCashFlow + financingCashFlow,
      // Include individual components for waterfall breakdown
      netIncome: plData.net_income,
      wcAdjustments: { /* individual AR, AP, inventory deltas */ },
    }
  })
}
```

**Source:** [Indirect Method: Net Income to Operating Cash Flow | CFI](https://corporatefinanceinstitute.com/resources/accounting/indirect-method/)

### Pattern 2: Waterfall Chart with Recharts
**What:** Use Bar component with range values `[low, high]` to create sequential bars where each bar starts at the previous bar's ending point. Custom shape function colors bars based on positive (inflow) vs negative (outflow) vs total.

**When to use:** CASH-04 requirement — waterfall visualization of cash flow components.

**Example:**
```typescript
// Transform cash flow data into waterfall format
function computeWaterfallData(cashFlowItem: CashFlowData): WaterfallBar[] {
  let cumulative = 0
  const bars: WaterfallBar[] = []

  // Start with net income
  bars.push({
    label: 'Net Income',
    value: cashFlowItem.netIncome,
    start: 0,
    end: cashFlowItem.netIncome,
    type: cashFlowItem.netIncome >= 0 ? 'positive' : 'negative'
  })
  cumulative = cashFlowItem.netIncome

  // Add each WC adjustment
  Object.entries(cashFlowItem.wcAdjustments).forEach(([key, delta]) => {
    const start = cumulative
    const end = cumulative + delta
    bars.push({
      label: formatLabel(key),
      value: delta,
      start,
      end,
      type: delta >= 0 ? 'positive' : 'negative'
    })
    cumulative = end
  })

  // Investing and financing
  // ... (similar pattern)

  // Final total
  bars.push({
    label: 'Net Cash Flow',
    value: cumulative,
    start: 0,
    end: cumulative,
    type: 'total'
  })

  return bars.map(bar => ({
    ...bar,
    range: [Math.min(bar.start, bar.end), Math.max(bar.start, bar.end)]
  }))
}

// Recharts component
<BarChart data={waterfallData}>
  <Bar dataKey="range" shape={(props) => {
    const { fill, x, y, width, height, type } = props
    const color = type === 'positive' ? CHART_COLORS.positive
                : type === 'negative' ? CHART_COLORS.negative
                : CHART_COLORS.actual
    return <Rectangle {...props} fill={color} />
  }} />
</BarChart>
```

**Source:** [Recharts Waterfall Example](https://recharts.github.io/en-US/examples/Waterfall/)

### Pattern 3: Liquidity Ratios Calculation
**What:** Standard financial ratios computed from trial balance account ranges. Current Ratio = Current Assets / Current Liabilities. Quick Ratio (Acid Test) = (Current Assets - Inventory) / Current Liabilities. Working Capital = Current Assets - Current Liabilities.

**When to use:** CASH-02 requirement — liquidity metrics display.

**Example:**
```typescript
export function computeLiquidityMetrics(tb: TrialBalanceRow[]): LiquidityMetrics {
  // Current assets: accounts 102-131 per State.md
  const currentAssets = sumAccountRange(tb, '102', '131')

  // Current liabilities: account 200 per State.md
  const currentLiabilities = sumAccountRange(tb, '200', '200')

  // Inventory for acid test: estimate accounts 115-119
  const inventory = sumAccountRange(tb, '115', '119')

  // Total assets for WC ratio
  const totalAssets = sumAccountRange(tb, '100', '199')

  return {
    razonCirculante: currentLiabilities > 0 ? currentAssets / currentLiabilities : 0,
    pruebaAcida: currentLiabilities > 0 ? (currentAssets - inventory) / currentLiabilities : 0,
    capitalDeTrabajo: currentAssets - currentLiabilities,
    capitalDeTrabajoRatio: totalAssets > 0 ? (currentAssets - currentLiabilities) / totalAssets : 0,
  }
}
```

**Source:** [Acid-Test Ratio Formula | CFI](https://corporatefinanceinstitute.com/resources/accounting/acid-test-ratio/)

### Pattern 4: Break-Even Analysis
**What:** Break-even point is where total revenue equals total costs. BEP (MXN) = Fixed Costs / Contribution Margin Ratio, where Contribution Margin Ratio = (Revenue - Variable Costs) / Revenue. BEP (TON) = Fixed Costs / (Price per TON - Variable Cost per TON).

**When to use:** CASH-03 requirement — break-even gauge visualization.

**Example:**
```typescript
export function computeBreakEven(
  plData: MonthlyPL,
  salesData: SalesAggregates
): BreakEvenData {
  // Per D-09: COGS (500-599) = variable, OpEx (600-699) = fixed
  const revenue = plData.revenue
  const variableCosts = plData.cogs
  const fixedCosts = plData.opex

  // Contribution margin
  const contributionMargin = revenue - variableCosts
  const contributionMarginRatio = revenue > 0 ? contributionMargin / revenue : 0

  // Break-even in MXN
  const breakEvenMXN = contributionMarginRatio > 0
    ? fixedCosts / contributionMarginRatio
    : 0

  // Break-even in TON
  const salesTON = salesData.total_kgs / 1000
  const pricePerTON = salesTON > 0 ? revenue / salesTON : 0
  const variableCostPerTON = salesTON > 0 ? variableCosts / salesTON : 0
  const contributionPerTON = pricePerTON - variableCostPerTON
  const breakEvenTON = contributionPerTON > 0
    ? fixedCosts / contributionPerTON
    : 0

  return {
    breakEvenMXN,
    breakEvenTON,
    actualRevenue: revenue,
    actualVolumeTON: salesTON,
    contributionMarginRatio,
    isAboveBreakEven: revenue >= breakEvenMXN,
  }
}
```

**Source:** [Break-Even Analysis | CFI](https://corporatefinanceinstitute.com/resources/accounting/break-even-analysis/)

### Pattern 5: Gauge Chart with RadialBarChart
**What:** Use Recharts RadialBarChart with partial arc (endAngle < 360) to create gauge-style visualization. Use Label component to render value in center.

**When to use:** Break-even gauge per D-11.

**Example:**
```typescript
<RadialBarChart
  width={300}
  height={300}
  innerRadius="60%"
  outerRadius="90%"
  data={[{
    name: 'Break-Even',
    value: breakEvenData.actualRevenue,
    fill: breakEvenData.isAboveBreakEven ? CHART_COLORS.positive : CHART_COLORS.negative
  }]}
  startAngle={180}
  endAngle={0}
>
  <PolarGrid gridType="circle" />
  <RadialBar
    minAngle={15}
    background
    dataKey="value"
    max={breakEvenData.breakEvenMXN * 1.5}
  >
    <Label
      position="center"
      content={({ viewBox }) => {
        const { cx, cy } = viewBox
        return (
          <text x={cx} y={cy} textAnchor="middle">
            <tspan x={cx} dy="-0.5em" fontSize="24">
              {formatCurrency(breakEvenData.actualRevenue)}
            </tspan>
            <tspan x={cx} dy="1.5em" fontSize="14" fill="#64748b">
              BE: {formatCurrency(breakEvenData.breakEvenMXN)}
            </tspan>
          </text>
        )
      }}
    />
  </RadialBar>
</RadialBarChart>
```

**Source:** [Recharts Simple RadialBarChart](https://recharts.github.io/en-US/examples/SimpleRadialBarChart/)

### Anti-Patterns to Avoid

- **Fetching trial balance without pagination:** Supabase has 1000-row default limit. Always use `fetchTrialBalancePaginated` helper established in Phase 5/6.
- **Using TB saldo_final directly for monthly P&L:** Trial balance is cumulative YTD. Must compute month-over-month delta to get single-month figures.
- **Hardcoding account ranges without validation:** Account structure is company-specific. Use constants file and document assumptions.
- **Creating new chart components from scratch:** Reuse existing GroupedBarSection, TrendSection patterns. Extend with custom shape functions for waterfall.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Waterfall chart logic | Custom SVG path drawing with manual positioning | Recharts Bar with range values + shape function | Range values handle positioning automatically; shape function provides color control without manual coordinate math |
| Gauge/progress indicator | Custom SVG arc calculations | Recharts RadialBarChart with partial arc | Built-in support for radial bars, automatic scaling, responsive sizing |
| 12-month sparklines | Custom mini-chart implementation | Recharts LineChart with minimal config (no axes, small height) | Recharts handles responsive rendering, data formatting, hover states |
| Working capital delta calculation | Manual account-by-account differencing | Extend existing sumAccountRange function | Already handles parent deduplication and cross-segment hierarchy per Phase 5 fixes |
| Period-over-period data fetching | Multiple separate queries | Batch fetch with Promise.all + pagination helper | Established pattern in Phase 6 for multi-month queries |

**Key insight:** The indirect method for cash flow is deceptively complex when implemented from scratch (handle depreciation, gains/losses on asset sales, stock-based comp, etc.). Since this system doesn't track depreciation separately (per State.md: EBITDA = Operating Income), the implementation simplifies to working capital adjustments only.

## Runtime State Inventory

> This section omitted — Phase 7 is a greenfield implementation (new page, no renames or migrations).

## Common Pitfalls

### Pitfall 1: Incorrect Working Capital Adjustment Direction
**What goes wrong:** Increases in accounts receivable are treated as positive adjustments (cash inflow) when they should be negative (cash outflow), leading to inflated operating cash flow.

**Why it happens:** Confusion between balance sheet movement and cash impact. An increase in AR means sales were made on credit (no cash received yet), so it reduces cash flow.

**How to avoid:**
- Increase in current assets (AR, inventory) = subtract from cash flow (cash consumed)
- Increase in current liabilities (AP, accrued expenses) = add to cash flow (cash preserved)
- Use mnemonic: "Current asset up = cash down, current liability up = cash up"

**Warning signs:** Operating cash flow significantly higher than net income when revenue is growing (should be lower due to AR growth).

### Pitfall 2: Double-Counting Parent Accounts in Cash Flow Calculation
**What goes wrong:** Summing all accounts in a range without filtering out parent accounts leads to double-counting balances, inflating cash flow components.

**Why it happens:** The chart of accounts uses a 3-segment hierarchy (AAA-BBB-CCC) where parent accounts (e.g., 500-000-000) exist alongside leaf accounts (e.g., 501-001-003). Parent balances may already include child balances in some ERP systems.

**How to avoid:**
- Reuse existing `sumAccountRange` function from Phase 5, which already implements parent deduplication logic
- The function filters out accounts that have children in the dataset (cross-segment hierarchy support added in Phase 5-03)
- DO NOT write new aggregation logic — use the established pattern

**Warning signs:** Cash flow components are 2-3x larger than expected; account ranges like 500-599 show inflated COGS values.

### Pitfall 3: Treating Quick Ratio and Current Ratio Identically
**What goes wrong:** Using the same formula for both ratios, including inventory in quick ratio calculation, giving a false picture of immediate liquidity.

**Why it happens:** Both ratios use current assets and current liabilities, but quick ratio (acid test) specifically excludes inventory because it's not immediately convertible to cash.

**How to avoid:**
- Current Ratio = Current Assets / Current Liabilities (includes inventory)
- Quick Ratio = (Current Assets - Inventory) / Current Liabilities (excludes inventory)
- Per D-07, prueba ácida MUST exclude inventory accounts
- Identify inventory account range in chart of accounts (likely 115-119 based on typical numbering)

**Warning signs:** Quick ratio equals current ratio exactly; liquidity metrics don't change when inventory levels fluctuate significantly.

### Pitfall 4: Hardcoding 2026 in Period Queries
**What goes wrong:** Cash flow queries only return 2026 data, breaking when user selects 2024 or 2025 periods.

**Why it happens:** Copy-paste from examples that use fixed years instead of parameterized queries.

**How to avoid:**
- Use `period_id` joins to `dim_period` table instead of hardcoded years
- Accept `year` and `month` as parameters in data-fetching functions
- Follow pattern established in Phase 6: `fetchTrialBalancePaginated({ year, month })`

**Warning signs:** Page shows "no data" when user selects prior year periods; queries work for 2026 but fail for 2024/2025.

### Pitfall 5: Forgetting Cumulative YTD Nature of Trial Balance
**What goes wrong:** Using December TB saldo_final values directly as annual totals for cash flow, resulting in incorrect YTD calculations.

**Why it happens:** Trial balance P&L accounts (revenue 400-499, COGS 500-599) are cumulative year-to-date, not single-month figures. December shows full-year cumulative.

**How to avoid:**
- For monthly view: compute delta between current month TB and prior month TB (same pattern as Phase 6 computeMonthlyPLSeries)
- For YTD view: use current month TB directly (no delta needed)
- NEVER mix monthly and YTD figures in cash flow calculations
- Prior month TB is NULL for January — handle this edge case

**Warning signs:** January cash flow shows zero or very small values; monthly cash flow for December equals annual total.

## Code Examples

Verified patterns from project codebase and official sources:

### Account Range Aggregation (Reuse Pattern)
```typescript
// Source: src/lib/kpi/calculations.ts (Phase 5)
// DO NOT rewrite this — reuse the existing function
import { sumAccountRange } from '@/lib/kpi/calculations'

// Example: Get current assets for liquidity calculation
const currentAssets = sumAccountRange(trialBalance, '102', '131')
const currentLiabilities = sumAccountRange(trialBalance, '200', '200')
const razonCirculante = currentLiabilities > 0 ? currentAssets / currentLiabilities : 0
```

### Paginated Trial Balance Fetching (Reuse Pattern)
```typescript
// Source: src/lib/sales/data-fetching.ts (Phase 6)
// Fetch multiple months for cash flow series
import { fetchTrialBalancePaginated } from '@/lib/kpi/data-fetching'

async function fetchCashFlowPeriods(year: number, months: number[]) {
  const tbPromises = months.map(month =>
    fetchTrialBalancePaginated(supabase, year, month)
  )
  const trialBalances = await Promise.all(tbPromises)
  return months.map((month, idx) => ({ month, tb: trialBalances[idx] }))
}
```

### Waterfall Data Transformation
```typescript
// Source: Research — Recharts waterfall pattern
function transformToWaterfall(
  netIncome: number,
  wcAdjustments: Record<string, number>,
  investing: number,
  financing: number
): WaterfallBar[] {
  let cumulative = 0
  const bars: WaterfallBar[] = []

  const addBar = (label: string, value: number, type: 'positive' | 'negative' | 'total') => {
    const start = cumulative
    const end = cumulative + value
    bars.push({
      label,
      value,
      start,
      end,
      type,
      range: [Math.min(start, end), Math.max(start, end)]
    })
    cumulative = end
  }

  // Operating activities
  addBar('Net Income', netIncome, netIncome >= 0 ? 'positive' : 'negative')

  Object.entries(wcAdjustments).forEach(([key, delta]) => {
    addBar(key, delta, delta >= 0 ? 'positive' : 'negative')
  })

  // Investing and financing
  if (investing !== 0) addBar('Investing', investing, investing >= 0 ? 'positive' : 'negative')
  if (financing !== 0) addBar('Financing', financing, financing >= 0 ? 'positive' : 'negative')

  // Total
  addBar('Net Cash Flow', cumulative, 'total')

  return bars
}
```

### Monthly P&L Delta (Reuse Pattern)
```typescript
// Source: src/lib/sales/calculations.ts (Phase 6)
// Extend for cash flow working capital adjustments
function computeMonthlyWCChanges(
  trialBalances: Array<{ month: number; tb: TrialBalanceRow[] }>
): Array<{ month: number; deltaAR: number; deltaAP: number; deltaInv: number }> {
  return trialBalances.map((current, idx) => {
    if (idx === 0) {
      // January: no prior month, deltas are zero
      return { month: current.month, deltaAR: 0, deltaAP: 0, deltaInv: 0 }
    }

    const priorTb = trialBalances[idx - 1].tb

    // Accounts Receivable change (current - prior)
    const deltaAR = sumAccountRange(current.tb, '103', '103')
                  - sumAccountRange(priorTb, '103', '103')

    // Accounts Payable change
    const deltaAP = sumAccountRange(current.tb, '201', '201')
                  - sumAccountRange(priorTb, '201', '201')

    // Inventory change
    const deltaInv = sumAccountRange(current.tb, '115', '119')
                   - sumAccountRange(priorTb, '115', '119')

    return { month: current.month, deltaAR, deltaAP, deltaInv }
  })
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Direct method cash flow (track actual cash receipts/payments) | Indirect method (derive from accrual-basis income statement) | Standard practice since 1980s | Indirect method is easier when working with trial balance data; no need to track individual cash transactions |
| Manual waterfall chart creation in Excel | Recharts Bar with range values | Recharts 2.0+ (2020) | Automated positioning and responsive rendering; no manual coordinate calculations |
| Separate libraries for gauge charts | Recharts RadialBarChart partial arc | Recharts 2.0+ (2020) | Single charting library for all visualizations; consistent API and styling |
| Custom sparkline implementations | Recharts minimal LineChart | Common pattern 2020+ | Reuse full-featured chart library with minimal config instead of reinventing |

**Deprecated/outdated:**
- Using fixed-width SVG charts instead of ResponsiveContainer: Recharts ResponsiveContainer handles responsive sizing automatically
- Computing break-even without contribution margin: Modern practice uses contribution margin ratio for more accurate fixed cost allocation
- Excluding working capital changes from operating cash flow: GAAP/IFRS require working capital adjustments in indirect method

## Open Questions

1. **Exact account codes for cash flow components**
   - What we know: Chart of accounts uses 3-segment format (AAA-BBB-CCC); current assets 102-131, current liabilities 200, COGS 500-599, OpEx 600-699
   - What's unclear: Specific codes for cash/bank (likely 101 or 102), accounts receivable (likely 103-104), accounts payable (likely 201), inventory (likely 115-119), fixed assets (likely 120-131), debt (likely 202-210)
   - Recommendation: During Wave 0 (setup), scan actual trial balance data for these account types and document exact ranges in `account-ranges.ts` constant file; verify with user if ambiguous

2. **Handling of January cash flow with no prior month**
   - What we know: January is first month of year, no prior month TB available for delta calculation
   - What's unclear: Should January show zero working capital adjustments (no delta), or use December prior year as baseline (requires cross-year fetch)
   - Recommendation: For simplicity, treat January as having zero working capital changes (operatingCashFlow = netIncome); note this limitation in UI with tooltip; cross-year delta can be Phase 10 enhancement

3. **Sparkline implementation for liquidity cards**
   - What we know: D-06 specifies "inline 12-month sparklines" within cards, not full charts
   - What's unclear: Use Recharts minimal LineChart (no axes, small height) or a dedicated sparkline library (react-sparklines, react-tiny-sparkline)
   - Recommendation: Use Recharts LineChart with minimal config to maintain single charting library; configure with `width={100} height={30}` and hide axes/grid for inline appearance

## Validation Architecture

> Nyquist validation is not explicitly disabled in config.json, so this section is included.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | None detected — Wave 0 must set up test infrastructure |
| Config file | None — see Wave 0 gap |
| Quick run command | TBD — after framework installation |
| Full suite command | TBD — after framework installation |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| CASH-01 | Cash flow derived from TB movements shows correct operating/investing/financing sections | unit | TBD after framework setup | ❌ Wave 0 |
| CASH-01 | Working capital adjustments compute correct deltas (AR, AP, inventory) | unit | TBD | ❌ Wave 0 |
| CASH-02 | Liquidity ratios compute correct values (current ratio, quick ratio, working capital) | unit | TBD | ❌ Wave 0 |
| CASH-02 | Quick ratio excludes inventory from current assets | unit | TBD | ❌ Wave 0 |
| CASH-03 | Break-even calculation uses correct fixed/variable cost classification | unit | TBD | ❌ Wave 0 |
| CASH-03 | Break-even computed in both MXN and TON | unit | TBD | ❌ Wave 0 |
| CASH-04 | Waterfall data transformation produces correct range values and cumulative totals | unit | TBD | ❌ Wave 0 |
| CASH-04 | Waterfall chart renders with correct colors for positive/negative/total bars | smoke | Manual visual verification | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** Quick unit tests for calculations module (< 30 seconds)
- **Per wave merge:** Full calculation test suite + smoke test of page rendering
- **Phase gate:** All tests green + manual verification of chart visualizations before `/gsd:verify-work`

### Wave 0 Gaps
**Critical:** No test framework detected in project. Wave 0 must install and configure test infrastructure before implementation begins.

Recommended approach:
- [ ] Install Vitest (preferred for Vite-based Next.js projects) or Jest
- [ ] Create `vitest.config.ts` or `jest.config.js` with TypeScript support
- [ ] Create `tests/lib/cashflow/calculations.test.ts` — covers cash flow logic, liquidity formulas, break-even
- [ ] Add test scripts to package.json: `"test": "vitest"`, `"test:ui": "vitest --ui"`

**Rationale:** Phase 7 involves complex financial calculations (indirect method, working capital adjustments, break-even formulas) that are error-prone and difficult to debug visually. Unit tests are essential to validate calculation correctness before UI integration. Manual testing alone is insufficient for financial accuracy.

## Sources

### Primary (HIGH confidence)
- Recharts npm package version 3.8.0 (verified 2026-03-20, published 2026-03-06) — current and stable
- Project codebase patterns (src/lib/kpi/calculations.ts, src/lib/sales/calculations.ts, src/app/sales/components/) — established and tested in Phases 5-6
- [Indirect Method: Net Income to Operating Cash Flow | CFI](https://corporatefinanceinstitute.com/resources/accounting/indirect-method/) — authoritative accounting source
- [Acid-Test Ratio Formula | CFI](https://corporatefinanceinstitute.com/resources/accounting/acid-test-ratio/) — standard liquidity ratio definition
- [Break-Even Analysis | CFI](https://corporatefinanceinstitute.com/resources/accounting/break-even-analysis/) — standard formula verification

### Secondary (MEDIUM confidence)
- [Recharts Waterfall Example](https://recharts.github.io/en-US/examples/Waterfall/) — official documentation for waterfall pattern
- [Recharts Simple RadialBarChart](https://recharts.github.io/en-US/examples/SimpleRadialBarChart/) — official documentation for gauge pattern
- [How Accounts Receivable Affects the Cash Flow Statement | Resolve](https://resolvepay.com/blog/post/how-accounts-receivable-affects-the-cash-flow-statement/) — working capital adjustment direction
- [Cash Flow Statement Explanation | Bench Accounting](https://www.bench.co/blog/accounting/cash-flow-statements) — indirect method breakdown

### Tertiary (LOW confidence)
- [Tutorial: How to Create a Waterfall Chart in Recharts | Medium](https://medium.com/2359media/tutorial-how-to-create-a-waterfall-chart-in-recharts-15a0e980d4b) — community tutorial (not official docs)
- GitHub issues and CodeSandbox examples — community implementations, not authoritative

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — All packages already installed and version-verified; Recharts 3.8.0 published 2026-03-06
- Architecture: HIGH — Existing patterns from Phase 5/6 proven in production; indirect method is standard accounting practice
- Account ranges: MEDIUM — Chart of accounts structure is known (3-segment format, general ranges), but exact codes for cash/AR/AP/inventory need verification with actual data
- Pitfalls: HIGH — Based on known Supabase pagination issues (documented in State.md), YTD trial balance behavior (verified in Phase 6), and standard accounting errors

**Research date:** 2026-03-20
**Valid until:** 2026-04-20 (30 days — stable domain with minimal API changes expected)
