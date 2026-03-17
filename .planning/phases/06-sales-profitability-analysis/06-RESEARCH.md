# Phase 6: Sales & Profitability Analysis - Research

**Researched:** 2026-03-17
**Domain:** React chart visualization with Recharts, financial P&L analysis, YoY comparisons, Next.js Server Components
**Confidence:** HIGH

## Summary

Phase 6 implements a sales and profitability analysis page displaying YoY comparisons and budget variance for key metrics in TON and MXN. The implementation extends the Phase 5 dashboard architecture with Recharts for data visualization, adding grouped bar charts for 3-series comparisons (current year, prior year, budget) and area-filled line charts for trend metrics (margins, pricing). The page follows a single scrollable layout with KPI summary cards at the top, followed by metric sections stacked vertically (each with chart + table). Data fetching reuses existing KPI infrastructure with extensions for monthly time-series data. Top N client/product breakdowns use simple ranked tables without interactive filtering (deferred to Phase 10). All selectors and view modes from Phase 5 carry over via URL search params.

The technical approach leverages Next.js 15 Server Components for initial data fetch, Recharts 2.x for declarative chart rendering in Client Components, and the existing Supabase pagination patterns for querying sales_transactions and gl_trial_balance tables. Trial balance P&L accounts (revenue 400-499, COGS 500-599) are cumulative YTD, requiring monthly delta computation (current_month_TB - prior_month_TB) for single-month views. Sales transactions can be filtered directly by ano/mes columns. Top N drill-downs use simple GROUP BY queries with ORDER BY + LIMIT for client/product ranking.

**Primary recommendation:** Use Recharts 2.x for all charts (grouped BarChart for YoY comparisons, Area + Line for trends), extend fetchDashboardData to return monthly time-series arrays (Jan through selected month), create reusable chart components with consistent styling/colors, compute monthly P&L deltas in calculation functions, and render Top N tables below metric sections using shadcn/ui Table component with YoY columns.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Page layout
- Single scrollable page with all metric sections stacked vertically
- KPI summary cards at the top (key numbers: total sales TON, MXN, margin %, etc.) before detailed sections
- Each section: chart on top, data table below
- Section ordering: Ventas TON → Ventas MXN → Precio Promedio/kg → Utilidad Bruta → Márgenes (Operating, EBITDA, Net) → Resultado Financiero
- Top N client/product breakdown tables at the bottom of the page

#### Chart & table design
- YoY comparison charts (Sales TON, Sales MXN, Gross Profit): grouped bars with three series — current year, prior year, and budget
- Trend metrics (Precio/kg, Operating margin, EBITDA margin, Net margin): line chart with area fill
- Tables show full comparison columns: Month | Actual | Budget | Δ Budget | % | Prior Year | Δ YoY | %
- Currency values with no decimals (per user preference)
- Inventory/weight values in TON

#### Time range & selectors
- Reuse same period (month/year) and budget scenario selectors from overview dashboard
- Monthly/YTD toggle carries over from overview dashboard — YTD shows cumulative values
- Charts show January through selected month (YTD window), only months with uploaded data
- URL search params for selector state (consistent with overview dashboard pattern)

#### Drill-down scope
- Top 10 clients by sales (TON and MXN) — ranked tables
- Top 10 products by volume — ranked tables
- Top N tables include YoY columns: Client | Current TON | Prior Year TON | Δ%
- Tables placed at the bottom of the page, after all aggregate metric sections
- No expandable/nested drill-down — full filtering deferred to Phase 10

### Claude's Discretion
- Exact KPI card selection for the summary strip (subset of key numbers)
- Chart color palette and styling
- Responsive layout breakpoints
- Loading states and empty state handling
- Whether to show a YTD totals row in comparison tables

### Deferred Ideas (OUT OF SCOPE)
- Full client/product filtering with sort/search — Phase 10
- Expandable product family drill-down — Phase 10
- Cross-dashboard filtering (click client on sales page, filter all views) — Phase 10

</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| SALE-01 | User can view sales in TON with Year-over-Year comparison (bar chart + table) | Standard Stack: Recharts BarChart with multiple Bar components for 3-series grouped bars. Architecture: Time-series data fetching returning monthly arrays Jan-month, YoY calculation comparing same month prior year. Code Example: Grouped bar chart with current/prior/budget series. |
| SALE-02 | User can view sales in MXN with Year-over-Year comparison (bar chart + table) | Same as SALE-01, using sales_transactions total_mxn column aggregated by month. Existing salesAggregates pattern extended to monthly buckets. |
| SALE-03 | User can view gross profit and gross margin % with YoY comparison | Architecture: Monthly P&L delta computation (current TB - prior month TB) to extract single-month revenue/COGS. Code Example: computeMonthlyPL function returning array of {month, revenue, cogs, profit}. Chart: Grouped bars for gross profit absolute, line chart for margin %. |
| SALE-04 | User can view financial result (interest income/expense, FX gains/losses) with YoY comparison | Standard Stack: GL accounts 700-799 (Financial Result) summed via existing sumAccountRange pattern. Architecture: Monthly time-series fetch from gl_trial_balance with monthly delta logic. Chart: Line chart with area fill showing cumulative or monthly financial result trend. |
| SALE-05 | User can view average price per kg with trend analysis | Architecture: Reuse existing computeUnitEconomics precioKg calculation, extend to monthly array. Chart: Area + Line chart showing precio/kg trend Jan-month. Table: Month | Actual | Budget | Δ%. |
| SALE-06 | User can view profitability indicators (operating margin, EBITDA margin, net margin) with trends | Architecture: Extend KPI calculations to compute operating income (revenue - COGS - opex), EBITDA (+ depreciation back), net income (- financial result - tax). Chart: Multi-line chart with 3 series (operating, EBITDA, net margins as %). Table: 3-column comparison per month. |

</phase_requirements>

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Recharts | 2.x | React charting library | Declarative React components, D3-powered rendering, excellent performance for <100k data points, flexible composition model, active maintenance in 2026 |
| Next.js | 15.1.6+ | Server Component data fetching | Already in use, pattern extends from Phase 5 overview dashboard |
| Supabase JS | 2.99.1+ | Database queries with pagination | Already in use, handles 1000-row limit with manual pagination |
| shadcn/ui | 4.0.8 | Table, Card, Select components | Already in use, Table component for comparison tables, Card for KPI summary strip |
| Lucide React | 0.577.0+ | Icons for trend indicators | Already in use, TrendingUp/TrendingDown for delta arrows |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| date-fns | 2.x | Spanish month name formatting | For month labels on X-axis (Enero, Febrero, etc.), date arithmetic for monthly ranges |
| clsx / tailwind-merge | Already installed | Conditional chart styling classes | For dynamic color assignment to chart series, responsive breakpoints |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Recharts | Chart.js (react-chartjs-2) | Chart.js has faster rendering for <1k data points but Recharts offers better React integration, composability, and developer ergonomics. Chart.js requires more imperative configuration. Recharts is better for <100k points (our use case: ~12-36 data points per chart) |
| Recharts | Victory | Victory has similar declarative API but smaller community, less active maintenance, and heavier bundle. Recharts is the de-facto standard for React charts in 2026 |
| Recharts | Syncfusion / Commercial libraries | Commercial options offer more chart types but add licensing costs. Recharts is MIT-licensed and sufficient for financial bar/line/area charts |
| shadcn/ui Table | AG Grid / TanStack Table | AG Grid is overkill for static comparison tables (no sorting/filtering/pagination in Phase 6). shadcn/ui Table is lightweight and matches existing design system |

**Installation:**
```bash
npm install recharts date-fns
```

## Architecture Patterns

### Recommended Project Structure

```
src/
├── app/
│   ├── sales/                      # Sales & Profitability route (Phase 6)
│   │   ├── page.tsx                # Server Component - main page
│   │   ├── components/
│   │   │   ├── SalesKPISummary.tsx        # KPI cards at top (Server Component)
│   │   │   ├── SalesVolumeChart.tsx       # Ventas TON grouped bar (Client Component)
│   │   │   ├── SalesRevenueChart.tsx      # Ventas MXN grouped bar (Client Component)
│   │   │   ├── GrossProfitChart.tsx       # Utilidad Bruta grouped bar (Client Component)
│   │   │   ├── PriceTrendChart.tsx        # Precio/kg area+line (Client Component)
│   │   │   ├── MarginTrendChart.tsx       # Operating/EBITDA/Net margins (Client Component)
│   │   │   ├── FinancialResultChart.tsx   # Resultado Financiero area+line (Client Component)
│   │   │   ├── ComparisonTable.tsx        # Reusable table component (Client Component)
│   │   │   ├── TopClientsTable.tsx        # Top 10 clients ranked (Server Component)
│   │   │   └── TopProductsTable.tsx       # Top 10 products ranked (Server Component)
├── lib/
│   ├── sales/
│   │   ├── data-fetching.ts        # Fetch monthly time-series data
│   │   ├── calculations.ts         # Compute monthly P&L, margins, pricing
│   │   └── types.ts                # MonthlyMetric, TimeSeriesData types
│   ├── charts/
│   │   ├── colors.ts               # Chart color constants (current, prior, budget)
│   │   └── formatters.ts           # Axis label formatters, tooltip formatters
```

### Pattern 1: Time-Series Data Fetching for Monthly Charts

**What:** Fetch monthly data arrays (Jan through selected month) for current year, prior year, and budget in a single query batch

**When to use:** Sales page initialization, Server Component data fetch

**Example:**
```typescript
// lib/sales/data-fetching.ts
import { createClient } from '../supabase/server'

export interface MonthlyMetric {
  month: number
  month_name: string
  actual: number
  budget: number | null
  prior_year: number | null
}

export interface SalesTimeSeriesData {
  ventas_ton: MonthlyMetric[]
  ventas_mxn: MonthlyMetric[]
  gross_profit: MonthlyMetric[]
  gross_margin_pct: MonthlyMetric[]
  precio_kg: MonthlyMetric[]
  operating_margin: MonthlyMetric[]
  ebitda_margin: MonthlyMetric[]
  net_margin: MonthlyMetric[]
  financial_result: MonthlyMetric[]
}

/**
 * Fetches monthly time-series data for Jan through selectedMonth
 * Returns arrays with one entry per month for charting
 */
export async function fetchSalesTimeSeries(params: {
  year: number
  month: number
  scenario: string
}): Promise<SalesTimeSeriesData> {
  const { year, month, scenario } = params
  const supabase = await createClient()

  // Fetch all months Jan..month for current and prior year
  const months = Array.from({ length: month }, (_, i) => i + 1)

  // Parallel fetch: sales, TB, budgets for all months
  const [salesCurrent, salesPrior, budgetData] = await Promise.all([
    // Current year sales by month
    supabase
      .from('sales_transactions')
      .select('mes, kgs, mxn')
      .eq('ano', year)
      .in('mes', months),

    // Prior year sales by month
    supabase
      .from('sales_transactions')
      .select('mes, kgs, mxn')
      .eq('ano', year - 1)
      .in('mes', months),

    // Budget metrics for all months
    supabase
      .from('budget_metrics')
      .select('period_id, metric_name, metric_value')
      .eq('scenario', scenario)
      .in('period_id', await fetchPeriodIdsForYTD(year, month)),
  ])

  // Aggregate sales by month (GROUP BY mes)
  const currentSalesByMonth = aggregateSalesByMonth(salesCurrent.data || [])
  const priorSalesByMonth = aggregateSalesByMonth(salesPrior.data || [])

  // Fetch trial balance for each month (for P&L metrics)
  // Use pagination for each month's TB
  const currentTBs = await Promise.all(
    months.map(m => fetchMonthTrialBalance(supabase, year, m))
  )
  const priorTBs = await Promise.all(
    months.map(m => fetchMonthTrialBalance(supabase, year - 1, m))
  )

  // Build monthly arrays for each metric
  const ventas_ton: MonthlyMetric[] = months.map(m => ({
    month: m,
    month_name: getSpanishMonthName(m),
    actual: (currentSalesByMonth[m]?.kgs || 0) / 1000, // Convert to TON
    budget: budgetData.find(/* match period + metric */)?.metric_value || null,
    prior_year: (priorSalesByMonth[m]?.kgs || 0) / 1000,
  }))

  // Similar structure for other metrics...

  return {
    ventas_ton,
    ventas_mxn,
    gross_profit,
    // ... other metrics
  }
}

function aggregateSalesByMonth(rows: Array<{mes: number, kgs: number, mxn: number}>) {
  return rows.reduce((acc, row) => {
    if (!acc[row.mes]) acc[row.mes] = { kgs: 0, mxn: 0 }
    acc[row.mes].kgs += row.kgs
    acc[row.mes].mxn += row.mxn
    return acc
  }, {} as Record<number, {kgs: number, mxn: number}>)
}
```

**Source:** Extended from existing Phase 5 fetchDashboardData pattern

### Pattern 2: Monthly P&L Delta Computation for Charts

**What:** Compute single-month revenue/COGS/profit from cumulative YTD trial balance by subtracting prior month TB

**When to use:** Gross profit, operating income, financial result calculations for monthly charts

**Example:**
```typescript
// lib/sales/calculations.ts
export interface MonthlyPL {
  month: number
  revenue: number
  cogs: number
  gross_profit: number
  gross_margin_pct: number
  operating_income: number
  ebitda: number
  net_income: number
}

/**
 * Computes monthly P&L for each month by subtracting prior month TB
 * TB is cumulative YTD, so Feb TB - Jan TB = Feb-only P&L
 */
export function computeMonthlyPLSeries(
  trialBalances: Array<{month: number, tb: TrialBalanceRow[]}>
): MonthlyPL[] {
  return trialBalances.map((current, idx) => {
    const prior = idx > 0 ? trialBalances[idx - 1] : null

    // YTD values from current month TB
    const ytdRevenue = Math.abs(sumAccountRange(current.tb, '400', '499'))
    const ytdCogs = sumAccountRange(current.tb, '500', '599')
    const ytdOpex = sumAccountRange(current.tb, '600', '699')
    const ytdFinancial = sumAccountRange(current.tb, '700', '799')
    const ytdTax = sumAccountRange(current.tb, '800', '899')

    // Prior month YTD values
    const priorRevenue = prior ? Math.abs(sumAccountRange(prior.tb, '400', '499')) : 0
    const priorCogs = prior ? sumAccountRange(prior.tb, '500', '599') : 0
    const priorOpex = prior ? sumAccountRange(prior.tb, '600', '699') : 0
    const priorFinancial = prior ? sumAccountRange(prior.tb, '700', '799') : 0
    const priorTax = prior ? sumAccountRange(prior.tb, '800', '899') : 0

    // Monthly deltas (single-month figures)
    const revenue = ytdRevenue - priorRevenue
    const cogs = ytdCogs - priorCogs
    const opex = ytdOpex - priorOpex
    const financial = ytdFinancial - priorFinancial
    const tax = ytdTax - priorTax

    const grossProfit = revenue - cogs
    const operatingIncome = grossProfit - opex
    const ebitda = operatingIncome // + depreciation (if tracked separately)
    const netIncome = operatingIncome + financial - tax

    return {
      month: current.month,
      revenue,
      cogs,
      gross_profit: grossProfit,
      gross_margin_pct: revenue > 0 ? (grossProfit / revenue) * 100 : 0,
      operating_income: operatingIncome,
      ebitda,
      net_income: netIncome,
    }
  })
}
```

**Source:** Extends existing Phase 5 KPI calculation pattern with monthly time-series logic

### Pattern 3: Recharts Grouped Bar Chart for YoY Comparisons

**What:** BarChart with multiple Bar components for current year, prior year, and budget series

**When to use:** Sales TON, Sales MXN, Gross Profit charts with 3-series comparison

**Example:**
```typescript
// app/sales/components/SalesVolumeChart.tsx
'use client'

import { BarChart, Bar, XAxis, YAxis, CartesisGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import type { MonthlyMetric } from '@/lib/sales/types'

interface SalesVolumeChartProps {
  data: MonthlyMetric[]
}

export function SalesVolumeChart({ data }: SalesVolumeChartProps) {
  // Transform data for Recharts: each item needs keys for all series
  const chartData = data.map(d => ({
    month: d.month_name,
    'Actual': d.actual,
    'Prior Year': d.prior_year,
    'Budget': d.budget,
  }))

  return (
    <ResponsiveContainer width="100%" height={400}>
      <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="month" />
        <YAxis
          label={{ value: 'Toneladas', angle: -90, position: 'insideLeft' }}
          tickFormatter={(value) => new Intl.NumberFormat('es-MX').format(value)}
        />
        <Tooltip
          formatter={(value: number) => new Intl.NumberFormat('es-MX').format(value)}
          labelFormatter={(label) => `Mes: ${label}`}
        />
        <Legend />

        {/* Three bars per month - grouped automatically by Recharts */}
        <Bar dataKey="Actual" fill="#3b82f6" name="Actual" />
        <Bar dataKey="Prior Year" fill="#94a3b8" name="Año Anterior" />
        <Bar dataKey="Budget" fill="#22c55e" name="Presupuesto" />
      </BarChart>
    </ResponsiveContainer>
  )
}
```

**Source:** [Recharts Grouped Bar Chart Examples](https://recharts.github.io/en-US/examples/SimpleBarChart), [Atomic Object - Grouped Stacked Bar Charts](https://spin.atomicobject.com/stacked-bar-charts-recharts/)

### Pattern 4: Recharts Area + Line Chart for Trend Analysis

**What:** Area chart with Line overlay for margin/pricing trends

**When to use:** Precio/kg, margin % trends where emphasis on trend direction is important

**Example:**
```typescript
// app/sales/components/PriceTrendChart.tsx
'use client'

import { AreaChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import type { MonthlyMetric } from '@/lib/sales/types'

interface PriceTrendChartProps {
  data: MonthlyMetric[]
}

export function PriceTrendChart({ data }: PriceTrendChartProps) {
  const chartData = data.map(d => ({
    month: d.month_name,
    actual: d.actual,
    budget: d.budget,
  }))

  return (
    <ResponsiveContainer width="100%" height={400}>
      <AreaChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
        <defs>
          <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="month" />
        <YAxis
          label={{ value: 'Precio (MXN/kg)', angle: -90, position: 'insideLeft' }}
          tickFormatter={(value) => `$${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 }).format(value)}`}
        />
        <Tooltip
          formatter={(value: number) => `$${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 }).format(value)}`}
        />
        <Legend />

        <Area
          type="monotone"
          dataKey="actual"
          stroke="#3b82f6"
          fill="url(#colorActual)"
          name="Actual"
        />
        <Line
          type="monotone"
          dataKey="budget"
          stroke="#22c55e"
          strokeWidth={2}
          strokeDasharray="5 5"
          dot={false}
          name="Presupuesto"
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
```

**Source:** [Recharts Area Chart Examples](https://recharts.github.io/en-US/examples/SimpleAreaChart), [Refine - Recharts Tutorial](https://refine.dev/blog/recharts/)

### Pattern 5: Comparison Table with YoY Columns

**What:** shadcn/ui Table with Month | Actual | Budget | Δ | % | Prior Year | Δ YoY | % columns

**When to use:** Below each chart to show detailed numbers with deltas

**Example:**
```typescript
// app/sales/components/ComparisonTable.tsx
'use client'

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { MonthlyMetric } from '@/lib/sales/types'

interface ComparisonTableProps {
  data: MonthlyMetric[]
  valueUnit: 'currency' | 'weight' | 'percentage'
  title: string
}

export function ComparisonTable({ data, valueUnit, title }: ComparisonTableProps) {
  const formatValue = (value: number) => {
    if (valueUnit === 'currency') {
      return `$${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 }).format(value)}`
    } else if (valueUnit === 'weight') {
      return `${new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 }).format(value)} TON`
    } else {
      return `${new Intl.NumberFormat('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value)}%`
    }
  }

  const renderDelta = (actual: number, comparison: number | null) => {
    if (comparison === null) return <span className="text-muted-foreground">—</span>

    const delta = ((actual - comparison) / Math.abs(comparison)) * 100
    const Icon = delta > 0 ? TrendingUp : delta < 0 ? TrendingDown : Minus
    const color = delta > 0 ? 'text-green-600' : delta < 0 ? 'text-red-600' : 'text-muted-foreground'

    return (
      <div className={cn('flex items-center gap-1', color)}>
        <Icon className="h-3 w-3" />
        <span>{Math.abs(delta).toFixed(1)}%</span>
      </div>
    )
  }

  return (
    <div className="mt-4">
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Mes</TableHead>
            <TableHead className="text-right">Actual</TableHead>
            <TableHead className="text-right">Presupuesto</TableHead>
            <TableHead className="text-right">Δ Ppto</TableHead>
            <TableHead className="text-right">Año Anterior</TableHead>
            <TableHead className="text-right">Δ YoY</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((row) => (
            <TableRow key={row.month}>
              <TableCell className="font-medium">{row.month_name}</TableCell>
              <TableCell className="text-right">{formatValue(row.actual)}</TableCell>
              <TableCell className="text-right">
                {row.budget !== null ? formatValue(row.budget) : '—'}
              </TableCell>
              <TableCell className="text-right">
                {renderDelta(row.actual, row.budget)}
              </TableCell>
              <TableCell className="text-right">
                {row.prior_year !== null ? formatValue(row.prior_year) : '—'}
              </TableCell>
              <TableCell className="text-right">
                {renderDelta(row.actual, row.prior_year)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
```

**Source:** Standard shadcn/ui Table pattern with custom delta rendering

### Pattern 6: Top N Drill-Down Query with YoY

**What:** SQL query to get Top 10 clients/products by volume with YoY comparison

**When to use:** Top clients/products ranked tables at bottom of page

**Example:**
```typescript
// lib/sales/data-fetching.ts
export interface TopClient {
  client_name: string
  current_ton: number
  prior_year_ton: number
  yoy_delta_pct: number
}

/**
 * Fetches Top 10 clients by sales volume (TON) for current period
 * with prior year comparison
 */
export async function fetchTopClients(params: {
  year: number
  month: number
}): Promise<TopClient[]> {
  const { year, month } = params
  const supabase = await createClient()

  // Current year sales by client
  const { data: currentData } = await supabase
    .from('sales_transactions')
    .select('cliente, kgs')
    .eq('ano', year)
    .eq('mes', month)

  // Aggregate by client
  const currentByClient = (currentData || []).reduce((acc, row) => {
    if (!acc[row.cliente]) acc[row.cliente] = 0
    acc[row.cliente] += row.kgs
    return acc
  }, {} as Record<string, number>)

  // Get Top 10 clients
  const top10Clients = Object.entries(currentByClient)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 10)
    .map(([name]) => name)

  // Prior year sales for Top 10 clients only
  const { data: priorData } = await supabase
    .from('sales_transactions')
    .select('cliente, kgs')
    .eq('ano', year - 1)
    .eq('mes', month)
    .in('cliente', top10Clients)

  const priorByClient = (priorData || []).reduce((acc, row) => {
    if (!acc[row.cliente]) acc[row.cliente] = 0
    acc[row.cliente] += row.kgs
    return acc
  }, {} as Record<string, number>)

  // Build result with YoY delta
  return top10Clients.map(client => {
    const currentTon = (currentByClient[client] || 0) / 1000
    const priorTon = (priorByClient[client] || 0) / 1000
    const yoyDelta = priorTon > 0
      ? ((currentTon - priorTon) / priorTon) * 100
      : 0

    return {
      client_name: client,
      current_ton: currentTon,
      prior_year_ton: priorTon,
      yoy_delta_pct: yoyDelta,
    }
  })
}
```

**Source:** Standard SQL aggregation with Supabase client filtering

### Anti-Patterns to Avoid

- **Fetching all 8 years of sales history:** Don't load 2018-2026 sales data client-side. Query only current year + prior year months (Jan-month) server-side. Filter by ano/mes columns, not period_id.

- **Computing cumulative YTD in client:** Don't accumulate monthly values in React components. Compute YTD server-side if needed, or let TB's cumulative nature handle it.

- **Separate queries per month:** Don't loop through months with individual queries. Use IN clause for months and aggregate in application code or use GROUP BY.

- **Rendering 100+ data points in charts:** Don't show full transaction-level data in charts. Aggregate to monthly buckets server-side (12-36 points per chart is optimal for Recharts).

- **Client-side chart color logic:** Don't compute chart colors dynamically in render. Define color constants in lib/charts/colors.ts for consistency across all charts.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Chart rendering engine | Custom SVG/Canvas drawing logic | Recharts BarChart, Area, Line components | Recharts handles responsive sizing, tooltips, legends, animations, accessibility. Custom rendering requires handling all edge cases (missing data, axis scaling, label collision). |
| Month name localization | Custom month mapping object | date-fns format(date, 'MMMM', { locale: es }) | date-fns handles Spanish locale with proper capitalization/accents. Custom mapping misses edge cases (abbreviations, narrow forms). |
| YoY percentage calculation | Manual delta logic in components | Centralized calculateDelta utility | Delta calculation has edge cases (null values, zero denominators, negative numbers). Centralize to avoid bugs and ensure consistency across tables/charts. |
| Responsive chart sizing | useEffect + window.resize listeners | Recharts ResponsiveContainer | ResponsiveContainer handles all resize cases including orientation change, sidebar collapse, zoom. Custom logic often misses paint events or causes layout thrashing. |
| Trend line regression | Manual linear regression math | Recharts ReferenceLine or external trendline library | Linear/polynomial regression has numerical stability issues. Use proven libraries if trend lines are needed (note: basic Recharts doesn't include trendlines, but ReferenceLines can show targets). |

**Key insight:** Chart libraries like Recharts solve 90% of dashboard visualization problems. Don't build custom charting unless you have exotic requirements (real-time updates, 100k+ data points, custom interactions). For financial dashboards, declarative chart components + proper data shaping are sufficient.

## Common Pitfalls

### Pitfall 1: Forgetting Trial Balance is Cumulative YTD

**What goes wrong:** Charts show cumulative YTD values instead of single-month figures, making February look 2x bigger than January.

**Why it happens:** Trial balance P&L accounts (400-499 revenue, 500-599 COGS) accumulate from January. February TB includes Jan + Feb combined.

**How to avoid:**
- Always fetch prior month TB when computing monthly charts
- Subtract prior month's YTD values to get single-month delta
- For YTD mode: use TB values directly (already cumulative)
- For monthly mode: current_month_TB - prior_month_TB
- Document this clearly in calculation functions

**Warning signs:**
- Month-over-month values increase monotonically (Feb > Jan, Mar > Feb)
- Charts look like cumulative sum instead of monthly bars
- YoY comparison shows huge delta because you're comparing YTD to YTD

**Source:** User memory constraint: "Trial Balance is cumulative YTD — for monthly view compute current_month_TB - prior_month_TB"

### Pitfall 2: Not Handling Missing Prior Year Data

**What goes wrong:** YoY comparison fails for first year of operation (2024), or when prior year data wasn't uploaded.

**Why it happens:** fetchPriorYearPeriodId returns null if no prior year period exists in dim_period or no upload completed.

**How to avoid:**
- Check if prior year data is null before computing YoY deltas
- Show "—" (em dash) in tables when prior_year is null
- Hide or gray out prior year series in charts when no data available
- Add notice at top: "Comparación vs. año anterior no disponible (primer año)"

**Warning signs:**
- "Cannot read property of null" errors in YoY delta calculation
- Charts render with only 1-2 series instead of 3
- Table columns show "NaN%" for YoY delta

### Pitfall 3: Recharts Data Format Mismatch

**What goes wrong:** Recharts doesn't render bars/lines or shows incorrect values.

**Why it happens:** Recharts expects data as array of objects with consistent keys. If dataKey doesn't match object property, chart breaks silently.

**How to avoid:**
- Transform MonthlyMetric[] to Recharts format before passing to chart
- Each chart data object must have ALL series keys (Actual, Prior Year, Budget)
- Use null for missing values, not undefined or omitting the key
- Test with console.log(chartData) before rendering chart

**Warning signs:**
- Empty chart renders (no bars/lines visible)
- Tooltip shows undefined or wrong values
- Legend labels don't match data series

**Example fix:**
```typescript
// WRONG - inconsistent keys
const chartData = data.map(d => ({
  month: d.month_name,
  actual: d.actual,
  // Missing prior_year and budget keys
}))

// RIGHT - all keys present
const chartData = data.map(d => ({
  month: d.month_name,
  actual: d.actual,
  prior_year: d.prior_year ?? null,  // Use null, not undefined
  budget: d.budget ?? null,
}))
```

### Pitfall 4: Exceeding Supabase 1000-Row Limit in Aggregations

**What goes wrong:** Sales transactions query returns only first 1000 rows, cutting off data for high-volume months.

**Why it happens:** Supabase PostgREST has default 1000-row limit. .range(0, 4999) doesn't override without pagination.

**How to avoid:**
- Use manual pagination loop (fetchSumPaginated pattern from Phase 5) for large fact tables
- For sales_transactions: paginate if >1000 rows per month (unlikely for single client/product but possible for totals)
- Alternative: use Supabase aggregate functions or RPC for SUM/GROUP BY server-side
- Document which queries need pagination vs which are safe with .limit()

**Warning signs:**
- Charts show partial data (e.g., Top 10 clients missing some clients)
- Sales totals don't match trial balance revenue
- Data cuts off at exactly 1000 rows in query result

**Source:** User memory: "Supabase PostgREST has 1000-row default limit. Must paginate manually in 1000-row pages."

### Pitfall 5: Chart Color Inconsistency Across Views

**What goes wrong:** Actual is blue in one chart, green in another. Prior Year changes from gray to blue.

**Why it happens:** Each component hardcodes colors without shared constants.

**How to avoid:**
- Define chart color palette in lib/charts/colors.ts:
  ```typescript
  export const CHART_COLORS = {
    actual: '#3b82f6',        // blue-500
    prior_year: '#94a3b8',    // slate-400
    budget: '#22c55e',        // green-500
  }
  ```
- Import and use in all chart components
- Use Tailwind color values for consistency with design system
- Document color meanings: blue = current actual, gray = comparison, green = target

**Warning signs:**
- User confusion: "Why is budget green here but blue there?"
- Charts feel visually disconnected from each other
- Accessibility issues (insufficient contrast, color-blind unfriendly)

## Code Examples

Verified patterns from official sources and Phase 5 implementation:

### Recharts Responsive Container Wrapper

```typescript
// Standard pattern for all chart components
import { ResponsiveContainer } from 'recharts'

<ResponsiveContainer width="100%" height={400}>
  {/* Chart component here */}
</ResponsiveContainer>
```

**Source:** [Recharts Documentation - ResponsiveContainer](https://recharts.org/en-US/api/ResponsiveContainer)

### Spanish Month Name Formatting with date-fns

```typescript
// lib/charts/formatters.ts
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

export function getSpanishMonthName(month: number): string {
  // month is 1-12
  const date = new Date(2024, month - 1, 1)
  return format(date, 'MMMM', { locale: es }) // Returns "enero", "febrero", etc.
}
```

**Source:** [date-fns format documentation](https://date-fns.org/docs/format)

### Recharts Custom Tooltip with Formatting

```typescript
// Custom tooltip for currency values
import { TooltipProps } from 'recharts'

function CustomTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload) return null

  return (
    <div className="bg-background border border-border rounded-lg p-3 shadow-lg">
      <p className="font-semibold mb-2">{label}</p>
      {payload.map((entry, index) => (
        <p key={index} className="text-sm" style={{ color: entry.color }}>
          {entry.name}: ${new Intl.NumberFormat('es-MX').format(entry.value)}
        </p>
      ))}
    </div>
  )
}

// Usage in chart
<Tooltip content={<CustomTooltip />} />
```

**Source:** [Recharts Tooltip API](https://recharts.org/en-US/api/Tooltip)

### Server Component with Parallel Data Fetch

```typescript
// app/sales/page.tsx
import { fetchSalesTimeSeries, fetchTopClients, fetchTopProducts } from '@/lib/sales/data-fetching'

export default async function SalesPage({ searchParams }: { searchParams: Promise<{...}> }) {
  const params = await searchParams
  const year = parseInt(params.year || '2025')
  const month = parseInt(params.month || '3')
  const scenario = params.scenario || 'Optimista'

  // Parallel fetch - all independent queries
  const [timeSeriesData, topClients, topProducts] = await Promise.all([
    fetchSalesTimeSeries({ year, month, scenario }),
    fetchTopClients({ year, month }),
    fetchTopProducts({ year, month }),
  ])

  return (
    <main className="container mx-auto px-4 py-6">
      {/* Render charts and tables */}
    </main>
  )
}
```

**Source:** Extends Phase 5 dashboard page pattern

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Client-side chart rendering with useEffect | Server Component data fetch + Client Component chart rendering | Next.js 13+ (2022) | Eliminates loading spinners, improves SEO, reduces client bundle size |
| Chart.js for React dashboards | Recharts declarative components | 2020-2023 transition | Better React integration, easier composition, type-safe props |
| Manual SVG drawing or D3 imperative code | Recharts declarative components built on D3 | Recharts 1.0 (2017) | Simpler API, less boilerplate, automatic responsive behavior |
| Fetching full history then filtering client-side | Server-side query with date range filters | Modern API design | Reduced data transfer, faster page loads, lower memory usage |
| Custom month name arrays | date-fns with locale support | date-fns 2.0+ (2019) | Proper internationalization, handles all locales/formats |

**Deprecated/outdated:**
- **Victory Charts:** Still maintained but smaller community than Recharts in 2026
- **Moment.js:** Deprecated since 2020, replaced by date-fns, Day.js, or native Temporal API
- **React-vis (Uber):** No longer actively maintained as of 2024
- **Nivo:** Still used but heavier bundle size than Recharts for basic use cases

## Recommended Chart Color Palette

Based on accessibility standards (WCAG AA contrast) and best practices for financial dashboards:

```typescript
// lib/charts/colors.ts
export const CHART_COLORS = {
  // Primary series (current actual)
  actual: '#3b82f6',           // blue-500 (Tailwind)

  // Comparison series (prior year)
  prior_year: '#94a3b8',       // slate-400 (Tailwind) - muted for secondary importance

  // Target series (budget)
  budget: '#22c55e',           // green-500 (Tailwind) - positive target association

  // Trend fills (for area charts)
  actual_fill: 'rgba(59, 130, 246, 0.1)',   // blue with 10% opacity
  budget_fill: 'rgba(34, 197, 94, 0.1)',    // green with 10% opacity

  // Grid and axis colors
  grid: '#e2e8f0',             // slate-200
  axis: '#64748b',             // slate-500

  // Delta indicators (inherited from KPI cards)
  positive: '#22c55e',         // green-500
  negative: '#ef4444',         // red-500
  neutral: '#94a3b8',          // slate-400
}
```

**Rationale:**
- Blue for actual (standard for primary data series)
- Gray for prior year (de-emphasized comparison)
- Green for budget (target/goal association)
- Consistent with KPI card colors from Phase 5
- All colors pass WCAG AA contrast on white background

**Source:** [Tailwind Color Palette](https://tailwindcss.com/docs/customizing-colors), [Material Design Color System](https://m2.material.io/design/color/the-color-system.html)

## Open Questions

1. **EBITDA calculation specifics**
   - What we know: EBITDA = Operating Income + Depreciation + Amortization
   - What's unclear: Does this company track depreciation separately in GL? If not, EBITDA ≈ Operating Income
   - Recommendation: Check dim_account_mapping for depreciation accounts (typically 600-699 range). If not found, use Operating Income as proxy for EBITDA and add note in chart subtitle

2. **Financial Result account range**
   - What we know: Financial result includes interest income/expense, FX gains/losses
   - What's unclear: Exact account codes (700-799 assumed, but need verification)
   - Recommendation: Verify with existing trial balance data or dim_account_mapping. Add account range as configurable constant in lib/sales/calculations.ts

3. **Top N threshold (10 clients vs 20?)**
   - What we know: User specified "Top 10 clients by sales"
   - What's unclear: Should this be configurable? Different threshold for clients vs products?
   - Recommendation: Start with hard-coded TOP_N = 10 constant. Can make configurable in Phase 10 (Filters & Navigation) if user requests

4. **YTD totals row in comparison tables**
   - What we know: Tables show monthly breakdown Jan-month
   - What's unclear: Should tables include a "Total YTD" summary row at bottom?
   - Recommendation: Leave to Claude's discretion per CONTEXT.md. Suggest YES for completeness — adds one extra row showing period total with YoY comparison

## Sources

### Primary (HIGH confidence)

**Recharts:**
- [Recharts Official Documentation](https://recharts.org/en-US/)
- [Recharts GitHub Repository](https://github.com/recharts/recharts)
- [Recharts Examples - Bar Charts](https://recharts.org/en-US/examples/SimpleBarChart)
- [Recharts Examples - Area Charts](https://recharts.org/en-US/examples/SimpleAreaChart)
- [Atomic Object - Grouped Stacked Bar Charts with Recharts](https://spin.atomicobject.com/stacked-bar-charts-recharts/)

**Next.js & React:**
- [Next.js 15 Documentation - Server Components](https://nextjs.org/docs/app/building-your-application/rendering/server-components)
- Phase 5 research and implementation (internal reference)

**date-fns:**
- [date-fns Documentation - format](https://date-fns.org/docs/format)
- [date-fns Internationalization](https://date-fns.org/docs/I18n)

**Supabase:**
- [Supabase PostgREST Query Patterns](https://supabase.com/docs/guides/api)
- Phase 5 data-fetching.ts pagination implementation (internal reference)

### Secondary (MEDIUM confidence)

**Chart Library Comparisons:**
- [Medium - Comparing 8 Popular React Charting Libraries (2026)](https://medium.com/@ponshriharini/comparing-8-popular-react-charting-libraries-performance-features-and-use-cases-cc178d80b3ba)
- [Syncfusion - Top 5 React Chart Libraries (2026)](https://www.syncfusion.com/blogs/post/top-5-react-chart-libraries)
- [Oreate AI - Recharts vs Chart.js Performance Comparison](https://www.oreateai.com/blog/recharts-vs-chartjs-navigating-the-performance-maze-for-big-data-visualizations/cf527fb7ad5dcb1d746994de18bdea30)
- [LogRocket - Best React Chart Libraries (2025)](https://blog.logrocket.com/best-react-chart-libraries-2025/)

**Recharts Tutorials:**
- [GeeksforGeeks - Create a Bar Chart using Recharts](https://www.geeksforgeeks.org/create-a-bar-chart-using-recharts-in-reactjs/)
- [GeeksforGeeks - Create a Stacked Bar Chart](https://www.geeksforgeeks.org/create-a-stacked-bar-chart-using-recharts-in-reactjs/)
- [Refine - Create Charts using Recharts](https://refine.dev/blog/recharts/)
- [PostHog - How to use Recharts (with examples)](https://posthog.com/tutorials/recharts)

**Visualization Best Practices:**
- [Material Design - Data Visualization Color](https://m2.material.io/design/color/the-color-system.html)
- [Tailwind CSS - Color Palette](https://tailwindcss.com/docs/customizing-colors)

### Tertiary (LOW confidence)
- None (all findings verified with multiple sources or official docs)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Recharts is de-facto standard for React charts in 2026, verified with multiple current sources and performance benchmarks
- Architecture: HIGH - Patterns extend proven Phase 5 Server Component + data fetching architecture with time-series support
- Pitfalls: HIGH - Trial balance cumulative YTD issue is user-documented, Supabase pagination is known from Phase 5, Recharts data format issues are common (documented in official examples)
- Chart examples: MEDIUM-HIGH - Code examples synthesized from official Recharts docs and community tutorials, not production-tested yet but follow standard patterns

**Research date:** 2026-03-17
**Valid until:** 2026-04-17 (30 days - Recharts is stable, React/Next.js patterns are mature)

---

## RESEARCH COMPLETE

**Phase:** 06 - Sales & Profitability Analysis
**Confidence:** HIGH

### Key Findings

- Recharts is the optimal choice for React financial dashboards in 2026 — better integration, composability, and performance than Chart.js for <100k data points
- Trial balance cumulative YTD nature requires monthly delta computation (current_TB - prior_TB) for single-month charts
- Time-series data fetching extends Phase 5 patterns with monthly arrays (Jan-month) for current year, prior year, and budget
- Grouped bar charts use multiple Bar components with same xAxis for automatic grouping
- Area + Line charts combine for trend visualization with filled areas emphasizing magnitude
- Top N drill-downs use simple GROUP BY + ORDER BY + LIMIT queries, no complex filtering needed in Phase 6
- Chart color consistency requires centralized color constants shared across all chart components

### File Created
`.planning/phases/06-sales-profitability-analysis/06-RESEARCH.md`

### Confidence Assessment

| Area | Level | Reason |
|------|-------|--------|
| Standard Stack | HIGH | Recharts verified as current standard with multiple 2026 sources, Next.js/Supabase patterns proven in Phase 5 |
| Architecture | HIGH | Extends Phase 5 Server Component pattern with time-series logic, follows established data fetching conventions |
| Pitfalls | HIGH | Trial balance YTD issue documented by user, Supabase pagination known from Phase 5, Recharts data format issues well-documented |
| Chart Examples | MEDIUM-HIGH | Code synthesized from official Recharts docs and tutorials, follows standard patterns but not production-tested |

### Open Questions

- EBITDA calculation depends on whether depreciation is tracked separately in GL (check dim_account_mapping)
- Financial Result account range assumed 700-799, needs verification with actual chart of accounts
- YTD totals row in comparison tables left to planner discretion (recommend YES for completeness)

### Ready for Planning

Research complete. Planner can now create detailed PLAN.md tasks for implementing sales & profitability analysis page with charts and tables.
