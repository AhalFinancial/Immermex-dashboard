# Technology Stack: v1.1 Production & Macro Trends

**Project:** Immermex Financial Dashboard v1.1
**Researched:** 2026-03-22
**Confidence:** HIGH

## Context

This research focuses ONLY on stack additions/changes needed for:
1. **Railway deployment** of existing Next.js 15 + Supabase app
2. **Macroeconomic trend charts** using existing Recharts infrastructure and external_data table

**DO NOT RE-RESEARCH:** Next.js 15.1.6, Recharts 3.8.0, Supabase (@supabase/supabase-js 2.99.1, @supabase/ssr 0.9.0), date-fns 4.1.0 already validated and in use (see existing package.json).

---

## Stack Additions for v1.1

### Railway Deployment Configuration

| Addition | Version | Purpose | Why |
|----------|---------|---------|-----|
| `next.config.ts` update | N/A | Enable standalone output mode | Required for Railway self-hosted deployment; produces minimal production-ready build (76MB vs 1.3GB with standard output) |
| Health check endpoint | N/A | `/api/health` route | Railway polls health endpoint during deployment; activates new deployment only after receiving HTTP 200 (default 300s timeout) |
| `.env.production` | N/A | Production environment variables | Railway-specific env vars (NEXT_PUBLIC_SUPABASE_URL, etc.) loaded during production build |
| Railway config variables | N/A | Platform environment variables | Railway provides RAILWAY_PUBLIC_DOMAIN, PORT; configure via Railway dashboard for zero-config deployment |

**NO new dependencies required** — Next.js 15.1.6 already supports standalone output natively.

### Macro Trend Visualization

| Addition | Version | Purpose | Why |
|----------|---------|---------|-----|
| **NONE** | — | Historical time series charts | Recharts 3.8.0 already installed with full time series support; date-fns 4.1.0 already handles date formatting via tickFormatter |

**NO new dependencies required** — existing stack (Recharts + date-fns + Supabase client) fully supports the feature.

---

## Configuration Changes Required

### 1. Next.js Standalone Output

**File:** `next.config.ts`

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone", // ADD THIS LINE
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb'
    }
  }
};

export default nextConfig;
```

**Why:** Railway requires standalone mode for self-hosted deployments. This produces a minimal production build with only required runtime files, reducing image size by ~95% and deployment time by 5x.

**Source:** [Next.js Deployment Docs](https://nextjs.org/docs/app/getting-started/deploying), [Railway Next.js Guide](https://docs.railway.com/guides/nextjs)

### 2. Health Check Endpoint

**File:** `src/app/api/health/route.ts` (NEW)

```typescript
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json(
    { status: 'healthy', timestamp: new Date().toISOString() },
    { status: 200 }
  )
}
```

**Why:** Railway polls this endpoint before activating new deployments. Without a 200 response within 300s (configurable), deployment is marked as failed. Ensures zero-downtime deploys.

**Railway configuration:**
- Service Settings → Healthchecks → Path: `/api/health`
- Timeout: 300s (default, can increase via `RAILWAY_HEALTHCHECK_TIMEOUT_SEC`)

**Source:** [Railway Healthchecks Docs](https://docs.railway.com/reference/healthchecks)

### 3. Environment Variables

**Railway Dashboard Configuration:**

Required variables (set in Railway service settings):
```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

**Railway auto-provides:**
```
PORT=<dynamic>                    # Railway injects this; Next.js must listen on it
RAILWAY_PUBLIC_DOMAIN=<generated> # Use for CORS/redirect configuration
RAILWAY_ENVIRONMENT_NAME=<env>    # production/staging
```

**File:** `.env.local` (development only, NOT committed)
```
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-local-anon-key
```

**CRITICAL:** `NEXT_PUBLIC_` variables require rebuild to change; Railway rebuilds automatically when you update them in the dashboard.

**Source:** [Railway Variables Reference](https://docs.railway.com/reference/variables), [Next.js Environment Variables Guide](https://nextjs.org/docs/pages/guides/environment-variables)

### 4. Build Configuration

**File:** `package.json` (update start script)

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "node .next/standalone/server.js"
  }
}
```

**Why:** Standalone output places production server at `.next/standalone/server.js`. Railway's Railpack (successor to Nixpacks, launched March 2026) auto-detects this and executes the start script.

**Source:** [Railway Next.js Guide](https://docs.railway.com/guides/nextjs), [Railpack vs Nixpacks 2026](https://www.bitdoze.com/nixpacks-vs-railpack/)

---

## Integration Points with Existing Stack

### Macro Trend Charts with Recharts

**NO stack changes required.** Use existing infrastructure:

#### Data Fetching
```typescript
// Already exists: src/lib/supabase/server
const { data } = await supabase
  .from('external_data')
  .select('date, value')
  .eq('series_id', 'BANXICO_FIX_USDMXN')
  .order('date', { ascending: true })
```

#### Chart Implementation
```typescript
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend } from 'recharts'
import { format } from 'date-fns'

// Transform data
const chartData = data.map(d => ({
  date: new Date(d.date).getTime(), // Convert to timestamp for numeric axis
  value: Number(d.value)
}))

// Render
<LineChart data={chartData}>
  <XAxis
    dataKey="date"
    type="number"
    domain={['dataMin', 'dataMax']}
    tickFormatter={(ts) => format(new Date(ts), 'MMM yyyy')}
  />
  <YAxis />
  <Tooltip
    labelFormatter={(ts) => format(new Date(ts), 'PP')}
  />
  <Line type="monotone" dataKey="value" stroke="#8884d8" />
</LineChart>
```

**Why this pattern:**
- **XAxis type="number"** with timestamp values enables proper time series scaling
- **date-fns tickFormatter** handles display formatting (already installed 4.1.0)
- **domain={['dataMin', 'dataMax']}** auto-fits axis to data range
- Recharts 3.8.0 (current version, released March 6, 2026) supports this pattern natively

**Source:** [Recharts Time Series Issue #956](https://github.com/recharts/recharts/issues/956), [PostHog Recharts Tutorial](https://posthog.com/tutorials/recharts)

---

## What NOT to Add

### Avoid These Additions

| Library | Why NOT | What to Use Instead |
|---------|---------|---------------------|
| Docker/Dockerfile | Railway's Railpack auto-builds with zero config; custom Docker adds complexity without benefit for this app | Use Railpack zero-config deployment |
| chartjs-adapter-date-fns | This is for Chart.js, NOT Recharts | Use date-fns tickFormatter directly in Recharts |
| express/custom server | Next.js standalone server handles all API routes; custom server disables optimizations | Use Next.js API routes (already exist: /api/external-data) |
| PM2/process manager | Railway manages process lifecycle; PM2 conflicts with Railway's health checks | Use Railway's built-in process management |
| dotenv package | Next.js 15 loads .env files natively; dotenv adds redundant parsing | Use Next.js built-in env variable loading |
| @railway/cli for deployment | GitHub integration is simpler and auto-deploys on push | Use Railway GitHub integration (set in dashboard) |

---

## Deployment Workflow

### Railway Setup (One-Time)

1. **Create Railway project:** Connect GitHub repo (immermex)
2. **Add service:** Select Next.js template or "Deploy from GitHub"
3. **Configure environment variables:** Add Supabase keys in Railway dashboard
4. **Set health check:** Service Settings → Healthchecks → Path: `/api/health`
5. **Generate domain:** Networking → Generate Domain (auto-creates `*.up.railway.app` URL)

### Continuous Deployment

**After initial setup:** Railway auto-deploys on every push to `main` branch.

**Deployment flow:**
1. Push to GitHub → Railway detects change
2. Railpack builds with `npm run build` (Next.js standalone mode)
3. Railway starts service with `npm run start`
4. Railway polls `/api/health` until 200 response
5. Railway routes traffic to new deployment
6. Old deployment gracefully shuts down

**Zero configuration required** — Railpack auto-detects Next.js 15 and configures build.

**Source:** [Railway Quick Start](https://docs.railway.com/quick-start), [Railway Build Configuration](https://docs.railway.com/builds/build-configuration)

---

## Verification Checklist

Before deployment:

- [ ] `next.config.ts` includes `output: "standalone"`
- [ ] `package.json` start script: `node .next/standalone/server.js`
- [ ] Health endpoint `/api/health` created and returns 200
- [ ] Supabase env vars configured in Railway dashboard
- [ ] GitHub repo connected to Railway project
- [ ] Railway domain generated (Networking → Generate Domain)
- [ ] Local build succeeds: `npm run build && npm run start`
- [ ] Health check responds locally: `curl http://localhost:3000/api/health`

---

## Performance Considerations

### Build Optimization

**Railway Railpack** (launched March 2026, replaces Nixpacks):
- **Smaller images:** ~76MB with standalone vs 1.3GB without
- **Faster builds:** 5x faster publishing with optimized layer caching
- **Go-based:** Uses BuildKit instead of Nix for better performance

**Next.js Standalone:**
- Removes unused node_modules (only includes required dependencies)
- Optimizes production bundle (tree-shaking, minification)
- Faster cold starts (smaller image → faster container spin-up)

### Chart Rendering

**Recharts 3.8.0** (released March 6, 2026):
- TypeScript generics support for data validation (compile-time type checking)
- Coordinate system hooks for optimized mouse interactions
- Performance improvements for large datasets (1000+ data points)

**Current external_data table:**
- Daily data since 2020 = ~2000 rows per series
- All series (FIX, Brent, Gas) = ~6000 total rows
- Recharts handles this comfortably (tested with PostgREST pagination)

**No optimization needed** for current data volume.

---

## Confidence Assessment

| Component | Confidence | Source |
|-----------|------------|--------|
| Railway deployment config | **HIGH** | Official Railway Next.js guide + Next.js deployment docs verified March 2026 |
| Standalone output mode | **HIGH** | Next.js official documentation, Railway guide, production examples |
| Health check setup | **HIGH** | Railway healthcheck reference docs |
| Environment variables | **HIGH** | Railway variables reference + Next.js env guide |
| Recharts time series | **HIGH** | Recharts 3.8.0 release notes (March 6, 2026), existing project usage validated in phases 5-10 |
| date-fns integration | **HIGH** | Already used in project (4.1.0), Recharts tickFormatter pattern verified |
| Railpack build system | **MEDIUM** | Recently launched (March 2026), documentation available but newer than Nixpacks |

**Overall confidence:** HIGH — All components verified with official documentation current as of March 2026.

---

## Sources

### Official Documentation
- [Next.js Deployment Guide](https://nextjs.org/docs/app/getting-started/deploying)
- [Railway Next.js Guide](https://docs.railway.com/guides/nextjs)
- [Railway Healthchecks Reference](https://docs.railway.com/reference/healthchecks)
- [Railway Variables Reference](https://docs.railway.com/reference/variables)
- [Next.js Environment Variables](https://nextjs.org/docs/pages/guides/environment-variables)

### Version Information
- [Recharts 3.8.0 Release](https://github.com/recharts/recharts/releases) (March 6, 2026)
- [Next.js 15 Releases](https://github.com/vercel/next.js/releases)
- [Railpack vs Nixpacks 2026](https://www.bitdoze.com/nixpacks-vs-railpack/)

### Implementation Patterns
- [Recharts Time Series Issue #956](https://github.com/recharts/recharts/issues/956)
- [PostHog Recharts Tutorial](https://posthog.com/tutorials/recharts)
- [Railway Next.js Template](https://github.com/nextjs/deploy-railway)

---

## Installation Commands

**NO new packages to install.** All required dependencies already in `package.json`:

```bash
# Already installed (verified in package.json):
# - next@15.1.6
# - recharts@3.8.0
# - date-fns@4.1.0
# - @supabase/supabase-js@2.99.1
# - @supabase/ssr@0.9.0

# Only configuration file changes needed (see above)
```

**Next steps:** Apply configuration changes → Deploy to Railway.
