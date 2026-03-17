---
phase: 05-overview-dashboard
plan: 02
subsystem: dashboard-ui
tags: [dashboard, ui, kpi-cards, selectors, insights, components]

dependency-graph:
  requires:
    - phase: 05
      plan: 01
      reason: "KPI calculation engine and data fetching utilities"
    - phase: 02
      plan: 02
      reason: "Upload batches table for period availability"
  provides:
    - capability: "Executive dashboard UI at /dashboard route"
      consumers: ["end users"]
    - capability: "Interactive KPI visualization with traffic lights"
      consumers: ["executive stakeholders"]
    - capability: "Period and scenario selection for dynamic KPI updates"
      consumers: ["dashboard users"]
  affects:
    - subsystem: "navigation"
      impact: "Added Dashboard link to navbar as primary navigation item"

tech-stack:
  added:
    - library: "lucide-react icons (CircleCheck, CircleAlert, CircleX, ArrowUp, ArrowDown, Minus, AlertTriangle)"
      reason: "Traffic light icons and delta indicators for KPI visualization"
    - library: "shadcn/ui Card and Select components"
      reason: "Card-based KPI layout and dropdown selectors"
  patterns:
    - "Server Component data fetching with async searchParams (Next.js 15)"
    - "Client Component selectors updating URL search params (triggers Server Component re-render)"
    - "Responsive grid layout (4-column desktop, 2-column mobile) using Tailwind CSS"
    - "Direction-aware delta coloring (respects higher-is-better vs lower-is-better logic)"
    - "Intl.NumberFormat for Spanish locale number formatting"

key-files:
  created:
    - path: "src/app/dashboard/page.tsx"
      purpose: "Server Component dashboard page with data fetching and KPI calculation"
      exports: ["DashboardPage (default)"]
    - path: "src/app/dashboard/components/KPICard.tsx"
      purpose: "Client Component for individual KPI card with traffic light, value, and deltas"
      exports: ["KPICard"]
    - path: "src/app/dashboard/components/KPIGrid.tsx"
      purpose: "Responsive 4-column grid wrapper for KPI cards"
      exports: ["KPIGrid"]
    - path: "src/app/dashboard/components/NarrativeInsights.tsx"
      purpose: "Server Component displaying Spanish narrative insights for non-green KPIs"
      exports: ["NarrativeInsights"]
    - path: "src/app/dashboard/components/PeriodSelector.tsx"
      purpose: "Client Component dropdown for period selection (updates URL param)"
      exports: ["PeriodSelector"]
    - path: "src/app/dashboard/components/ScenarioSelector.tsx"
      purpose: "Client Component dropdown for budget scenario selection (updates URL param)"
      exports: ["ScenarioSelector"]
  modified:
    - path: "src/app/layout.tsx"
      purpose: "Added Dashboard link to navbar navigation (placed first)"

decisions:
  - summary: "Default scenario to 'Optimista' instead of 'Base'"
    rationale: "Per user decision from plan context - Optimista is the preferred starting scenario"
    alternatives: "Could have used Base as default; Optimista aligns with user's executive reporting preference"
  - summary: "Use URL search params for selector state (not React state)"
    rationale: "Enables server-side data fetching on param change, supports shareable URLs, leverages Next.js Server Component re-rendering"
    alternatives: "Could have used client-side state with API calls; URL params provide better UX and SEO"
  - summary: "Show empty state with link to /upload when no periods available"
    rationale: "Guides first-time users to upload data; graceful onboarding UX"
    alternatives: "Could have shown error; empty state is more helpful and actionable"
  - summary: "Handle null Select values with early return guard"
    rationale: "shadcn/ui Select component's onValueChange can receive null; prevents type errors and maintains type safety"
    alternatives: "Could have used non-null assertion; guard clause is safer"

metrics:
  duration: "3 minutes"
  tasks-completed: 2
  files-created: 6
  files-modified: 1
  commits: 1
  typescript-errors: 0
  build-status: "success"
  completed: "2026-03-17"
---

# Phase 05 Plan 02: Dashboard UI Summary

**One-liner:** Executive dashboard with responsive KPI grid, traffic light indicators, delta percentages, period/scenario selectors, and Spanish narrative insights

## What Was Built

Created the complete dashboard UI at `/dashboard` route with:

1. **Dashboard Page** (`page.tsx`): Async Server Component that:
   - Accepts `searchParams` for period and scenario selection (Next.js 15 async pattern)
   - Defaults to first available period and 'Optimista' scenario
   - Fetches all data in parallel via `fetchDashboardData()`
   - Calculates KPIs using `calculateAllKPIs()`
   - Generates Spanish insights with `generateInsights()`
   - Renders KPI grid, selectors, and insights section
   - Handles edge cases: no uploads (empty state with link), data fetch errors (error state)

2. **KPICard Component** (`KPICard.tsx`): Client Component displaying:
   - KPI name and value (formatted per unit type: TON, $, %, ratio)
   - Traffic light icon (CircleCheck green, CircleAlert yellow, CircleX red)
   - Budget delta percentage with direction-aware coloring
   - YoY delta percentage with direction-aware coloring
   - Delta icons (ArrowUp, ArrowDown, Minus for zero, em dash for null)
   - Intl.NumberFormat('es-MX') for Spanish locale formatting

3. **KPIGrid Component** (`KPIGrid.tsx`): Simple wrapper with responsive grid:
   - 4 columns on large screens (`lg:grid-cols-4`)
   - 2 columns on mobile (`grid-cols-2`)
   - Maps over KPI results and renders KPICard for each

4. **NarrativeInsights Component** (`NarrativeInsights.tsx`): Server Component showing:
   - Yellow-bordered card with AlertTriangle icon
   - "Observaciones" header
   - Bullet list of Spanish insights (only for yellow/red KPIs per exception-based design)

5. **PeriodSelector Component** (`PeriodSelector.tsx`): Client Component with:
   - shadcn/ui Select dropdown showing available periods (from dim_period table)
   - Period names displayed (e.g., "Enero 2026")
   - Value format: "{year}-{month}" (e.g., "2026-1")
   - Updates URL search param `period` via useRouter/useSearchParams
   - Preserves other params (scenario) during navigation

6. **ScenarioSelector Component** (`ScenarioSelector.tsx`): Client Component with:
   - shadcn/ui Select dropdown with 3 options: Base, Optimista, Pesimista
   - Updates URL search param `scenario` via useRouter/useSearchParams
   - Preserves other params (period) during navigation

7. **Navigation Update** (`layout.tsx`):
   - Added "Dashboard" link to navbar (placed first before Catálogo)
   - Uses same styling as existing links

### Direction-Aware Delta Coloring Logic

Implemented sophisticated delta coloring that respects KPI semantics:

- **Higher-is-better** (ventas, utilidad, precio, liquidez): Positive delta = green, negative = red
- **Lower-is-better** (razon_endeudamiento): Positive delta = red (worse), negative = green (better)
- **Target-based** (inventario_total): Near zero = green, far from zero = red (variance in both directions is bad)

This prevents misleading visuals (e.g., showing a debt ratio increase as green).

### Value Formatting

Each KPI unit type has specific formatting:

- **weight**: "1,234 TON" (no decimals)
- **currency**: "$1,234,567" (no decimals for large amounts, 2 for small)
- **percentage**: "25.5%" (1-2 decimals)
- **ratio**: "1.50" (always 2 decimals)

All use `Intl.NumberFormat('es-MX')` for Spanish locale (thousands separator, decimal comma).

### Edge Case Handling

**No uploads yet:**
- Shows empty state: "No hay datos cargados. Sube una plantilla para ver el dashboard."
- Provides link to /upload route

**Data fetch error:**
- Shows error state: "Error al cargar datos del dashboard"
- Displays error message

**Null deltas:**
- Displays em dash ("—") when budget or prior year data unavailable
- Graceful degradation for first-year operation

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed Select onValueChange null type handling**
- **Found during:** TypeScript compilation after creating PeriodSelector and ScenarioSelector
- **Issue:** shadcn/ui Select component's `onValueChange` handler signature is `(value: string | null, eventDetails) => void`, but our handlers only accepted `string`. This caused TypeScript error TS2322.
- **Fix:** Updated handler signatures to accept `string | null` and added early return guard `if (!value) return` to handle null case safely
- **Files modified:** `PeriodSelector.tsx`, `ScenarioSelector.tsx`
- **Commit:** a3a866b (included in main commit)

No other deviations - plan executed as specified.

## Verification Results

- ✅ `npx tsc --noEmit` passes with zero TypeScript errors
- ✅ `npm run build` succeeds (8.1s compile time)
- ✅ /dashboard route included in build output as dynamic route (`ƒ /dashboard`)
- ✅ All 7 components created (page + 6 components)
- ✅ Navbar updated with Dashboard link
- ✅ Responsive grid layout (verified via Tailwind classes: `grid-cols-2 lg:grid-cols-4`)
- ✅ Traffic light icons imported from lucide-react
- ✅ Delta coloring logic respects all 3 direction types
- ✅ Spanish locale formatting via Intl.NumberFormat
- ✅ URL search params pattern implemented for both selectors

## Commits

| Hash    | Type | Description                                         |
| ------- | ---- | --------------------------------------------------- |
| a3a866b | feat | Create dashboard UI with KPI grid and selectors     |

## Testing Notes

**Manual testing recommended:**

1. **Empty state flow:**
   - Clear all upload batches from database
   - Visit /dashboard - should show "No hay datos cargados" with link to /upload

2. **Period selector:**
   - Upload multiple periods (different months)
   - Verify dropdown shows all available periods in chronological order
   - Change period - verify URL param updates and KPIs recalculate

3. **Scenario selector:**
   - Upload budget data for all 3 scenarios (Base, Optimista, Pesimista)
   - Verify dropdown shows all 3 options, defaults to Optimista
   - Change scenario - verify URL param updates and KPIs recalculate

4. **KPI cards:**
   - Verify all 8 KPI cards visible in 4-column grid (desktop)
   - Resize to mobile - verify 2-column grid
   - Check traffic light icons: green/yellow/red match threshold logic
   - Verify delta percentages show correct arrows (up/down/minus) and colors
   - Test null delta case (first year with no prior data) - should show em dash

5. **Narrative insights:**
   - Create scenario with yellow/red KPIs (low sales, high debt)
   - Verify insights section appears with Spanish bullet points
   - Create scenario with all green KPIs - verify insights section hidden

6. **Responsive layout:**
   - Test on desktop (1920px): 4 columns
   - Test on tablet (768px): 4 columns (lg breakpoint)
   - Test on mobile (375px): 2 columns

## Next Steps

**Immediate (Plan 05-03):**
- Add chart visualizations (trend charts for KPI history)
- Implement drill-down from KPI cards to detailed reports
- Add export functionality (PDF/Excel report generation)

**Future enhancements:**
- Add threshold editing UI (allow users to customize green/yellow/red ranges)
- Implement KPI comparison mode (side-by-side scenario comparison)
- Add period-over-period trend sparklines in KPI cards
- Cache KPI calculations for performance optimization
- Add loading states/skeletons during data fetching

## Self-Check: PASSED

**Files created verification:**
- ✅ src/app/dashboard/page.tsx exists
- ✅ src/app/dashboard/components/KPICard.tsx exists
- ✅ src/app/dashboard/components/KPIGrid.tsx exists
- ✅ src/app/dashboard/components/NarrativeInsights.tsx exists
- ✅ src/app/dashboard/components/PeriodSelector.tsx exists
- ✅ src/app/dashboard/components/ScenarioSelector.tsx exists

**Files modified verification:**
- ✅ src/app/layout.tsx contains Dashboard link

**Commits verification:**
- ✅ a3a866b exists in git log

**Functionality verification:**
- ✅ Dashboard route builds successfully
- ✅ TypeScript compilation passes with zero errors
- ✅ All components export expected symbols
- ✅ Traffic light logic implemented in KPICard
- ✅ Delta coloring respects KPI direction
- ✅ URL search params pattern implemented

All claims verified. Plan 05-02 complete.
