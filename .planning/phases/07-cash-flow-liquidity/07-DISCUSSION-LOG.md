# Phase 7: Cash Flow & Liquidity - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-03-20
**Phase:** 07-cash-flow-liquidity
**Areas discussed:** Cash flow derivation, Liquidity metrics display, Break-even analysis, Page layout & sections

---

## Cash Flow Derivation

### Q1: How should cash flow be derived from the trial balance?

| Option | Description | Selected |
|--------|-------------|----------|
| Indirect method | Start from net income, add back non-cash items, adjust for WC changes | ✓ |
| Direct method | Sum actual cash inflows/outflows from cash-related accounts | |
| Simplified balance delta | Opening vs closing cash balance with net change only | |

**User's choice:** Indirect method (recommended)
**Notes:** Standard approach matching existing P&L data structure

### Q2: What level of cash flow breakdown?

| Option | Description | Selected |
|--------|-------------|----------|
| 3 sections | Operating, Investing, Financing — standard corporate format | |
| Operating only | Just operating cash flow details | |
| Full detail | 3 sections PLUS sub-items within each as individual waterfall steps | ✓ |

**User's choice:** Full detail
**Notes:** Individual working capital line items visible in waterfall

### Q3: Waterfall period — single month or YTD?

| Option | Description | Selected |
|--------|-------------|----------|
| Single month | Waterfall for selected month only | |
| YTD cumulative | Accumulated from January through selected month | |
| Both with toggle | Monthly/YTD toggle switches the waterfall view | |

**User's choice:** "Month by month with a total at the end/final column"
**Notes:** User described a monthly trajectory chart with running total — different from the options presented. Led to clarification question.

### Q4: Clarification — two visualizations or one?

| Option | Description | Selected |
|--------|-------------|----------|
| Both A + B | Category waterfall (selected month breakdown) + monthly bar chart (trajectory + total) | ✓ |
| Only monthly bars + total | Just month-by-month net cash flow bars with cumulative total | |

**User's choice:** Both A + B
**Notes:** Two distinct cash flow visualizations confirmed

---

## Liquidity Metrics Display

### Q1: How should liquidity metrics be presented?

| Option | Description | Selected |
|--------|-------------|----------|
| Cards + trend chart | KPI cards + 12-month trend line chart | ✓ |
| Trend chart only | Just the 12-month trend lines | |
| Cards only | Current-month snapshot only | |

**User's choice:** Cards + trend chart (recommended)

### Q2: Prueba ácida exclusions?

| Option | Description | Selected |
|--------|-------------|----------|
| Exclude inventory accounts | Standard acid test: (Current Assets - Inventory) / Current Liabilities | ✓ |
| Exclude inventory + prepaid | Stricter: also exclude anticipos | |
| You decide | Claude determines based on chart of accounts | |

**User's choice:** Exclude inventory accounts (recommended)

### Q3: Liquidity card comparison style?

| Option | Description | Selected |
|--------|-------------|----------|
| YoY deltas | Current ratio + delta vs prior year + traffic light | |
| Raw values + sparkline | Current ratio with inline 12-month sparkline | ✓ |
| Both | YoY delta AND sparkline | |

**User's choice:** Raw values + sparkline
**Notes:** Departure from overview dashboard pattern — liquidity cards focus on trends rather than point-in-time YoY comparison

### Q4: Capital de trabajo format?

| Option | Description | Selected |
|--------|-------------|----------|
| Absolute MXN | Current Assets - Current Liabilities in MXN | |
| Both MXN + ratio | Absolute value AND WC/Total Assets percentage | ✓ |
| You decide | Claude picks | |

**User's choice:** Both MXN + ratio

---

## Break-Even Analysis

### Q1: How to split fixed vs variable costs?

| Option | Description | Selected |
|--------|-------------|----------|
| COGS variable, OpEx fixed | COGS (500-599) = variable, OpEx (600-699) = fixed | ✓ |
| Manual classification | Add fixed/variable flag to dim_account_mapping | |
| You decide | Claude determines based on manufacturing patterns | |

**User's choice:** COGS variable, OpEx fixed (recommended)

### Q2: Break-even visualization?

| Option | Description | Selected |
|--------|-------------|----------|
| Gauge/thermometer | Visual gauge with break-even threshold line and current position | ✓ |
| Line chart intersection | Classic textbook revenue/cost intersection chart | |
| Simple card with indicator | KPI card with green/red indicator | |

**User's choice:** Gauge/thermometer (recommended)

### Q3: Break-even unit?

| Option | Description | Selected |
|--------|-------------|----------|
| MXN | Revenue-based break-even in pesos | |
| TON | Volume-based break-even in tons | |
| Both | Both MXN and TON break-even points | ✓ |

**User's choice:** Both

### Q4: Show margin of safety percentage?

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, show margin of safety | (Actual Revenue - BE Revenue) / Actual Revenue % | |
| No, just the gauge | Gauge already communicates position visually | ✓ |

**User's choice:** No, just the gauge

---

## Page Layout & Sections

### Q1: Section ordering?

| Option | Description | Selected |
|--------|-------------|----------|
| Waterfall hero → CF → Liquidity → BE | Category waterfall at top, most impactful visual first | ✓ |
| Liquidity → CF → Waterfall → BE | Quick-glance metrics first, top-down approach | |
| CF bars → Waterfall → Liquidity → BE | Monthly trajectory first, chronological flow | |

**User's choice:** Waterfall hero → Cash flow → Liquidity → Break-even (recommended)

### Q2: KPI summary strip?

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, with key cash metrics | Net CF, Razón Circulante, Prueba Ácida, Capital de Trabajo | ✓ |
| No summary strip | Dive straight into waterfall | |
| You decide | Claude determines | |

**User's choice:** Yes, with key cash metrics (recommended)

### Q3: Cash flow table columns?

| Option | Description | Selected |
|--------|-------------|----------|
| YoY only | Month, Actual CF, Prior Year CF, Δ YoY, % | ✓ |
| Include budget | Full comparison like sales page | |
| You decide | Conditional on budget data availability | |

**User's choice:** YoY only (recommended)

### Q4: Selectors?

| Option | Description | Selected |
|--------|-------------|----------|
| Same selectors | Reuse PeriodSelector + ScenarioSelector + ViewToggle | ✓ |
| Period only | Just period selector, no scenario/view toggle | |

**User's choice:** Same selectors (recommended)

---

## Claude's Discretion

- Exact account ranges for cash/bank, receivables, payables, fixed assets
- Waterfall chart styling (inflow/outflow colors, connectors)
- Gauge/thermometer design and color coding
- Sparkline styling within liquidity cards
- Loading states and empty state handling
- Whether to show data table below category waterfall

## Deferred Ideas

None — discussion stayed within phase scope
