# Feature Landscape

**Domain:** Production deployment and macroeconomic trend visualization for financial dashboards
**Researched:** 2026-03-22
**Milestone:** v1.1 Production & Macro Trends

## Table Stakes

Features users expect. Missing = product feels incomplete.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Public URL deployment | Users need accessible URL, not localhost | Low | Railway auto-generates domains, must explicitly enable in Networking settings |
| Environment variables in production | Secure credential storage, separate dev/prod config | Low | Railway supports service-scoped, shared, and sealed variables; must deploy staged changes |
| HTTPS by default | Security baseline for production apps | Low | Railway provides automatic HTTPS on generated domains |
| Health check endpoint | Platform monitoring, uptime verification | Low | `/api/health` returning 200 OK; Railway can use for container health checks |
| Build success verification | Prevent broken deployments | Low | `next build` locally before push; Railway logs show build errors |
| Error logging | Production debugging | Medium | Next.js built-in error handling; integrate Sentry/LogRocket for production |
| Environment separation | Prevent test changes affecting production | Low | Railway supports production + staging environments with branch-based auto-deploy |
| Historical trend lines | Macro indicators are time-series by nature | Medium | Recharts LineChart with multiple Line components for FIX, Brent, Gas series |
| Date range selection | Users want to zoom into periods | Medium | Filter macro data by date range; common pattern: last 30/90/365 days or custom |
| Axis labeling for trends | Clarity on what's being shown | Low | X-axis: dates, Y-axis: exchange rate (MXN/USD) or commodity price (USD/barrel) |
| Legend for multiple series | Distinguish FIX vs Brent vs Gas | Low | Recharts built-in Legend component; color-code each series |
| Responsive chart sizing | Dashboard must work on different screens | Medium | Recharts ResponsiveContainer; existing app likely has patterns |
| Print-friendly charts | /report page must print cleanly | Medium | CSS @media print rules; simplify layout, control page breaks, hide nav/interactive elements |

## Differentiators

Features that set product apart. Not expected, but valued.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Dual-axis charts for correlation | Show FIX + commodity on same chart with separate Y-axes | Medium | Recharts supports multiple Y-axes; visualize USD/MXN vs Brent/Gas correlation |
| Contextual annotations on charts | Mark key events (policy changes, market shocks) | Medium | Custom dots/labels on LineChart at specific dates; helps explain macro movements |
| Staging environment with PR previews | Test changes before production | Low | Railway PR environments auto-create/delete; toggle in project settings |
| Cron-based data refresh indicator | Show "Last updated: X hours ago" for external data | Low | Query external_data table max date; display in navbar or trend section |
| Macro overlay on business metrics | Overlay FIX rate on sales chart to show correlation | High | Dual-axis chart showing monthly sales vs average FIX rate for that month |
| Export trend data to CSV | Users want raw macro data for analysis | Low | Button to download filtered external_data as CSV; standard export pattern |
| Comparison to budget exchange rate | Show budget FIX assumption vs actual | Medium | Budget likely has FIX assumption; plot as horizontal line or comparison series |
| Automatic outlier detection | Flag unusual macro movements | Medium | Statistical threshold (±2σ) on macro data; visual indicator or tooltip |
| Rolling average overlay | Smooth out noise in volatile data | Low | Calculate 7-day or 30-day moving average; additional Line series in Recharts |
| Sealed environment variables | Hide Supabase/API keys in Railway UI | Low | Railway sealed variables feature; prevents accidental exposure in logs/UI |

## Anti-Features

Features to explicitly NOT build.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| Manual API data entry | Already have cron service fetching Banxico/FRED | Continue using Railway cron service; no manual input needed |
| Real-time macro updates | Data is daily; websockets unnecessary | Cron runs daily; show last update timestamp instead |
| Custom macro data sources | Banxico (FIX) and FRED (commodities) are authoritative | Stick to official sources; avoid third-party aggregators |
| Client-side API calls to Banxico/FRED | Exposes tokens; rate limiting issues | Keep cron service server-side; serve from external_data table |
| Multiple deployment platforms | Increases complexity, cost | Railway only; avoid Vercel/Netlify/AWS parallel deployments |
| Complex auth with roles | Single user, no multi-tenancy needed | Basic password protection or Railway access control if needed |
| Interactive forecast/prediction | Budget is the forecast; no ML needed | Show budget vs actual comparison instead |
| Mobile-specific app | Web-first, responsive sufficient | CSS media queries for mobile; no native app |
| Version rollback UI | Railway CLI handles rollback if needed | Use Railway dashboard redeploy or CLI; no custom UI |
| Infrastructure monitoring dashboard | Railway provides metrics | Use Railway's built-in metrics; no custom Grafana/Prometheus |

## Feature Dependencies

```
Public URL deployment → Environment variables (must configure before deploy)
Environment variables → Sealed variables (optional security enhancement)
Public URL → Health check endpoint (recommended for monitoring)
Historical trend lines → external_data table (already exists from cron service)
Date range selection → Historical trend lines (filters the data)
Dual-axis charts → Historical trend lines (enhancement of base chart)
Macro overlay on business metrics → Historical trend lines + Existing business charts
Print-friendly charts → All chart components (applies CSS to existing charts)
Staging environment → Environment variables (separate staging vars from production)
Cron refresh indicator → external_data table (queries last_updated timestamp)
```

## MVP Recommendation

### Phase 1: Production Deployment (Table Stakes)
1. Configure `output: "standalone"` in next.config
2. Set up Railway environment variables (Supabase URL, keys, Banxico/FRED tokens)
3. Deploy to Railway production environment
4. Generate public domain
5. Add `/api/health` endpoint
6. Test deployment with real data

### Phase 2: Basic Macro Trends (Table Stakes)
1. Create macro trends page/section
2. Query external_data table (FIX USD/MXN, Brent, Gas)
3. Implement LineChart with multiple series (Recharts)
4. Add date range filter (last 30/90/365 days)
5. Add legend and axis labels
6. Integrate into main dashboard navigation

### Phase 3: Print Support (Table Stakes)
1. Add `@media print` CSS rules
2. Hide navigation, interactive elements
3. Control page breaks for /report page
4. Test print preview in Chrome/Firefox DevTools
5. Ensure charts render correctly in print mode

### Defer to v1.2:
- **Dual-axis charts**: Core functionality doesn't require correlation visualization
- **Contextual annotations**: Nice-to-have, not critical for initial release
- **PR environments**: Useful but can enable later after production stable
- **Macro overlay on business metrics**: Complex integration, validate need first
- **Staging environment**: Start with production-only, add staging when team grows

## Complexity Analysis

| Feature | Complexity | Rationale |
|---------|-----------|-----------|
| Railway deployment | Low | Railway auto-detects Next.js; minimal config needed |
| Environment variables | Low | Railway UI straightforward; follow docs pattern |
| Health check endpoint | Low | Simple API route returning JSON status |
| Historical trend lines | Medium | Recharts setup; data already in DB, need query + formatting |
| Date range filtering | Medium | State management + data filtering logic |
| Print CSS | Medium | Testing across browsers; page break control is suggestions not guarantees |
| Dual-axis charts | Medium | Recharts supports but requires careful scale management |
| Macro overlay | High | Requires aligning business metric dates with macro dates, dual-axis, complex UX |

## Infrastructure Dependencies

### Existing (Already Built)
- external_data table with Banxico FIX and FRED Brent/Gas data
- Railway cron service fetching data daily
- Navbar showing latest exchange rate and commodity prices
- Supabase connection and environment variables (in local dev)
- /report page structure for printable output
- Recharts already used in existing dashboard charts

### New (Required for Features)
- Railway production environment with domain
- Railway environment variables for production (Supabase credentials)
- `/api/health` endpoint for deployment verification
- Macro trends chart component (new page or section)
- Print CSS media queries

### Optional (Differentiators)
- Railway staging environment
- Railway PR environments toggle
- Sealed variables for API tokens
- CSV export utility for macro data

## Performance Considerations

| Concern | Recommendation | Implementation |
|---------|---------------|----------------|
| Large time series datasets | Limit data points or use aggregation | Default to last 365 days; allow custom range but warn if >2 years |
| Chart rendering performance | Limit series and optimize Recharts | Max 3-4 series per chart; use ResponsiveContainer wisely |
| Initial page load | Code-splitting for macro trends | Lazy-load macro chart component if on separate page |
| Print performance | Optimize print CSS | Hide non-essential elements; simplify charts for print mode |
| External data freshness | Cache and show last update | Query external_data once, cache in component; display last_updated timestamp |

## Railway-Specific Best Practices

### Configuration
- Use `output: "standalone"` in next.config for self-hosted deployment
- Update package.json start script: `"start": "node .next/standalone/server.js"`
- Railway uses Nixpacks for zero-config build detection

### Environment Variables
- Add/update/remove variables creates staged changes—must click Deploy button
- Service restart required for runtime variable changes
- Variables used in build (NEXT_PUBLIC_) require redeploy, not just restart
- Avoid committing .env files; Railway variables take precedence
- Use sealed variables for sensitive tokens (Supabase, Banxico, FRED)

### Deployment Workflow
- Run `next build` locally before pushing to catch errors early
- Check Railway logs via "View logs" after deployment
- Generate domain explicitly in Networking settings (not automatic)
- Consider PR environments for testing (toggle in project settings)

### Common Pitfalls to Avoid
- NEXT_PUBLIC_ variables inlined at build time, not runtime
- PORT variable must expand properly (not literal "$PORT")
- Local .env files can interfere—ensure .gitignore includes them
- Dockerfile ARG vs ENV for build-time vs runtime variables
- Service not publicly accessible until domain generated

## Print Optimization Patterns

### CSS Media Query Structure
```css
@media print {
  /* Hide non-essential elements */
  nav, aside, .interactive-controls { display: none; }

  /* Optimize layout */
  body { margin: 0; padding: 0; }
  .dashboard-section { page-break-inside: avoid; }

  /* Page breaks */
  .section-break { page-break-before: always; }

  /* Chart optimization */
  .chart-container { max-height: 300px; }
}
```

### Testing Print Styles
- Chrome: DevTools > Rendering > Emulate CSS media type > Print
- Firefox: Inspector > Toggle print media simulation
- Test actual print to PDF for final verification

### Best Practices
- Remove navigation, sidebars, footers
- Simplify interactive controls (hidden in print)
- Control page breaks with `break-before`, `break-after`, `break-inside`
- Limit chart heights to fit page boundaries
- Use high contrast colors (print may be B&W)

## Macroeconomic Chart Design Patterns

### Visual Hierarchy
- Most important indicators at top
- Secondary metrics below with drill-down
- Clear time axis (dates) and value axis (currency/commodity)

### Multiple Series Handling
- Limit to 3-4 series per chart (avoid clutter)
- Color-code consistently (FIX = blue, Brent = orange, Gas = green)
- Use legend with clear labels
- Consider separate charts if scales differ significantly

### Dual-Axis Considerations
- Only when comparing correlated but different-scale metrics
- Left Y-axis: primary metric (e.g., USD/MXN)
- Right Y-axis: secondary metric (e.g., USD/barrel)
- Clear axis labels with units
- Avoid if correlation is weak (confuses users)

### Date Range Patterns
- Default: Last 90-180 days (balance detail vs context)
- Presets: 30/90/180/365 days, YTD, custom
- Performance warning if >2 years selected
- Aggregate to weekly/monthly for long ranges

### Contextual Annotations
- Mark significant events (policy changes, market shocks)
- Use custom dots or vertical lines with tooltips
- Don't overuse—only critical events
- Link to explanatory notes if needed

## Sources

### Railway & Next.js Deployment
- [Deploy a Next.js App - Railway Guides](https://docs.railway.com/guides/nextjs)
- [Using Environments - Railway Docs](https://docs.railway.com/guides/environments)
- [Using Variables - Railway Docs](https://docs.railway.com/variables)
- [Next.js Production Checklist](https://nextjs.org/docs/app/guides/production-checklist)
- [Top Mistakes When Deploying Next.js Apps](https://dev.to/kuberns_cloud/top-mistakes-when-deploying-nextjs-apps-170f)
- [App Router pitfalls: common Next.js mistakes](https://imidef.com/en/2026-02-11-app-router-pitfalls)

### Environment Variables & Troubleshooting
- [Environment Variables Not Loading in Railway](https://station.railway.com/questions/environment-variables-not-loading-in-rai-a5e90a5c)
- [Debugging Railway Deployment: PORT Variables](https://medium.com/@tomhag_17/debugging-a-railway-deployment-my-journey-through-port-variables-and-configuration-conflicts-eb49cfb19cb8)

### Health Checks & Monitoring
- [How to Add Health Check Endpoint to Next.js](https://hyperping.com/blog/nextjs-health-check-endpoint)
- [NextJS healthcheck guide - Restack](https://www.restack.io/docs/nextjs-knowledge-nextjs-healthcheck-guide)

### Charts & Visualization
- [Create charts using Recharts - Refine](https://refine.dev/blog/recharts/)
- [Recharts: How to Use it and Build Analytics Dashboards](https://embeddable.com/blog/what-is-recharts)
- [How to use Next.js and Recharts to build information dashboard](https://ably.com/blog/informational-dashboard-with-nextjs-and-recharts)

### Macroeconomic Dashboards
- [Economic Indicators Dashboard - Russell Investments](https://russellinvestments.com/ca/resources/financial-professionals/economic-indicators-dashboard)
- [Macro Dashboard - BlackRock](https://www.blackrock.com/corporate/insights/blackrock-investment-institute/interactive-charts/macro-dashboard)
- [Financial Dashboard Examples - Qlik](https://www.qlik.com/us/dashboard-examples/financial-dashboards)
- [My Ultimate Guide To Finance Dashboard Design Best Practices](https://www.f9finance.com/dashboard-design-best-practices/)

### API Integration
- [Banxico SIE API](https://www.banxico.org.mx/SieAPIRest/service/v1/?locale=en)
- [GitHub - Banxico FIX Rate API](https://github.com/chipi-pay/mid-market-rate)
- [FRED API Documentation](https://fred.stlouisfed.org/docs/api/fred/v2/index.html)
- [Crude Oil Prices: WTI - FRED](https://fred.stlouisfed.org/series/DCOILWTICO/)

### Commodity & Exchange Rate Correlation
- [Commodities Prices - Correlation - Trading Economics](https://tradingeconomics.com/commodities/correlations)
- [How Currencies are Affected by Commodities - OANDA](https://www.oanda.com/us-en/trade-tap-blog/asset-classes/forex/commodity-currencies-guide-for-forex-traders/)

### Print Styling
- [How to Create Printer-friendly Pages with CSS](https://www.sitepoint.com/css-printer-friendly-pages/)
- [CSS for Print: Designing Web Content for Physical Output](https://blog.openreplay.com/css-for-print--designing-web-content-for-physical-output/)
- [Printing with CSS and Media Queries](https://developers.hp.com/print-developers/doc/printing-css-and-media-queries)
- [Advanced CSS Printing - Using CSS Page Breaks](https://davidwalsh.name/css-page-breaks)

### Performance
- [Top Financial Data Visualization Techniques for 2025](https://chartswatcher.com/pages/blog/top-financial-data-visualization-techniques-for-2025)
- [Data Visualization in Finance - Somco Software](https://somcosoftware.com/en/blog/data-visualization-in-finance-clarity-speed-and-insight-for-financial-applications)

---
*Feature research for: Immermex v1.1 Production & Macro Trends*
*Researched: 2026-03-22*
*Confidence: HIGH (verified with Railway official docs, Next.js production checklist, 2026 sources)*
