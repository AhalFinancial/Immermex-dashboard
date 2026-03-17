# Phase 5: Overview Dashboard - Research

**Researched:** 2026-03-16
**Domain:** React dashboard with KPI cards, financial metrics calculation, Next.js Server Components
**Confidence:** HIGH

## Summary

Phase 5 implements an executive KPI overview dashboard displaying 8 financial metrics with traffic light indicators, budget scenario comparisons, year-over-year deltas, and automated narrative insights. The implementation leverages Next.js 15 Server Components for data fetching from Supabase, shadcn/ui Card components for KPI presentation, and Lucide React icons for visual indicators. Financial metrics are calculated from trial balance, sales transactions, and inventory data stored in Supabase fact tables. Traffic light thresholds are hardcoded per KPI with manufacturing-sector benchmarks as defaults. The narrative insight generation follows an exception-based approach, displaying commentary only for yellow/red KPIs in professional Spanish.

**Primary recommendation:** Use Next.js Server Components for initial data fetch with async/await pattern, implement KPI calculation functions as server-side utilities, leverage existing shadcn/ui Card components extended with traffic light indicators using Lucide icons, and generate narrative insights server-side using rule-based logic comparing actual vs budget deltas against threshold ranges.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### KPI card layout & content
- 4-column grid layout: 8 KPIs in 2 rows of 4
- Each card shows: main value, traffic light indicator, budget delta (%), and YoY delta (%)
- Deltas shown as percentage only (no absolute values) — cleaner, less cluttered
- KPI set as defined in roadmap: Ventas TON, Ventas MXN, Utilidad Bruta, Margen Bruto %, Precio Promedio/kg, Liquidez, Razon de Endeudamiento, Inventario Total
- Mobile responsive: 2-column grid on small screens

#### Traffic light thresholds
- Hardcoded per KPI — each metric has its own green/yellow/red ranges
- Claude proposes reasonable manufacturing-sector defaults (user can adjust later)
- Config-only for now (defined in code/config file), UI editing deferred to a future phase
- Each KPI config specifies direction (higher-is-better or lower-is-better) for auto-inversion of traffic light logic (e.g., Endeudamiento: lower is better)

#### Budget & YoY comparison display
- Budget scenario selector placed at top of page, next to period selector — global, changes all KPIs at once
- Default scenario: Optimista (not Base)
- Positive deltas shown in green with up arrow, negative in red with down arrow (respecting KPI direction)

#### Narrative insights
- Dedicated section below the KPI grid with bullet points
- Professional/formal tone in Spanish — e.g., "Las ventas disminuyeron 37% respecto al presupuesto"
- Exception-based: only show insights when a KPI is yellow or red — silence means things are fine
- All text in Spanish only

### Claude's Discretion
- Exact threshold values per KPI (research manufacturing benchmarks)
- Card visual design (shadows, spacing, typography)
- Loading states and error handling
- Insight generation algorithm and ordering
- Period selector design and behavior

### Deferred Ideas (OUT OF SCOPE)
- UI-editable traffic light thresholds — future phase (settings page)

</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| OVER-01 | User sees KPI cards with traffic light indicators for: Ventas TON, Ventas MXN, Utilidad Bruta, Margen Bruto %, Precio Promedio/kg, Liquidez, Razón de Endeudamiento, Inventario Total | Standard Stack: shadcn/ui Card component, Lucide React icons (CircleCheck, CircleAlert, CircleX). Architecture Patterns: Server Component with data fetch, KPI calculation utility functions. |
| OVER-02 | Each KPI shows variation vs selected budget scenario and vs prior year (delta absoluto + porcentaje) | Code Examples: Budget data fetch from budget_metrics table with scenario filter, YoY calculation by comparing period_id values 12 months apart. Architecture Patterns: KPI calculation helpers compute percentage deltas. |
| OVER-03 | Dashboard generates automatic narrative insights (e.g., "volumen -37% vs presupuesto", "precio +13% vs presupuesto", "utilidad al 41% de la meta") | Architecture Patterns: Rule-based insight generator function evaluating each KPI's traffic light status and delta magnitude, outputting Spanish text strings. Don't Hand-Roll: No LLM/AI needed for rule-based commentary. |
| OVER-04 | User can select budget scenario (Base/Optimista/Pesimista) via global filter that updates all comparisons | Standard Stack: shadcn/ui Select component with @base-ui/react. Architecture Patterns: Client Component for scenario selector, pass scenario as URL search param or state, trigger Server Component re-fetch. |

</phase_requirements>

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | 15.1.6+ | Full-stack React framework with Server Components | Already in use, recommended for Supabase SSR, Server Components eliminate client-side data fetching waterfalls |
| Supabase JS | 2.99.1+ | Database client and auth | Already in use, provides type-safe database queries with RPC support |
| shadcn/ui | 4.0.8 | Component library built on Radix UI | Already in use for Card, Select, Button components; copy-paste architecture allows full customization |
| Lucide React | 0.577.0+ | Icon library | Already in use in layout; provides CircleCheck, CircleAlert, CircleX, ArrowUp, ArrowDown for traffic lights and delta indicators |
| Tailwind CSS | 3.4.17+ | Utility-first CSS framework | Already in use, pairs perfectly with shadcn/ui for responsive grid layouts |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| date-fns | Latest | Date manipulation and formatting | For period navigation, YoY date calculations, Spanish month name formatting |
| Recharts | 2.x | React chart library (Phase 6+) | NOT needed for Phase 5 (no charts in overview KPIs), but install now for future phases |
| clsx / tailwind-merge | Already installed | Conditional class name merging | For dynamic traffic light styling and responsive grid classes |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| shadcn/ui Cards | Material UI or Ant Design | shadcn/ui already integrated, copy-paste model avoids bundle bloat, Radix UI primitives are accessible by default |
| Lucide icons | Heroicons or React Icons | Lucide already in project, has excellent coverage for financial UI (circles, arrows, alerts) |
| Server Components | Client-side fetching with SWR/React Query | Server Components recommended by Supabase for initial page loads, reduce client bundle, improve SEO, avoid waterfalls |
| date-fns | Moment.js or Day.js | date-fns is tree-shakeable and functional, Moment.js is deprecated, Day.js is smaller but date-fns has better i18n |

**Installation:**
```bash
# Already installed: Next.js, Supabase, shadcn/ui, Lucide, Tailwind
# Add for Phase 5:
npm install date-fns
npm install recharts  # Install now for Phase 6-10 chart work
```

## Architecture Patterns

### Recommended Project Structure

```
src/
├── app/
│   ├── dashboard/              # Dashboard route (Phase 5+)
│   │   ├── page.tsx           # Main dashboard Server Component
│   │   ├── components/
│   │   │   ├── KPICard.tsx          # Reusable KPI card Client Component
│   │   │   ├── KPIGrid.tsx          # KPI grid layout Server Component
│   │   │   ├── PeriodSelector.tsx   # Period picker Client Component
│   │   │   ├── ScenarioSelector.tsx # Budget scenario dropdown Client Component
│   │   │   └── NarrativeInsights.tsx # Insights section Server Component
│   │   └── actions.ts         # Server Actions for data mutations (if needed)
├── lib/
│   ├── kpi/
│   │   ├── calculations.ts    # KPI calculation functions
│   │   ├── thresholds.ts      # Traffic light threshold config
│   │   └── insights.ts        # Narrative insight generator
│   ├── supabase/
│   │   ├── server.ts          # Already exists - Server Component client
│   │   └── client.ts          # Already exists - Client Component client
│   └── utils.ts               # Already exists - shared utilities
```

### Pattern 1: Server Component Data Fetching with Supabase

**What:** Fetch KPI data in Server Component using Supabase client, calculate metrics server-side, pass to Client Components as props

**When to use:** Initial page load, SEO-critical content, data that doesn't need real-time updates

**Example:**
```typescript
// app/dashboard/page.tsx
import { createServerComponentClient } from '@/lib/supabase/server'
import { calculateKPIs } from '@/lib/kpi/calculations'
import { KPIGrid } from './components/KPIGrid'

export default async function DashboardPage({
  searchParams
}: {
  searchParams: { period?: string; scenario?: string }
}) {
  const supabase = createServerComponentClient()

  // Default to current period and Optimista scenario
  const period = searchParams.period || await getCurrentPeriod(supabase)
  const scenario = searchParams.scenario || 'Optimista'

  // Fetch all data in parallel - no waterfalls
  const [trialBalance, sales, inventory, budgets] = await Promise.all([
    fetchTrialBalance(supabase, period),
    fetchSales(supabase, period),
    fetchInventory(supabase, period),
    fetchBudgets(supabase, period, scenario)
  ])

  // Calculate KPIs server-side
  const kpis = calculateKPIs({
    trialBalance,
    sales,
    inventory,
    budgets,
    period,
    scenario
  })

  return (
    <main className="container mx-auto px-4 py-6">
      <KPIGrid kpis={kpis} period={period} scenario={scenario} />
    </main>
  )
}
```

**Source:** [Supabase - Fetching and caching data in Next.js Server Components](https://supabase.com/blog/fetching-and-caching-supabase-data-in-next-js-server-components)

### Pattern 2: Traffic Light Threshold Configuration

**What:** Define traffic light thresholds as typed configuration object with ranges and direction per KPI

**When to use:** KPI evaluation, traffic light rendering, insight generation

**Example:**
```typescript
// lib/kpi/thresholds.ts
export type ThresholdDirection = 'higher-is-better' | 'lower-is-better'

export interface KPIThreshold {
  green: { min?: number; max?: number }
  yellow: { min?: number; max?: number }
  red: { min?: number; max?: number }
  direction: ThresholdDirection
  unit?: 'percentage' | 'currency' | 'weight' | 'ratio'
}

export const KPI_THRESHOLDS: Record<string, KPIThreshold> = {
  ventas_ton: {
    // Green: within 5% of budget, Yellow: 5-15% below, Red: >15% below
    green: { min: 95 },
    yellow: { min: 85, max: 95 },
    red: { max: 85 },
    direction: 'higher-is-better',
    unit: 'weight'
  },
  margen_bruto_pct: {
    // Manufacturing benchmark: 25-35% is healthy
    green: { min: 25 },
    yellow: { min: 20, max: 25 },
    red: { max: 20 },
    direction: 'higher-is-better',
    unit: 'percentage'
  },
  razon_endeudamiento: {
    // Debt ratio: <0.5 is good, 0.5-0.8 caution, >0.8 high risk
    green: { max: 0.5 },
    yellow: { min: 0.5, max: 0.8 },
    red: { min: 0.8 },
    direction: 'lower-is-better',
    unit: 'ratio'
  }
  // ... other KPIs
}

export function getTrafficLight(
  actualValue: number,
  budgetValue: number,
  kpiKey: string
): 'green' | 'yellow' | 'red' {
  const config = KPI_THRESHOLDS[kpiKey]
  if (!config) return 'yellow' // Default for unknown KPI

  // Calculate percentage of budget achieved
  const achievement = (actualValue / budgetValue) * 100

  // For lower-is-better metrics, invert the logic
  const value = config.direction === 'lower-is-better'
    ? 100 - (achievement - 100)  // Convert so lower actual = higher achievement
    : achievement

  // Check thresholds
  if (config.green.min !== undefined && value >= config.green.min) return 'green'
  if (config.green.max !== undefined && value <= config.green.max) return 'green'
  if (config.red.min !== undefined && value >= config.red.min) return 'red'
  if (config.red.max !== undefined && value <= config.red.max) return 'red'
  return 'yellow'
}
```

**Source:** Research synthesis from [Bernard Marr - Traffic Light Colours and RAG Ratings](https://bernardmarr.com/performance-reporting-how-to-use-traffic-light-colours-and-rag-ratings-in-dashboards/) and [ClearPoint Strategy - RAG Status Guide](https://www.clearpointstrategy.com/blog/establish-rag-statuses-for-kpis)

### Pattern 3: KPI Calculation Functions

**What:** Pure functions that calculate each KPI from raw database data

**When to use:** Server-side in page component, reusable across dashboard views

**Example:**
```typescript
// lib/kpi/calculations.ts
interface TrialBalanceData {
  cuenta_codigo: string
  saldo_final: number
}

interface SalesData {
  total_kgs: number
  total_mxn: number
}

interface BudgetData {
  metric_name: string
  metric_value: number
}

export function calculateGrossProfit(
  trialBalance: TrialBalanceData[]
): number {
  // Revenue from accounts 401-xxx (Ventas)
  const revenue = sumAccountRange(trialBalance, '401', '402')

  // COGS from accounts 501-xxx (Costo de Ventas)
  const cogs = sumAccountRange(trialBalance, '501', '502')

  return revenue - cogs
}

export function calculateGrossMargin(
  trialBalance: TrialBalanceData[]
): number {
  const revenue = sumAccountRange(trialBalance, '401', '402')
  const grossProfit = calculateGrossProfit(trialBalance)

  return revenue > 0 ? (grossProfit / revenue) * 100 : 0
}

export function calculateCurrentRatio(
  trialBalance: TrialBalanceData[]
): number {
  // Current assets: accounts 102-119
  const currentAssets = sumAccountRange(trialBalance, '102', '119')

  // Current liabilities: accounts with pasivo_circulante flag
  const currentLiabilities = sumAccountRange(trialBalance, '201', '210')

  return currentLiabilities > 0 ? currentAssets / currentLiabilities : 0
}

export function calculateDebtRatio(
  trialBalance: TrialBalanceData[]
): number {
  // Total liabilities: all 2xx accounts
  const totalLiabilities = sumAccountRange(trialBalance, '200', '299')

  // Total assets: all 1xx accounts
  const totalAssets = sumAccountRange(trialBalance, '100', '199')

  return totalAssets > 0 ? totalLiabilities / totalAssets : 0
}

function sumAccountRange(
  data: TrialBalanceData[],
  start: string,
  end: string
): number {
  return data
    .filter(row => {
      const code = row.cuenta_codigo.split('-')[0]
      return code >= start && code <= end
    })
    .reduce((sum, row) => sum + row.saldo_final, 0)
}

export function calculateYoYDelta(
  current: number,
  priorYear: number
): { absolute: number; percentage: number } {
  const absolute = current - priorYear
  const percentage = priorYear !== 0
    ? ((current - priorYear) / Math.abs(priorYear)) * 100
    : 0

  return { absolute, percentage }
}

export function calculateBudgetDelta(
  actual: number,
  budget: number
): { absolute: number; percentage: number } {
  const absolute = actual - budget
  const percentage = budget !== 0
    ? ((actual - budget) / Math.abs(budget)) * 100
    : 0

  return { absolute, percentage }
}
```

**Source:** Formula research from [Corporate Finance Institute - Financial Ratios](https://corporatefinanceinstitute.com/resources/accounting/financial-ratios/) and [Salesforce - Gross Profit Margin Formula](https://www.salesforce.com/sales/revenue-lifecycle-management/gross-profit-margin/)

### Pattern 4: Narrative Insight Generation

**What:** Rule-based function that generates Spanish commentary for yellow/red KPIs

**When to use:** Server-side after KPI calculation, before rendering insights section

**Example:**
```typescript
// lib/kpi/insights.ts
interface KPIResult {
  key: string
  name: string
  actual: number
  budget: number
  trafficLight: 'green' | 'yellow' | 'red'
  budgetDelta: number
  yoyDelta: number
}

export function generateInsights(kpis: KPIResult[]): string[] {
  const insights: string[] = []

  // Only generate insights for non-green KPIs (exception-based reporting)
  const problematicKPIs = kpis.filter(kpi => kpi.trafficLight !== 'green')

  for (const kpi of problematicKPIs) {
    // Budget variance insight
    if (Math.abs(kpi.budgetDelta) >= 5) {
      const direction = kpi.budgetDelta > 0 ? 'aumentaron' : 'disminuyeron'
      const metric = translateKPIName(kpi.key)
      const percentage = Math.abs(kpi.budgetDelta).toFixed(0)

      insights.push(
        `${metric} ${direction} ${percentage}% respecto al presupuesto.`
      )
    }

    // Achievement insight for key metrics
    if (kpi.key === 'utilidad_bruta' && kpi.budget > 0) {
      const achievement = (kpi.actual / kpi.budget) * 100
      insights.push(
        `La utilidad bruta alcanzó el ${achievement.toFixed(0)}% de la meta.`
      )
    }

    // Year-over-year trend
    if (Math.abs(kpi.yoyDelta) >= 10) {
      const direction = kpi.yoyDelta > 0 ? 'crecieron' : 'cayeron'
      const metric = translateKPIName(kpi.key)
      const percentage = Math.abs(kpi.yoyDelta).toFixed(0)

      insights.push(
        `${metric} ${direction} ${percentage}% vs. año anterior.`
      )
    }
  }

  // If no insights generated, return empty (silence = good news)
  return insights
}

function translateKPIName(key: string): string {
  const translations: Record<string, string> = {
    ventas_ton: 'Las ventas en toneladas',
    ventas_mxn: 'Las ventas en pesos',
    utilidad_bruta: 'La utilidad bruta',
    margen_bruto_pct: 'El margen bruto',
    precio_promedio: 'El precio promedio por kilogramo',
    liquidez: 'La razón de liquidez',
    razon_endeudamiento: 'La razón de endeudamiento',
    inventario_total: 'El inventario total'
  }
  return translations[key] || key
}
```

**Source:** Research synthesis from [Hicron Software - Automated Variance Notes](https://hicronsoftware.com/blog/automated-variance-notes/) and [Tellius - AI-Powered CFO Narratives](https://www.tellius.com/resources/blog/how-agentic-analytics-automates-executive)

### Pattern 5: Responsive KPI Grid Layout

**What:** Tailwind grid that adapts from 4 columns to 2 columns on mobile

**When to use:** KPI card container layout

**Example:**
```typescript
// app/dashboard/components/KPIGrid.tsx
import { KPICard } from './KPICard'

interface KPIGridProps {
  kpis: KPIResult[]
  period: string
  scenario: string
}

export function KPIGrid({ kpis, period, scenario }: KPIGridProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {kpis.map(kpi => (
        <KPICard key={kpi.key} kpi={kpi} />
      ))}
    </div>
  )
}
```

**Source:** Standard Tailwind responsive grid pattern

### Anti-Patterns to Avoid

- **Client-side KPI calculation:** Don't calculate KPIs in Client Components using useEffect - this creates waterfalls, delays rendering, and increases bundle size. Calculate server-side and pass as props.

- **Fetching KPIs individually:** Don't make separate fetch calls for each KPI - use Promise.all to fetch all data sources in parallel, then calculate all KPIs from the complete dataset.

- **Using raw traffic light logic in components:** Don't hardcode if/else traffic light logic in React components - centralize in threshold config with getTrafficLight() utility for consistency.

- **Over-engineering insights:** Don't use LLMs or complex NLP for narrative generation - rule-based Spanish templates with variable substitution are sufficient, faster, and deterministic.

- **Mixing Server and Client Component concerns:** Don't use 'use client' on pages that fetch data - keep page as Server Component, extract interactive parts (selectors, filters) to separate Client Components.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Date period navigation | Custom date picker with month/year dropdowns | shadcn/ui Select + date-fns for month name formatting | Period selector is just year + month dropdowns, no need for calendar widget complexity |
| Traffic light icons | Custom SVG circles with color logic | Lucide React CircleCheck/CircleAlert/CircleX with dynamic Tailwind classes | Lucide icons are accessible, consistent, tree-shakeable; styling via Tailwind is declarative |
| Number formatting | Manual decimal/thousands separator logic | Intl.NumberFormat with 'es-MX' locale | Handles locale-specific formatting (Mexican peso, thousands separators) automatically |
| Percentage delta calculation | Manual percentage math with edge case handling | Centralized calculateBudgetDelta() / calculateYoYDelta() utilities | Handles division by zero, negative numbers, and consistent rounding in one place |
| Responsive grid | Custom CSS media queries | Tailwind responsive modifiers (grid-cols-2 lg:grid-cols-4) | Tailwind breakpoints are mobile-first, consistent, and less CSS to maintain |

**Key insight:** Most "dashboard complexity" is solved patterns - traffic lights are styled icons, KPI cards are enhanced Card components, and narrative insights are template strings. Don't reinvent these wheels.

## Common Pitfalls

### Pitfall 1: Client-Side Fetching in Server Component Architecture

**What goes wrong:** Using useEffect + fetch in Client Components instead of Server Components for initial page load data.

**Why it happens:** Developers default to familiar client-side patterns, not realizing Server Components eliminate the need for useEffect waterfalls.

**How to avoid:**
- Make dashboard page.tsx an async Server Component
- Fetch all data with await and Promise.all at the top of the component
- Pass calculated KPIs as props to Client Components
- Only use Client Components for interactive elements (selectors, filters)

**Warning signs:**
- Seeing "Loading..." flashes on page load
- Network tab shows sequential fetch requests (waterfall pattern)
- Bundle size includes Supabase client code

**Source:** [Supabase - Managing Auth State Across Server & Client](https://dev.to/jais_mukesh/managing-supabase-auth-state-across-server-client-components-in-nextjs-2h2b)

### Pitfall 2: Hardcoded Account Codes in KPI Calculations

**What goes wrong:** KPI calculation functions use hardcoded account code ranges that break when the chart of accounts changes.

**Why it happens:** Initial implementation uses known account structure without abstraction layer.

**How to avoid:**
- Create account mapping config that documents which account ranges map to which financial concepts (e.g., "Current Assets = 102-119")
- Add comments explaining the account structure in calculation functions
- Consider fetching account mappings from dim_account_mapping table with metadata flags (is_current_asset, is_revenue, etc.)

**Warning signs:**
- KPI calculations return zero or unexpected values after account structure changes
- Need to update code to add new accounts to KPI calculations

### Pitfall 3: Not Handling Missing Budget Data

**What goes wrong:** Budget scenario selector breaks or shows incorrect deltas when budget data is missing for selected period/scenario.

**Why it happens:** Assuming budget data exists for all periods and scenarios.

**How to avoid:**
- Check if budget query returns null/empty and handle gracefully
- Display "Sin presupuesto" or hide budget delta when unavailable
- Don't divide by zero - return null delta when budget is 0 or missing
- Add fallback scenario (e.g., try Optimista, then Base, then show actual only)

**Warning signs:**
- Division by zero errors in console
- Budget delta shows "NaN%" or "Infinity%"
- Page crashes when selecting certain periods

### Pitfall 4: Incorrect YoY Period Lookup

**What goes wrong:** Year-over-year comparison fetches wrong period or returns no data.

**Why it happens:** Naive "subtract 1 year" logic doesn't account for period_id mapping, fiscal year boundaries, or missing historical data.

**How to avoid:**
- Use dim_period table to look up prior year period: `SELECT period_id FROM dim_period WHERE year = ? - 1 AND month = ?`
- Handle case where prior year data doesn't exist (first year of operation)
- Show "N/A" or hide YoY delta when comparison period is unavailable

**Warning signs:**
- YoY delta always shows 0% or null
- Console errors about missing period_id
- YoY comparison uses wrong month (e.g., comparing January to February)

### Pitfall 5: Spanish Text Hardcoded in Components

**What goes wrong:** Spanish text scattered across many component files makes it hard to maintain consistency and future internationalization.

**Why it happens:** Developer writes text inline as they build each component.

**How to avoid:**
- Centralize Spanish labels in lib/kpi/labels.ts constants object
- Use typed constants for KPI names, units, and insight templates
- Keep all Spanish text in one place for easier review and potential i18n migration

**Warning signs:**
- Same KPI name spelled differently across components
- Inconsistent capitalization or punctuation
- Need to search entire codebase to change wording

**Source:** General React best practices and Next.js documentation

## Code Examples

Verified patterns from official sources:

### Supabase Server Component Client

```typescript
// lib/supabase/server.ts (already exists)
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export function createServerComponentClient() {
  const cookieStore = cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value
        },
      },
    }
  )
}
```

**Source:** [Supabase - Use Supabase with Next.js](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs)

### Fetching Budget Data with Scenario Filter

```typescript
// lib/kpi/data-fetching.ts
export async function fetchBudgetMetrics(
  supabase: SupabaseClient,
  periodId: number,
  scenario: 'Base' | 'Optimista' | 'Pesimista'
) {
  const { data, error } = await supabase
    .from('budget_metrics')
    .select('metric_name, metric_value')
    .eq('period_id', periodId)
    .eq('scenario', scenario)

  if (error) throw error

  // Convert to key-value map for easy lookup
  const budgetMap: Record<string, number> = {}
  data?.forEach(row => {
    budgetMap[row.metric_name] = row.metric_value
  })

  return budgetMap
}
```

### KPI Card Component with Traffic Light

```typescript
// app/dashboard/components/KPICard.tsx
'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CircleCheck, CircleAlert, CircleX, ArrowUp, ArrowDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface KPICardProps {
  kpi: {
    name: string
    value: number
    unit: string
    trafficLight: 'green' | 'yellow' | 'red'
    budgetDelta: number
    yoyDelta: number
    direction: 'higher-is-better' | 'lower-is-better'
  }
}

export function KPICard({ kpi }: KPICardProps) {
  const TrafficLightIcon =
    kpi.trafficLight === 'green' ? CircleCheck :
    kpi.trafficLight === 'yellow' ? CircleAlert : CircleX

  const iconColor =
    kpi.trafficLight === 'green' ? 'text-green-600' :
    kpi.trafficLight === 'yellow' ? 'text-yellow-600' : 'text-red-600'

  // Delta color depends on direction and value
  const budgetDeltaColor = isDeltaPositive(kpi.budgetDelta, kpi.direction)
    ? 'text-green-600'
    : 'text-red-600'

  const yoyDeltaColor = isDeltaPositive(kpi.yoyDelta, kpi.direction)
    ? 'text-green-600'
    : 'text-red-600'

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {kpi.name}
          </CardTitle>
          <TrafficLightIcon className={cn('h-5 w-5', iconColor)} />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">
          {formatValue(kpi.value, kpi.unit)}
        </div>
        <div className="mt-2 space-y-1 text-xs">
          <div className={cn('flex items-center gap-1', budgetDeltaColor)}>
            {kpi.budgetDelta > 0 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
            <span>{Math.abs(kpi.budgetDelta).toFixed(1)}% vs presupuesto</span>
          </div>
          <div className={cn('flex items-center gap-1', yoyDeltaColor)}>
            {kpi.yoyDelta > 0 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
            <span>{Math.abs(kpi.yoyDelta).toFixed(1)}% vs año anterior</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function isDeltaPositive(delta: number, direction: string): boolean {
  if (direction === 'higher-is-better') return delta > 0
  return delta < 0  // For lower-is-better, negative delta is good
}

function formatValue(value: number, unit: string): string {
  const formatter = new Intl.NumberFormat('es-MX', {
    minimumFractionDigits: unit === 'percentage' ? 1 : 0,
    maximumFractionDigits: unit === 'percentage' ? 1 : 0
  })

  if (unit === 'percentage') return `${formatter.format(value)}%`
  if (unit === 'currency') return `$${formatter.format(value)}`
  if (unit === 'weight') return `${formatter.format(value)} TON`
  if (unit === 'ratio') return formatter.format(value)
  return formatter.format(value)
}
```

**Source:** Synthesized from [Material Tailwind - KPI Cards](https://www.material-tailwind.com/blocks/kpi-cards) and [Lucide Icons](https://lucide.dev/icons/)

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Client-side rendering with useEffect fetch | Next.js 15 Server Components with async/await | Next.js 13+ (2022) | Eliminates client-side waterfalls, reduces bundle size, improves SEO, faster first paint |
| Redux/Context for global state | URL search params + Server Component re-fetch | Next.js 13+ App Router | Simpler mental model, URL is source of truth, deep linking works automatically |
| Custom dashboard component libraries | shadcn/ui copy-paste components | 2023-2024 | Full control over code, no version lock-in, smaller bundle (only what you use) |
| Material UI / Ant Design | Radix UI primitives + Tailwind | 2023+ | Better accessibility, smaller bundle, modern styling approach |
| Moment.js for dates | date-fns or native Intl API | 2018+ (Moment deprecated) | Tree-shakeable, functional, better performance |

**Deprecated/outdated:**
- **getServerSideProps:** Replaced by async Server Components in App Router
- **Next.js API routes for data fetching:** Prefer Server Components with direct database queries (no unnecessary HTTP layer)
- **Separate data fetching libraries (SWR, React Query) for initial page load:** Still useful for client-side mutations/optimistic updates, but Server Components handle initial fetch better

## Recommended Manufacturing KPI Thresholds

Based on research from [Pryse - Profit Margins by Industry](https://pryse.ai/guides/profit-margins-by-industry), [Eagle Rock CFO - Gross Margin Benchmarks](https://www.eaglerockcfo.com/blog/profitability-guide/gross-margin-benchmarks), and [Corporate Finance Institute - Liquidity Ratios](https://corporatefinanceinstitute.com/resources/accounting/liquidity-ratio/):

### Ventas TON (Volume Sales)
- **Green:** ≥95% of budget (within 5% of target)
- **Yellow:** 85-95% of budget (5-15% below target)
- **Red:** <85% of budget (more than 15% below target)
- **Direction:** Higher-is-better
- **Rationale:** Volume is a leading indicator; 5% variance is normal seasonality, >15% signals demand issues

### Ventas MXN (Revenue)
- **Green:** ≥95% of budget
- **Yellow:** 85-95% of budget
- **Red:** <85% of budget
- **Direction:** Higher-is-better
- **Rationale:** Similar to volume; revenue combines volume + price effects

### Utilidad Bruta (Gross Profit)
- **Green:** ≥90% of budget
- **Yellow:** 75-90% of budget
- **Red:** <75% of budget
- **Direction:** Higher-is-better
- **Rationale:** Gross profit more sensitive to mix and pricing; tighter threshold than volume

### Margen Bruto % (Gross Margin %)
- **Green:** ≥25% (manufacturing benchmark)
- **Yellow:** 20-25%
- **Red:** <20%
- **Direction:** Higher-is-better
- **Rationale:** Manufacturing average is 25-35%; below 20% indicates unsustainable pricing or cost issues

### Precio Promedio/kg (Average Price per kg)
- **Green:** ≥98% of budget price
- **Yellow:** 95-98% of budget price
- **Red:** <95% of budget price
- **Direction:** Higher-is-better
- **Rationale:** Pricing power is strategic; <2% variance acceptable, >5% signals competitive pressure

### Liquidez (Current Ratio)
- **Green:** ≥1.5 (comfortable liquidity cushion)
- **Yellow:** 1.0-1.5 (adequate but tight)
- **Red:** <1.0 (insufficient current assets to cover liabilities)
- **Direction:** Higher-is-better
- **Rationale:** Current ratio of 2.0 is ideal; 1.5 acceptable for manufacturing; <1.0 indicates liquidity crisis

### Razón de Endeudamiento (Debt-to-Assets Ratio)
- **Green:** ≤0.5 (low leverage, conservative)
- **Yellow:** 0.5-0.8 (moderate leverage)
- **Red:** >0.8 (high leverage, risky)
- **Direction:** Lower-is-better
- **Rationale:** Manufacturing capital-intensive; 0.5 is healthy, >0.8 limits financial flexibility

### Inventario Total (Total Inventory)
- **Green:** 90-110% of budget inventory level
- **Yellow:** 75-90% or 110-130% of budget
- **Red:** <75% or >130% of budget
- **Direction:** Target-based (both over and under are bad)
- **Rationale:** Too low = stockouts/lost sales, too high = working capital tied up + obsolescence risk

**Note:** These are starting defaults. User can adjust via config file based on their specific industry segment, customer base, and business model.

## Open Questions

1. **Period selector behavior**
   - What we know: User needs to select year + month to view dashboard for that period
   - What's unclear: Should we support "YTD" (year-to-date) aggregation in Phase 5, or defer to Phase 10? Should period selector default to current period or most recent upload?
   - Recommendation: Default to most recent period with completed upload (query upload_batches for latest batch_key). Defer YTD aggregation to Phase 10 (Filters & Navigation). Keep Phase 5 simple with single-period view.

2. **Handling multiple uploads for same period**
   - What we know: upload_batches supports versioning with version column and active_version flag
   - What's unclear: Should dashboard always show latest version, or allow user to view historical versions?
   - Recommendation: Always show latest version (highest version number) for Phase 5. Version history viewer can be added later if needed. Don't complicate Phase 5 with version selection.

3. **Missing account classifications**
   - What we know: dim_account_mapping has classification metadata, but not all accounts may be classified
   - What's unclear: What happens when KPI calculation encounters unclassified account? Should it error, skip, or use heuristics?
   - Recommendation: Use account code heuristics (first 3 digits) as fallback if account_type/classification is null. Log warning to console but don't break dashboard. Phase 3 should ensure critical accounts are classified during catalog setup.

4. **External data integration**
   - What we know: get_latest_external_data RPC exists for FIX/Brent/Gas, already displayed in header
   - What's unclear: Do any Phase 5 KPIs need external data, or is it just for Phase 6+ analysis?
   - Recommendation: No external data needed for Phase 5 KPIs (all calculated from internal data). FIX rate may be used in Phase 6 for USD-denominated cost analysis. Keep Phase 5 focused on core financial KPIs.

## Sources

### Primary (HIGH confidence)

**Next.js & Supabase:**
- [Supabase - Fetching and caching Supabase data in Next.js Server Components](https://supabase.com/blog/fetching-and-caching-supabase-data-in-next-js-server-components)
- [Supabase - Use Supabase with Next.js Quickstart](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs)
- [MakerKit - Data Fetching with Server Components](https://makerkit.dev/docs/next-supabase-turbo/data-fetching/server-components)

**UI Components:**
- [shadcn/ui - Card Component](https://www.shadcn.io/docs/components/card)
- [Lucide Icons - Icon Browser](https://lucide.dev/icons/)
- [Material Tailwind - KPI Cards Pattern](https://www.material-tailwind.com/blocks/kpi-cards)

**Financial KPI Formulas:**
- [Corporate Finance Institute - Financial Ratios Complete List](https://corporatefinanceinstitute.com/resources/accounting/financial-ratios/)
- [Salesforce - Gross Profit Margin Formula](https://www.salesforce.com/sales/revenue-lifecycle-management/gross-profit-margin/)
- [HBS Online - How to Calculate Liquidity Ratios](https://online.hbs.edu/blog/post/liquidity-ratios)

### Secondary (MEDIUM confidence)

**Traffic Light Dashboards:**
- [Bernard Marr - Traffic Light Colours and RAG Ratings](https://bernardmarr.com/performance-reporting-how-to-use-traffic-light-colours-and-rag-ratings-in-dashboards/)
- [ClearPoint Strategy - RAG Status KPI Management](https://www.clearpointstrategy.com/blog/establish-rag-statuses-for-kpis)
- [Stephen Lynch - Traffic Lights and Performance Thresholds](https://stephenlynch.net/using-a-traffic-light-to-red-yellow-green-your-metrics-kpi/)

**Manufacturing Benchmarks:**
- [Pryse - Profit Margins by Industry: 2026 Benchmark Data](https://pryse.ai/guides/profit-margins-by-industry)
- [Eagle Rock CFO - Gross Margin Benchmarks](https://www.eaglerockcfo.com/blog/profitability-guide/gross-margin-benchmarks)
- [Ready Ratios - Manufacturing Industry Financial Ratios](https://www.readyratios.com/sec/industry/D/)

**Automated Insights:**
- [Hicron Software - Automated Variance Notes](https://hicronsoftware.com/blog/automated-variance-notes/)
- [Tellius - AI-Powered CFO Narratives](https://www.tellius.com/resources/blog/how-agentic-analytics-automates-executive)

**Recharts:**
- [Recharts - Official Documentation](https://recharts.github.io/en-US/guide/installation/)
- [Recharts GitHub Repository](https://github.com/recharts/recharts)

### Tertiary (LOW confidence)
- None (all critical findings verified with official docs or multiple sources)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Next.js, Supabase, shadcn/ui, Lucide all currently in use with official documentation verified
- Architecture: HIGH - Server Component patterns verified from Supabase official blog, KPI calculation patterns based on standard financial formulas
- Pitfalls: MEDIUM - Based on general Next.js/React best practices and common Server Component mistakes documented in community resources
- KPI thresholds: MEDIUM - Manufacturing benchmarks from industry sources, but not specific to this company's product/market

**Research date:** 2026-03-16
**Valid until:** 2026-04-16 (30 days - stable stack with mature libraries)

---

*Research complete. Ready for planning.*
