# Phase 8: Capital Structure & Balance Sheet - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-03-21
**Phase:** 08-capital-structure-balance-sheet
**Areas discussed:** Balance sheet format, Liabilities detail, Solvency indicators, Page layout & sections

---

## Balance Sheet Format

### Q1: How should the balance sheet be presented?

| Option | Description | Selected |
|--------|-------------|----------|
| Financial statement table | Classic balance sheet table like Phase 7's cash flow statement — rows for major categories with month-by-month columns + annual total | ✓ |
| Side-by-side panels | Activo on the left, Pasivo+Capital on the right — visual A=P+C emphasis | |
| Expandable tree table | Hierarchical table starting collapsed, expanding to show all 4 dim_account levels | |

**User's choice:** Financial statement table
**Notes:** Familiar format for financial users, consistent with Phase 7 pattern

### Q2: How many hierarchy levels?

| Option | Description | Selected |
|--------|-------------|----------|
| 2 levels | Major categories + immediate subcategories | ✓ |
| 3 levels | Major categories → subcategories → individual accounts | |
| 1 level only | Just the 5-6 major totals | |

**User's choice:** 2 levels
**Notes:** Clean and scannable, matches typical financial report depth

### Q3: Column layout?

| Option | Description | Selected |
|--------|-------------|----------|
| Selected period only | Single column with saldo_final + YoY comparison column | |
| Month-by-month + annual | 12 monthly columns like Phase 7's financial statement table | |
| Selected period + prior year | Two columns: current period and same period last year | ✓ |

**User's choice:** Selected period + prior year
**Notes:** Balance sheet is a snapshot, not a flow — compact YoY comparison preferred

### Q4: Composition chart?

| Option | Description | Selected |
|--------|-------------|----------|
| Stacked horizontal bars | Two stacked bars for Activo and Pasivo+Capital composition | ✓ |
| No chart, table only | Just the financial statement table | |
| Donut/pie charts | Two donut charts for composition | |

**User's choice:** Stacked horizontal bars
**Notes:** Compact, shows proportions at a glance

---

## Liabilities Detail

### Q1: How should liabilities be sub-classified?

| Option | Description | Selected |
|--------|-------------|----------|
| Account range convention | Use account code ranges (200-209=CP, 210-299=LP). No schema change | ✓ |
| Add subcategory column | Migration to add subcategory field to dim_account | |
| Hardcoded mapping | Specific account codes in constants file | |

**User's choice:** Account range convention
**Notes:** Leverages existing Mexican COA conventions, no schema changes

### Q2: Liabilities detail granularity?

| Option | Description | Selected |
|--------|-------------|----------|
| 4 categories | Proveedores, Deuda Bancaria, Otros CP, Pasivos LP | |
| 2 categories only | Just Corto Plazo vs Largo Plazo totals | |
| Full account detail | Every individual Pasivo account with amounts | ✓ |

**User's choice:** Full account detail
**Notes:** Maximum visibility into all liability accounts

### Q3: Grouping structure?

| Option | Description | Selected |
|--------|-------------|----------|
| Grouped with subtotals | 4 category headers with accounts underneath | |
| Flat list | All Pasivo accounts in a single flat table sorted by code | ✓ |

**User's choice:** Flat list
**Notes:** Simple, sorted by account code

### Q4: Comparison columns?

| Option | Description | Selected |
|--------|-------------|----------|
| Current + prior year | Same 2-column pattern as balance sheet | ✓ |
| Current period only | Just one column with current balances | |

**User's choice:** Current + prior year
**Notes:** Consistent with balance sheet table pattern

---

## Solvency Indicators

### Q1: Which ratios?

| Option | Description | Selected |
|--------|-------------|----------|
| 3 core ratios | Endeudamiento, Apalancamiento, Cobertura de Intereses | |
| 5 ratios (extended) | + Deuda/EBITDA, Capital de Trabajo Neto | ✓ |
| 2 ratios only | Just Endeudamiento + Apalancamiento | |

**User's choice:** 5 ratios (extended)
**Notes:** Comprehensive solvency view

### Q2: Display format?

| Option | Description | Selected |
|--------|-------------|----------|
| Cards + 12-month trend chart | Phase 7 liquidity pattern: cards with sparklines + combined trend chart | ✓ |
| Cards only | Just ratio cards, no trend chart | |
| Table with monthly values | Financial statement table format for ratios | |

**User's choice:** Cards + 12-month trend chart
**Notes:** Consistent UX across dashboard

### Q3: Traffic lights?

| Option | Description | Selected |
|--------|-------------|----------|
| Traffic lights | Green/yellow/red per ratio with manufacturing thresholds | ✓ |
| Raw values + sparklines only | No traffic lights, just numbers and trends | |

**User's choice:** Traffic lights
**Notes:** Immediately scannable, consistent with Overview dashboard

---

## Page Layout & Sections

### Q1: Section ordering?

| Option | Description | Selected |
|--------|-------------|----------|
| KPI strip → BS table → Composition bars → Liabilities detail → Solvency cards + trends | Phase 7 pattern: summary at top, detail below | ✓ |
| Solvency cards (hero) → BS table → Liabilities detail → Composition bars | Lead with actionable metrics | |
| BS table (hero) → Solvency cards → Liabilities detail → Trends | Traditional financial report ordering | |

**User's choice:** KPI strip → BS table → Composition bars → Liabilities detail → Solvency cards + trends

### Q2: KPI strip content?

| Option | Description | Selected |
|--------|-------------|----------|
| 5 solvency KPIs | All 5 ratios with traffic lights | ✓ |
| 3 core + 2 balance totals | 3 ratios + Total Activo + Total Pasivo | |
| 3 core ratios only | Endeudamiento, Apalancamiento, Cobertura | |

**User's choice:** 5 solvency KPIs

### Q3: Selectors?

| Option | Description | Selected |
|--------|-------------|----------|
| Period only | No ScenarioSelector or ViewToggle for balance sheet | ✓ |
| Period + Scenario | Include scenario for budget comparison | |
| All three selectors | Full consistency with other pages | |

**User's choice:** Period only
**Notes:** Balance sheet is snapshot, scenario and YTD toggle not applicable

---

## Claude's Discretion

- Exact account range boundaries for corto/largo plazo within 200-299
- Traffic light thresholds for 4 new solvency ratios
- Chart styling, colors, layout details
- Loading and empty states

## Deferred Ideas

None — discussion stayed within phase scope
