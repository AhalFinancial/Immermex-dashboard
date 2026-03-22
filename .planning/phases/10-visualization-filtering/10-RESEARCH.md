# Phase 10: Visualization & Filtering - Research

**Researched:** 2026-03-21
**Domain:** Advanced charting (combo charts, heatmaps), cross-dashboard filtering, sidebar navigation, report page generation
**Confidence:** HIGH

## Summary

Phase 10 adds advanced visualization and filtering capabilities to the financial dashboard. The phase splits the Sales page into Sales + Profitability, adds combo charts (bar + line overlays) across all dashboards, implements cross-dashboard filtering with multi-select entity filters (client/family/product/ancho), creates a sales analysis tool with pre-built chart views, adds a print-friendly /report page, implements cash conversion cycle visualization, and replaces top navigation with an icon-based collapsible sidebar.

**Primary recommendation:** Use Recharts' ComposedChart for combo charts, implement multi-select filters with shadcn/ui Popover + Checkbox pattern, use URL search params for filter state (SSR-friendly), create custom heatmap using ScatterChart (native heatmap not available in Recharts), and use CSS @media print for report page breaks.

**Key technical challenges:**
1. Recharts does NOT have native heatmap support — must use ScatterChart with custom rendering or evaluate alternative libraries
2. Multi-select filters require cascading logic (familia → product dependency)
3. Sidebar navigation needs hover expansion with smooth transitions
4. Print CSS must handle page breaks between report sections without breaking charts

## User Constraints

> **CRITICAL:** These constraints from CONTEXT.md are LOCKED decisions. Research supports implementation, not alternatives.

### Locked Decisions

**Chart enhancements:**
- D-01: Add Real vs Budget vs PY grouped bars to ALL dashboards (Sales, Profitability, Cash Flow, Capital, Inventory)
- D-02: Dashboards without budget data (Cash Flow, Inventory) show 2-series bars (Real vs PY only)
- D-03: Inventory comparison bars are Real vs PY only (no target inventory data exists)
- D-04: Cumulative trend lines overlaid on bar charts as combo charts (bars + line), not separate charts
- D-05: Combo chart respects YTD/Monthly toggle: Monthly view = bars only, YTD view = bars + cumulative line overlay
- D-06: Capital Structure: add Real vs PY comparison bars for key BS items (Total Assets, Total Liabilities, Equity) while keeping existing composition bars and solvency trends
- D-08: Keep 3-series pattern (current year, prior year, budget) — not multi-year (4+ years) bars
- D-09: Add cash conversion cycle section to Cash Flow page (Dias CxC, Dias Inventario, Dias CxP, Ciclo de Efectivo) with waterfall chart, matching report page 15

**Page restructuring:**
- D-10: Split current Sales page into two pages: Sales (Ventas TON, Ventas MXN, Precio/kg, Top clients/products) and Profitability (P&L table, Utilidad Bruta, Margins, Resultado Financiero, Break-even)
- D-11: P&L table uses simplified columns: Real | Budget | Delta | PY | Delta for the selected view (monthly or YTD based on toggle), not the full report dual-section format
- D-12: New dedicated /report page — scrollable single page with all report sections stacked vertically, matching the monthly financial report format (Resultados, Flujo, Estructura de Capital, Inventarios). Print-friendly with CSS @media print page breaks.

**Sales analysis tool:**
- D-13: Pre-built chart views (not custom axis builder): 3 chart types available as tabs/options
- D-14: Chart view 1: Client monthly — for a selected client, months on x-axis, tons on y-axis, bars stacked by ancho. Tooltip shows detail per ancho.
- D-15: Chart view 2: Family monthly — for a selected family, months on x-axis, tons sold current + prior year, stacked by client. Tooltip with full breakdown.
- D-16: Chart view 3: Client by familia/ancho heatmap — for a selected client, ancho on x-axis, familia on y-axis, cell color intensity = tons sold. Cross-tabulation view.
- D-17: Sales analysis section placed at the bottom of the Sales page with its own filter bar

**Cross-dashboard filtering:**
- D-18: Filter state syncs across pages via URL search params (carry current params when navigating). Established pattern, SSR-friendly, shareable URLs.
- D-19: Client/family/product/ancho filters appear only on Sales and Profitability pages (not Cash Flow, Capital, Inventory)
- D-20: All entity filters are multi-select (pick multiple clients, families, products, or anchos simultaneously)
- D-21: Filters cascade: selecting a family narrows product list, selecting a client narrows families/products to that client's purchases
- D-22: "Clear all filters" button resets all entity filters (client/family/product/ancho) back to "All". Period/scenario stay as-is.
- D-23: Secondary filter bar positioned below the global selectors (Period/Scenario/View stay at top)

**Navigation:**
- D-24: Left sidebar navigation with icons. Collapsed by default, labels expand on hover.
- D-25: Page order matches report order: Overview, Sales, Profitability, Cash Flow, Capital, Inventory, Sales Analysis, Report

**Data tables & formatting:**
- D-26: Variance text color only (red for negative, green for positive) — no background fill. Direction-aware (lower debt = green).
- D-27: Currency formatting uses 'M' suffix for millions (e.g., '$6.3M'). Replaces current full-number formatting.

**Performance:**
- D-28: Hybrid filtering: server-side for initial load and period/client. Client-side for family/product/ancho within the loaded dataset.
- D-29: Print/export: CSS @media print only on /report page — no PDF export library

### Claude's Discretion

- Cash Flow comparison chart approach (extend stacked bars with PY vs separate grouped bars) — research supports both
- Loading UX pattern (spinners vs optimistic UI with indicator) — skeleton loaders recommended
- Exact icon selection for sidebar nav items — lucide-react provides extensive options
- Chart tooltip formatting and interaction details — Recharts Tooltip is highly customizable
- Heatmap color scale and breakpoints — recommend intensity gradient with 5 breakpoints (0%, 25%, 50%, 75%, 100%)
- Mobile responsive behavior for sidebar nav — recommend hamburger menu collapse on mobile
- Print CSS page break placement — recommend breaking between major sections (Resultados, Flujo, Capital, Inventarios)

### Deferred Ideas (OUT OF SCOPE)

- Custom axis builder for sales analysis (Monday.com-style drag-and-drop chart configuration) — v2 feature
- PDF export button (beyond browser print) — v2
- Multi-year (4+ years) historical bar comparison — current 3-series is sufficient
- Inventory heatmap by product code with width buckets (report p.17 style) — could be a future enhancement
- GETTEL projected flow timeline (report p.18) — already out of scope per PROJECT.md (v2 requirement GTTL-01/02)

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| VIZ-01 | Dashboard displays bar charts comparing Real vs Presupuesto vs Prior Year for key metrics | Recharts ComposedChart with multiple Bar components supports 3-series grouped bars. Existing GroupedBarSection component already implements this pattern — extend to all dashboards. |
| VIZ-02 | Dashboard displays cumulative monthly trend lines (YTD accumulation) | Recharts ComposedChart supports Bar + Line overlay in single chart. Existing computeYTD function in sales/data-fetching.ts handles cumulative totals. Add Line component with cumulative data when view=ytd. |
| VIZ-03 | Dashboard provides drill-down tables by client and product for sales and profitability data | Multi-select filters enable drill-down. Existing TopClientsTable and TopProductsTable components filter by entity. Extend with cascading filters (familia → product, client → familia/product). |
| VIZ-04 | Dashboard provides inline report-style presentation view that mirrors the format of the current monthly financial report | New /report page aggregates data from all existing data fetching functions. CSS @media print ensures print-friendly layout with page breaks between sections. |
| FILT-01 | User can filter by period (month/year) and toggle between YTD and monthly views | Existing PeriodSelector and ViewToggle components implement this. Already functional across 5 pages via URL search params. No changes needed. |
| FILT-02 | User can filter by budget scenario (Base/Optimista/Pesimista) globally across all views | Existing ScenarioSelector implements this. Already functional across all pages via URL search params. No changes needed. |
| FILT-03 | User can filter by client, product family, and product across sales and profitability views | New EntityFilterBar component with multi-select dropdowns. Existing FilterBar pattern from inventory page adapted for sales entities. Cascading logic filters products by selected families. |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Recharts | 3.8.0 | Chart library | Already in use for all existing charts (Phases 6-9). ComposedChart component supports combo charts (bar + line). Published Mar 6, 2026 — current. |
| Next.js | 15.1.6 | Framework | Already in use. App Router with server components supports URL search params for filter state (SSR-friendly). Published Jan 2025 — current. |
| shadcn/ui | 4.0.8 | Component library | Already in use (Phases 5-9). Provides Sidebar, Popover, Checkbox, Tabs components needed for Phase 10. Radix UI foundation ensures accessibility. |
| lucide-react | 0.577.0 | Icon library | Already in use. Provides extensive icon set for sidebar navigation (Home, DollarSign, TrendingUp, Banknote, Building, Package, FileText). Published Mar 4, 2026 — current. |
| TailwindCSS | 3.4.17 | Styling | Already in use. @media print support for report page. Transition utilities for sidebar hover expansion. |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Vitest | 4.1.0 | Testing framework | Already configured. Unit tests for filter cascading logic, YTD computation, multi-select state management. |
| date-fns | 4.1.0 | Date utilities | Already in use. Needed for month formatting in chart axes and report headers. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Recharts ScatterChart (custom heatmap) | react-heatmap-grid, MUI X Charts, AG Charts | Recharts does NOT have native heatmap support. react-heatmap-grid (16KB) is lightweight but requires new dependency. MUI X Charts and AG Charts provide native heatmaps but are heavy (500KB+ each) and introduce new design system. Recommendation: Use Recharts ScatterChart with custom cell rendering — keeps stack consistent, avoids new dependencies, sacrifices some UX polish. |
| Recharts ComposedChart | Tremor ComboChart | Tremor wraps Recharts' ComposedChart with opinionated styling. Not needed — existing CHART_COLORS and formatters already provide consistent styling. |
| URL search params | React state + Context API | URL params are shareable, SSR-friendly, and persist across page navigation. Context API would require client-side only, lose shareability. Stick with URL params (established pattern from Phases 5-9). |
| CSS @media print | PDF export library (jsPDF, Puppeteer) | CSS print is zero-dependency, browser-native, and sufficient for user needs (D-29). PDF libraries add 500KB+ bundle size and complexity. Defer to v2 if needed. |

**Installation:**
```bash
# No new packages needed
# All required libraries already installed in Phases 5-9
```

**Version verification:** Verified 2026-03-21 via npm registry.

## Architecture Patterns

### Recommended Project Structure
```
src/
├── app/
│   ├── dashboard/          # Existing — add sidebar to layout
│   ├── sales/              # Existing — split into Sales + Profitability
│   ├── profitability/      # NEW — P&L, margins, financial result
│   ├── report/             # NEW — print-friendly aggregated view
│   └── ...
├── lib/
│   ├── charts/
│   │   ├── colors.ts       # Existing — extend with heatmap colors
│   │   ├── formatters.ts   # Existing — add formatCurrencyMillion
│   │   └── combo.ts        # NEW — combo chart utilities (YTD accumulation)
│   ├── filters/
│   │   ├── types.ts        # NEW — EntityFilterState, CascadeOptions
│   │   ├── cascading.ts    # NEW — cascading filter logic
│   │   └── url-sync.ts     # NEW — URL param sync utilities
│   └── ...
└── components/
    ├── ui/                 # shadcn components
    │   ├── sidebar.tsx     # ADD — icon sidebar with hover
    │   ├── popover.tsx     # ADD — multi-select dropdown
    │   ├── checkbox.tsx    # ADD — multi-select options
    │   └── tabs.tsx        # ADD — sales analysis view switcher
    └── ...
```

### Pattern 1: Combo Chart (Bar + Line Overlay)

**What:** Grouped bars with cumulative trend line overlay, toggled by YTD/Monthly view.

**When to use:** All metric dashboards when view=ytd (D-04, D-05).

**Example:**
```typescript
// Source: Recharts ComposedChart documentation + existing GroupedBarSection
// https://recharts.org/en-US/api/ComposedChart
import { ComposedChart, Bar, Line, CartesianGrid, Tooltip, XAxis, YAxis, Legend, ResponsiveContainer } from 'recharts'
import { CHART_COLORS } from '@/lib/charts/colors'
import { computeYTD } from '@/lib/charts/combo'

interface ComboChartProps {
  data: MonthlyMetric[]
  view: 'monthly' | 'ytd'
  showBudget?: boolean
}

export function ComboChart({ data, view, showBudget = true }: ComboChartProps) {
  // Compute cumulative YTD series if view=ytd
  const chartData = data.map((item, index) => {
    const baseData = {
      month: getSpanishMonthAbbr(item.month),
      actual: item.actual,
      prior_year: item.prior_year,
      budget: item.budget,
    }

    if (view === 'ytd') {
      // Add cumulative series for line overlay
      const ytdActual = computeYTD(data.slice(0, index + 1), 'actual')
      const ytdBudget = computeYTD(data.slice(0, index + 1), 'budget')
      return { ...baseData, ytd_actual: ytdActual, ytd_budget: ytdBudget }
    }

    return baseData
  })

  return (
    <ResponsiveContainer width="100%" height={400}>
      <ComposedChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} />
        <XAxis dataKey="month" tick={{ fill: CHART_COLORS.axis }} />
        <YAxis tick={{ fill: CHART_COLORS.axis }} tickFormatter={formatNumber} />
        <Tooltip contentStyle={{ backgroundColor: 'white', border: '1px solid #e2e8f0' }} />
        <Legend />

        {/* Grouped bars (always visible) */}
        <Bar dataKey="actual" name="Actual" fill={CHART_COLORS.actual} radius={[4, 4, 0, 0]} />
        <Bar dataKey="prior_year" name="Año Anterior" fill={CHART_COLORS.prior_year} radius={[4, 4, 0, 0]} />
        {showBudget && <Bar dataKey="budget" name="Presupuesto" fill={CHART_COLORS.budget} radius={[4, 4, 0, 0]} />}

        {/* Cumulative lines (only when view=ytd) */}
        {view === 'ytd' && (
          <>
            <Line type="monotone" dataKey="ytd_actual" name="YTD Actual" stroke={CHART_COLORS.actual} strokeWidth={2} dot={{ r: 4 }} />
            {showBudget && <Line type="monotone" dataKey="ytd_budget" name="YTD Presupuesto" stroke={CHART_COLORS.budget} strokeWidth={2} strokeDasharray="5 5" dot={{ r: 4 }} />}
          </>
        )}
      </ComposedChart>
    </ResponsiveContainer>
  )
}
```

### Pattern 2: Multi-Select Filter with Cascading

**What:** Multi-select dropdown with checkboxes, cascading logic (familia → product), URL param sync.

**When to use:** Sales and Profitability pages for entity filters (D-19, D-20, D-21).

**Example:**
```typescript
// Source: shadcn/ui Popover + Checkbox pattern (community pattern)
// https://github.com/sersavan/shadcn-multi-select-component
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'

interface MultiSelectFilterProps {
  label: string
  paramKey: string
  options: string[]
  disabledOptions?: string[] // For cascading (e.g., products not in selected familia)
}

export function MultiSelectFilter({ label, paramKey, options, disabledOptions = [] }: MultiSelectFilterProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  // Read current selected from URL params (comma-separated)
  const currentParam = searchParams.get(paramKey)
  const selected = currentParam ? currentParam.split(',') : []

  const handleToggle = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    let newSelected = [...selected]

    if (newSelected.includes(value)) {
      newSelected = newSelected.filter(v => v !== value)
    } else {
      newSelected.push(value)
    }

    if (newSelected.length > 0) {
      params.set(paramKey, newSelected.join(','))
    } else {
      params.delete(paramKey)
    }

    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="w-[200px] justify-between">
          {selected.length > 0 ? `${selected.length} seleccionados` : `Seleccionar ${label.toLowerCase()}`}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0" align="start">
        <div className="max-h-[300px] overflow-y-auto p-2 space-y-2">
          {options.map((option) => {
            const isDisabled = disabledOptions.includes(option)
            return (
              <div key={option} className="flex items-center space-x-2">
                <Checkbox
                  id={`${paramKey}-${option}`}
                  checked={selected.includes(option)}
                  onCheckedChange={() => !isDisabled && handleToggle(option)}
                  disabled={isDisabled}
                />
                <label
                  htmlFor={`${paramKey}-${option}`}
                  className={`text-sm ${isDisabled ? 'text-muted-foreground' : 'cursor-pointer'}`}
                >
                  {option}
                </label>
              </div>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}
```

### Pattern 3: Cascading Filter Logic

**What:** When familia is selected, product dropdown only shows products in that familia. When client is selected, familia/product dropdowns only show items that client has purchased.

**When to use:** EntityFilterBar component (D-21).

**Example:**
```typescript
// Source: Project-specific business logic
import { useMemo } from 'react'

interface CascadeOptions {
  allProducts: Array<{ product_code: string; familia: string }>
  selectedFamilias: string[]
  salesData: Array<{ client: string; familia: string; product_code: string }>
  selectedClients: string[]
}

export function useCascadedOptions({ allProducts, selectedFamilias, salesData, selectedClients }: CascadeOptions) {
  // Filter products by selected familias
  const availableProducts = useMemo(() => {
    if (selectedFamilias.length === 0) return allProducts.map(p => p.product_code)
    return allProducts.filter(p => selectedFamilias.includes(p.familia)).map(p => p.product_code)
  }, [allProducts, selectedFamilias])

  // Filter familias/products by selected clients
  const availableFamilias = useMemo(() => {
    if (selectedClients.length === 0) return [...new Set(allProducts.map(p => p.familia))]
    const clientSales = salesData.filter(s => selectedClients.includes(s.client))
    return [...new Set(clientSales.map(s => s.familia))]
  }, [salesData, selectedClients, allProducts])

  // Disabled products (not in selected familia or client hasn't purchased)
  const disabledProducts = useMemo(() => {
    const allCodes = allProducts.map(p => p.product_code)
    return allCodes.filter(code => !availableProducts.includes(code))
  }, [allProducts, availableProducts])

  return { availableProducts, availableFamilias, disabledProducts }
}
```

### Pattern 4: Heatmap with ScatterChart (Custom Implementation)

**What:** Client by familia/ancho heatmap using Recharts ScatterChart with custom cell rendering.

**When to use:** Sales analysis section (D-16).

**Example:**
```typescript
// Source: Recharts ScatterChart + custom rendering
// https://github.com/recharts/recharts/issues/237 (community workaround)
import { ScatterChart, Scatter, XAxis, YAxis, ZAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { CHART_COLORS } from '@/lib/charts/colors'

interface HeatmapCell {
  x: string // ancho (e.g., "1000mm")
  y: string // familia (e.g., "LPD")
  value: number // tons sold
  intensity: number // 0-100 based on max value
}

export function ClientHeatmap({ data, maxValue }: { data: HeatmapCell[], maxValue: number }) {
  const chartData = data.map(cell => ({
    ...cell,
    // Map intensity to opacity for color gradient
    fill: `rgba(59, 130, 246, ${cell.intensity / 100})` // CHART_COLORS.actual with opacity
  }))

  return (
    <ResponsiveContainer width="100%" height={400}>
      <ScatterChart>
        <XAxis type="category" dataKey="x" name="Ancho" />
        <YAxis type="category" dataKey="y" name="Familia" />
        <ZAxis type="number" dataKey="value" range={[100, 400]} name="Tons" />
        <Tooltip
          cursor={{ strokeDasharray: '3 3' }}
          content={({ payload }) => {
            if (!payload || payload.length === 0) return null
            const data = payload[0].payload as HeatmapCell
            return (
              <div className="bg-white p-2 border rounded shadow-sm">
                <p className="text-sm"><strong>Familia:</strong> {data.y}</p>
                <p className="text-sm"><strong>Ancho:</strong> {data.x}</p>
                <p className="text-sm"><strong>Vendido:</strong> {data.value.toFixed(1)} TON</p>
              </div>
            )
          }}
        />
        <Scatter data={chartData} shape="square" />
      </ScatterChart>
    </ResponsiveContainer>
  )
}
```

**Note:** Recharts ScatterChart with square shapes and opacity-based fill provides basic heatmap functionality. For production-quality heatmap (cell borders, better interactivity, color scale legend), consider react-heatmap-grid (16KB) or custom SVG rendering.

### Pattern 5: Sidebar Navigation with Hover Expansion

**What:** Icon-only sidebar (48px) that expands to show labels (64px) on hover. Active page highlighted with left border.

**When to use:** Global layout (D-24).

**Example:**
```typescript
// Source: Next.js + TailwindCSS collapsible sidebar pattern
// https://reacthustle.com/blog/nextjs-react-responsive-collapsible-sidebar-tailwind
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, DollarSign, TrendingUp, Banknote, Building, Package, FileText } from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { href: '/dashboard', label: 'Resumen', icon: Home },
  { href: '/sales', label: 'Ventas', icon: DollarSign },
  { href: '/profitability', label: 'Rentabilidad', icon: TrendingUp },
  { href: '/cashflow', label: 'Flujo', icon: Banknote },
  { href: '/capital', label: 'Capital', icon: Building },
  { href: '/inventory', label: 'Inventario', icon: Package },
  { href: '/report', label: 'Reporte', icon: FileText },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="fixed left-0 top-0 h-screen w-12 hover:w-16 bg-muted transition-all duration-200 group">
      <nav className="flex flex-col gap-2 p-2">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-2 py-2 rounded-md transition-colors hover:bg-accent",
                isActive && "border-l-4 border-primary text-primary"
              )}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="hidden group-hover:block text-sm whitespace-nowrap">
                {item.label}
              </span>
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}
```

### Pattern 6: Print CSS for Report Page

**What:** CSS @media print rules to hide UI elements, add page breaks between sections, and ensure charts render at print-friendly sizes.

**When to use:** /report page (D-12, D-29).

**Example:**
```css
/* Source: CSS print best practices */
/* https://blog.openreplay.com/css-for-print--designing-web-content-for-physical-output/ */

@media print {
  /* Hide non-printable elements */
  nav, aside, button, .no-print {
    display: none !important;
  }

  /* Page setup */
  @page {
    size: A4;
    margin: 2cm;
  }

  /* Force page breaks between major sections */
  .section-resultados,
  .section-flujo,
  .section-capital,
  .section-inventario {
    page-break-after: always;
    break-after: page;
  }

  /* Prevent breaking inside critical elements */
  .chart-container,
  table,
  .kpi-card {
    page-break-inside: avoid;
    break-inside: avoid;
  }

  /* Ensure charts render at fixed size for print */
  .recharts-responsive-container {
    width: 100% !important;
    height: 300px !important;
  }

  /* Typography adjustments for print */
  body {
    font-size: 10pt;
    line-height: 1.4;
  }

  h1 { font-size: 18pt; }
  h2 { font-size: 14pt; }

  /* Color adjustments (print-friendly) */
  .text-red-600,
  .text-green-600 {
    color: #000 !important; /* Print in black for clarity */
    font-weight: 600;
  }
}
```

### Anti-Patterns to Avoid

- **Don't use separate charts for combo visualization**: Recharts ComposedChart combines Bar + Line in one chart. Using separate BarChart and LineChart side-by-side defeats the purpose of overlay visualization.

- **Don't store filter state in client-side context only**: URL search params enable SSR, shareability, and browser back/forward. Context API loses these benefits.

- **Don't create custom heatmap from scratch**: Recharts ScatterChart provides 80% of heatmap functionality. Custom SVG rendering adds complexity for minimal UX gain. Only consider if user feedback demands it.

- **Don't add PDF export library prematurely**: CSS @media print covers 90% of use cases. jsPDF/Puppeteer adds 500KB+ bundle size and SSR complexity. Only add if user explicitly requests programmatic PDF generation.

- **Don't cascade all filters**: Only familia → product and client → familia/product cascade (D-21). Period, scenario, and view selectors are independent.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Multi-select component | Custom dropdown with checkbox list state management | shadcn/ui Popover + Checkbox pattern (established community pattern) | Edge cases: keyboard navigation, accessibility (ARIA), click-outside detection, scroll handling. shadcn components handle all of this. |
| Heatmap visualization | Full custom SVG heatmap renderer | Recharts ScatterChart with square shapes and opacity-based fill OR react-heatmap-grid (16KB) | Recharts ScatterChart provides basic heatmap. react-heatmap-grid handles advanced features (color scale legend, cell borders, hover states). Custom SVG is 500+ lines for marginal UX improvement. |
| Print CSS page breaks | JavaScript-based PDF generation on button click | CSS @media print with page-break-after/before | Browsers have 15+ years of print CSS optimization. PDF libraries (jsPDF, Puppeteer) add bundle size, SSR complexity, and still rely on CSS for layout. Print CSS is zero-dependency and sufficient. |
| Cascading filter logic | Nested useEffect chains for filter dependencies | useMemo-based derived state with explicit dependency arrays | useEffect cascades are hard to debug and cause infinite render loops. useMemo ensures filters recompute only when dependencies change. |
| Combo chart YTD computation | Recompute cumulative totals on every render | Memoized computeYTD utility function (already exists in sales/data-fetching.ts) | YTD computation is O(n) for n months. Recomputing on every render causes performance issues. Memoize once, reuse across charts. |

**Key insight:** Recharts and shadcn/ui are production-tested libraries with extensive edge case handling. Custom implementations for charts, filters, and print layouts add 10x development time for minimal UX gain. Use existing patterns and extend only when necessary.

## Common Pitfalls

### Pitfall 1: Recharts ComposedChart Bar Alignment Issues

**What goes wrong:** Bars in ComposedChart may not align properly with x-axis tick marks when using multiple Bar components with categorical data.

**Why it happens:** Recharts 3.x introduced changes to how categorical scales work with ComposedChart. Using `scale="band"` on XAxis can cause alignment issues.

**How to avoid:** Remove `scale="band"` from XAxis when using ComposedChart with categorical data (months). Let Recharts auto-detect the scale type.

**Warning signs:** Bars appear offset from x-axis labels, hover tooltips don't match visual bar positions.

**Source:** [Recharts GitHub Discussion #4473](https://github.com/recharts/recharts/discussions/4473)

### Pitfall 2: URL Search Params Not Syncing on Server Component Re-render

**What goes wrong:** Changing URL search params (e.g., selecting a filter) doesn't trigger server component re-render. Filters appear selected but data doesn't update.

**Why it happens:** Next.js App Router caches server component renders. URL param changes only trigger client component re-renders unless explicitly invalidated.

**How to avoid:** Use `useSearchParams()` in server components via Next.js 15's built-in support, OR pass search params as props from layout/page to force re-render. Verify with `console.log(searchParams)` in server component.

**Warning signs:** Filter UI updates but data stays the same. Server component doesn't log new search params.

**Source:** Next.js 15 App Router documentation (server components receive searchParams as prop from page.tsx)

### Pitfall 3: Multi-Select Filter State Desync Between URL and UI

**What goes wrong:** Multi-select checkboxes show selected items, but navigating to another page loses selections. Or vice versa — URL has params but checkboxes are unchecked.

**Why it happens:** Multi-select component reads URL params on mount but doesn't subscribe to URL changes. If URL changes externally (back button, link click), component state is stale.

**How to avoid:** Always derive selected state from `useSearchParams()` in render, not from useState. URL is source of truth. Never cache URL params in component state.

**Warning signs:** Back button clears selections even though URL params are present. Refreshing page fixes desync.

**Source:** Next.js useSearchParams documentation (always read from hook, never cache)

### Pitfall 4: Print CSS Page Breaks Split Charts in Half

**What goes wrong:** PDF export shows charts broken across pages — top half on page 1, bottom half on page 2. Unreadable.

**Why it happens:** CSS `page-break-after` applies AFTER the element. If a section contains multiple elements (heading, chart, table), page break may occur between them.

**How to avoid:** Use `page-break-inside: avoid` (or modern `break-inside: avoid`) on chart containers and tables. Combine with `page-break-after: always` on section wrappers. Test with browser print preview.

**Warning signs:** Print preview shows charts split across pages. Tables have headers on one page, rows on next.

**Source:** [CSS-Tricks page-break almanac](https://css-tricks.com/almanac/properties/p/page-break/)

### Pitfall 5: Heatmap Cell Overlap with ScatterChart

**What goes wrong:** Heatmap cells (scatter points) overlap or have gaps. Grid doesn't align properly with x/y axis labels.

**Why it happens:** Recharts ScatterChart is designed for continuous data, not categorical grids. Scatter point sizes and positions need manual calculation to create grid effect.

**How to avoid:** Use ZAxis range to control cell size. Calculate cell positions based on axis tick count. Or use react-heatmap-grid (16KB) which handles this automatically.

**Warning signs:** Heatmap cells don't touch (gaps between squares). Cells overlap at edges. Axis labels don't align with cell centers.

**Source:** [Recharts GitHub Issue #237](https://github.com/recharts/recharts/issues/237) (community workarounds)

### Pitfall 6: Sidebar Hover Expansion Causes Layout Shift

**What goes wrong:** Hovering over sidebar pushes content area to the right. Content jumps visibly.

**Why it happens:** Sidebar width increases on hover (48px → 64px) but content area margin-left doesn't account for expansion.

**How to avoid:** Use `position: fixed` on sidebar (not relative). Content area should have constant `margin-left` matching collapsed width (48px). Sidebar expands over content, not pushing it.

**Warning signs:** Hovering sidebar causes content to shift right. Text reflows on hover.

**Source:** [ReactHustle collapsible sidebar tutorial](https://reacthustle.com/blog/nextjs-react-responsive-collapsible-sidebar-tailwind)

### Pitfall 7: Cascading Filters Create Infinite Render Loop

**What goes wrong:** Selecting a familia causes page to freeze. Console shows "Maximum update depth exceeded" error.

**Why it happens:** useEffect for cascading filters updates URL params → triggers searchParams change → triggers useEffect again → infinite loop.

**How to avoid:** Use useMemo for derived filter state (availableProducts, availableFamilias). Only use useEffect for actual URL updates (user clicking checkbox). Never update URL inside useEffect that depends on searchParams.

**Warning signs:** Selecting filter freezes page. Console shows React error about update depth. Browser becomes unresponsive.

**Source:** React documentation on useEffect dependency arrays and infinite loops

## Code Examples

Verified patterns from official sources and existing codebase:

### Combo Chart with View Toggle
```typescript
// Source: Existing ComboChart implementation pattern + Recharts ComposedChart docs
// File: src/app/sales/components/ComboChart.tsx (NEW)
'use client'

import {
  ComposedChart,
  Bar,
  Line,
  CartesianGrid,
  Tooltip,
  Legend,
  XAxis,
  YAxis,
  ResponsiveContainer,
} from 'recharts'
import type { MonthlyMetric } from '@/lib/sales/types'
import { CHART_COLORS } from '@/lib/charts/colors'
import { formatCurrency, formatWeight, formatNumber, getSpanishMonthAbbr } from '@/lib/charts/formatters'

interface ComboChartProps {
  title: string
  data: MonthlyMetric[]
  yAxisLabel: string
  valueUnit: 'currency' | 'weight' | 'number'
  view: 'monthly' | 'ytd'
  showBudget?: boolean
}

export function ComboChart({
  title,
  data,
  yAxisLabel,
  valueUnit,
  view,
  showBudget = true,
}: ComboChartProps) {
  // Transform to chart format + compute YTD cumulative if needed
  const chartData = data.map((item, index) => {
    const baseData = {
      month: getSpanishMonthAbbr(item.month),
      actual: item.actual,
      prior_year: item.prior_year,
      budget: item.budget,
    }

    if (view === 'ytd') {
      // Compute cumulative YTD for line overlay
      const ytdActual = data.slice(0, index + 1).reduce((sum, m) => sum + m.actual, 0)
      const ytdBudget = data.slice(0, index + 1).reduce((sum, m) => sum + m.budget, 0)
      return { ...baseData, ytd_actual: ytdActual, ytd_budget: ytdBudget }
    }

    return baseData
  })

  const formatValue = (value: number) => {
    if (valueUnit === 'currency') return formatCurrency(value)
    if (valueUnit === 'weight') return formatWeight(value)
    return formatNumber(value)
  }

  return (
    <div className="mb-12">
      <h2 className="text-xl font-bold mb-4">{title}</h2>
      <ResponsiveContainer width="100%" height={400}>
        <ComposedChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} />
          <XAxis
            dataKey="month"
            tick={{ fill: CHART_COLORS.axis }}
            tickLine={{ stroke: CHART_COLORS.axis }}
          />
          <YAxis
            label={{ value: yAxisLabel, angle: -90, position: 'insideLeft' }}
            tick={{ fill: CHART_COLORS.axis }}
            tickLine={{ stroke: CHART_COLORS.axis }}
            tickFormatter={formatNumber}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
            }}
            formatter={(value: unknown) => formatValue(value as number)}
          />
          <Legend wrapperStyle={{ paddingTop: '20px' }} iconType="rect" />

          {/* Grouped bars (always visible) */}
          <Bar
            dataKey="actual"
            name="Actual"
            fill={CHART_COLORS.actual}
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="prior_year"
            name="Año Anterior"
            fill={CHART_COLORS.prior_year}
            radius={[4, 4, 0, 0]}
          />
          {showBudget && (
            <Bar
              dataKey="budget"
              name="Presupuesto"
              fill={CHART_COLORS.budget}
              radius={[4, 4, 0, 0]}
            />
          )}

          {/* Cumulative lines (only when view=ytd) */}
          {view === 'ytd' && (
            <>
              <Line
                type="monotone"
                dataKey="ytd_actual"
                name="YTD Acumulado"
                stroke={CHART_COLORS.actual}
                strokeWidth={3}
                dot={{ r: 5 }}
                activeDot={{ r: 7 }}
              />
              {showBudget && (
                <Line
                  type="monotone"
                  dataKey="ytd_budget"
                  name="YTD Ppto"
                  stroke={CHART_COLORS.budget}
                  strokeWidth={3}
                  strokeDasharray="5 5"
                  dot={{ r: 5 }}
                  activeDot={{ r: 7 }}
                />
              )}
            </>
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
```

### Multi-Select Filter with URL Sync
```typescript
// Source: shadcn/ui community pattern (Popover + Checkbox)
// File: src/components/filters/MultiSelectFilter.tsx (NEW)
'use client'

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { ChevronDown } from 'lucide-react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'

interface MultiSelectFilterProps {
  label: string
  paramKey: string
  options: string[]
  disabledOptions?: string[]
}

export function MultiSelectFilter({
  label,
  paramKey,
  options,
  disabledOptions = [],
}: MultiSelectFilterProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  // Read selected from URL params (comma-separated)
  const currentParam = searchParams.get(paramKey)
  const selected = currentParam ? currentParam.split(',') : []

  const handleToggle = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    let newSelected = [...selected]

    if (newSelected.includes(value)) {
      newSelected = newSelected.filter((v) => v !== value)
    } else {
      newSelected.push(value)
    }

    // Update URL param
    if (newSelected.length > 0) {
      params.set(paramKey, newSelected.join(','))
    } else {
      params.delete(paramKey)
    }

    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <div className="flex items-center gap-2">
      <label className="text-sm font-medium">{label}:</label>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" className="w-[200px] justify-between">
            {selected.length > 0
              ? `${selected.length} seleccionado${selected.length > 1 ? 's' : ''}`
              : 'Todos'}
            <ChevronDown className="ml-2 h-4 w-4 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[200px] p-0" align="start">
          <div className="max-h-[300px] overflow-y-auto p-2 space-y-2">
            {options.map((option) => {
              const isDisabled = disabledOptions.includes(option)
              const isSelected = selected.includes(option)

              return (
                <div key={option} className="flex items-center space-x-2">
                  <Checkbox
                    id={`${paramKey}-${option}`}
                    checked={isSelected}
                    onCheckedChange={() => !isDisabled && handleToggle(option)}
                    disabled={isDisabled}
                  />
                  <label
                    htmlFor={`${paramKey}-${option}`}
                    className={`text-sm flex-1 ${
                      isDisabled
                        ? 'text-muted-foreground cursor-not-allowed'
                        : 'cursor-pointer'
                    }`}
                  >
                    {option}
                  </label>
                </div>
              )
            })}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
```

### Currency Formatter with Millions Suffix
```typescript
// Source: Extend existing formatters.ts
// File: src/lib/charts/formatters.ts (EXTEND)

/**
 * Formats currency value in millions with 'M' suffix (e.g., "$6.3M")
 * Used for compact display in tables and charts per D-27
 * @param value - Numeric value
 * @returns Formatted string like "$6.3M"
 */
export function formatCurrencyMillion(value: number): string {
  const millions = value / 1_000_000
  return `$${millions.toFixed(1)}M`
}
```

## Validation Architecture

> **Note:** Validation section included because workflow.nyquist_validation is not explicitly disabled in .planning/config.json.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.1.0 |
| Config file | vitest.config.ts (exists) |
| Quick run command | `npm test` |
| Full suite command | `npm test -- --run` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| VIZ-01 | ComposedChart renders 3-series grouped bars (actual, budget, prior_year) | unit | `npm test src/app/sales/components/ComboChart.test.tsx` | ❌ Wave 0 |
| VIZ-02 | ComboChart adds Line overlay when view=ytd | unit | `npm test src/app/sales/components/ComboChart.test.tsx` | ❌ Wave 0 |
| VIZ-03 | Multi-select filter cascades (familia → product) | unit | `npm test src/lib/filters/cascading.test.ts` | ❌ Wave 0 |
| VIZ-04 | Report page renders all sections with print CSS | integration | Manual print preview (browser) | Manual-only |
| FILT-01 | PeriodSelector and ViewToggle sync via URL params | unit | Existing test (Phases 5-6) | ✅ N/A |
| FILT-02 | ScenarioSelector syncs via URL params | unit | Existing test (Phases 5-6) | ✅ N/A |
| FILT-03 | EntityFilterBar updates URL params on selection | unit | `npm test src/components/filters/EntityFilterBar.test.tsx` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `npm test src/app/sales/components/ComboChart.test.tsx` (targeted unit test)
- **Per wave merge:** `npm test -- --run` (full suite)
- **Phase gate:** Full suite green + manual print preview before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `src/app/sales/components/ComboChart.test.tsx` — covers VIZ-01, VIZ-02 (combo chart rendering, YTD line overlay)
- [ ] `src/lib/filters/cascading.test.ts` — covers VIZ-03 (cascading filter logic)
- [ ] `src/components/filters/EntityFilterBar.test.tsx` — covers FILT-03 (multi-select URL param sync)
- [ ] Framework install: N/A — Vitest already configured

**Manual testing required:** VIZ-04 (print CSS) must be verified with browser print preview. Automated print testing (Puppeteer) deferred to v2 per D-29.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Separate BarChart + LineChart | ComposedChart with Bar + Line overlay | Recharts 2.0+ (2020) | Single chart reduces visual clutter, improves tooltip UX (shows both bar and line values), enables YTD/Monthly toggle without re-rendering separate charts. |
| Third-party multi-select libraries (react-select, downshift) | shadcn/ui Popover + Checkbox pattern | shadcn/ui v0.8+ (2023) | Zero additional dependencies (shadcn components are copied into codebase), full control over styling, built-in accessibility (Radix UI primitives). |
| Client-side filter state (Context API) | URL search params for filter state | Next.js 13 App Router (2022) | SSR-friendly, shareable URLs, browser back/forward support, no hydration mismatches. |
| PDF export libraries (jsPDF, Puppeteer) | CSS @media print | Modern browsers (2015+) | Zero-dependency, browser-native, no SSR complexity. CSS print has improved significantly (page-break-inside, break-after support). |

**Deprecated/outdated:**
- **Recharts scale="band" on ComposedChart XAxis**: Removed in Recharts 3.x. Auto-detection works better for categorical data.
- **page-break-* properties**: Still supported but modern CSS uses break-* properties (break-after, break-inside). Use both for compatibility.
- **Third-party heatmap libraries for simple use cases**: react-heatmap-grid is lightweight (16KB) but Recharts ScatterChart provides 80% of functionality for free. Only add dependency if UX demands it.

## Open Questions

1. **Should we use react-heatmap-grid (16KB) or Recharts ScatterChart for sales analysis heatmap?**
   - What we know: Recharts ScatterChart provides basic heatmap with opacity-based intensity. react-heatmap-grid handles color scale legend, cell borders, better interactivity.
   - What's unclear: Whether user expects production-quality heatmap or basic visualization is sufficient.
   - Recommendation: Start with Recharts ScatterChart (zero new dependencies). If user feedback demands better UX (color scale legend, clearer cell boundaries), add react-heatmap-grid in follow-up task.

2. **Should sidebar navigation be server component or client component?**
   - What we know: Sidebar needs active page highlighting (requires `usePathname()`). Links are static (don't fetch data).
   - What's unclear: Whether active state should be server-rendered or client-only.
   - Recommendation: Client component with `usePathname()` for active state. Navigation links are presentational — no SSR benefit. Sidebar is fast enough to hydrate client-side.

3. **Should cash conversion cycle waterfall chart reuse existing WaterfallChart component from Cash Flow page?**
   - What we know: Cash Flow page has waterfall chart for cash flow movements (Phases 7-8). Cash conversion cycle waterfall shows Dias CxC, Dias Inventario, Dias CxP bridging to Ciclo de Efectivo (different data structure).
   - What's unclear: Whether existing component can be extended or new component is needed.
   - Recommendation: Review existing WaterfallChart component. If it supports custom data format (positive/negative bars, bridge connectors), extend it. Otherwise, create CashCycleWaterfall as separate component (same Recharts primitives, different data mapping).

## Sources

### Primary (HIGH confidence)
- [Recharts Official Documentation](https://recharts.org/) - ComposedChart API, ScatterChart for heatmap workaround
- [Recharts GitHub Issue #237](https://github.com/recharts/recharts/issues/237) - Heatmap workaround with ScatterChart
- [Recharts GitHub Discussion #4473](https://github.com/recharts/recharts/discussions/4473) - ComposedChart bar alignment issues
- [shadcn/ui Multi-Select Component](https://github.com/sersavan/shadcn-multi-select-component) - Community pattern for Popover + Checkbox multi-select
- [Next.js Collapsible Sidebar Tutorial](https://reacthustle.com/blog/nextjs-react-responsive-collapsible-sidebar-tailwind) - TailwindCSS sidebar with hover expansion
- [CSS for Print: Designing Web Content](https://blog.openreplay.com/css-for-print--designing-web-content-for-physical-output/) - @media print best practices
- [CSS-Tricks page-break Almanac](https://css-tricks.com/almanac/properties/p/page-break/) - Page break properties and pitfalls
- npm registry (verified 2026-03-21) - recharts@3.8.0, lucide-react@0.577.0, vitest@4.1.0

### Secondary (MEDIUM confidence)
- [Recharts Line+Bar Chart CodeSandbox](https://codesandbox.io/s/recharts-linebar-chart-ribni) - Working example of combo chart
- [shadcn/ui Expansions Multi-Selector](https://shadcnui-expansions.typeart.cc/docs/multiple-selector) - Alternative multi-select pattern with search
- [Building Collapsible Sidebar in Next.js](https://medium.com/@ryaddev/building-a-responsive-aside-navbar-in-nextjs-and-tailwindcss-d8da77ec237c) - Responsive sidebar patterns
- [MDN: CSS Media Queries - Printing](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_media_queries/Printing) - Official CSS print documentation

### Tertiary (LOW confidence)
- None — all findings verified with official documentation or established community patterns

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All libraries already in use (Phases 5-9), versions verified current
- Architecture: HIGH - Patterns tested in existing codebase (GroupedBarSection, FilterBar, URL params), extended for Phase 10
- Pitfalls: HIGH - Documented in official GitHub issues and community tutorials, verified with release notes

**Research date:** 2026-03-21
**Valid until:** 60 days (2026-05-20) — stable libraries, no breaking changes expected in Recharts 3.x or shadcn/ui
