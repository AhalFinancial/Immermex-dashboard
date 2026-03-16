# Technology Stack Research

**Project:** Immermex Financial Dashboard
**Domain:** Financial dashboard with Excel upload pipeline
**Researched:** 2026-03-15
**Confidence:** HIGH

## Recommended Stack

### Core Framework

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Next.js | 15.x | Full-stack React framework | Server-first rendering, built-in API routes via Server Actions, automatic code splitting, optimal for dashboards with SSR needs. App Router (stable) provides layouts, streaming, and edge-ready patterns. |
| React | 19.x | UI library | Required by Next.js 15. Concurrent features enable streaming and suspense for async data loading. |
| TypeScript | 5.x | Type safety | Standard for Next.js in 2026. Improves maintainability, refactoring confidence, and catches errors at compile time. Critical for financial applications with complex data transformations. |

**Confidence:** HIGH — Official Next.js docs, current as of March 2026.

### Database & Backend

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Supabase | Client 2.99.x | Backend-as-a-Service | PostgreSQL database, file storage, built-in auth. JS client provides real-time subscriptions, RPC functions, and storage APIs. Eliminates need for separate file server and database setup. |
| PostgreSQL | (via Supabase) | Relational database | Strong for financial data (ACID compliance), supports complex queries for aggregations, handles 26k+ row datasets efficiently with proper indexing. |

**Confidence:** HIGH — Supabase client 2.99.1 published March 2026 (verified via npm registry).

### Hosting & Infrastructure

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Railway | Latest | Deployment platform | Auto-detects Next.js, handles environment variables, provisions PostgreSQL (if needed), simple Git-based deployments. Supports both static and dynamic routes without additional configuration. |

**Confidence:** HIGH — Railway Next.js deployment docs, current as of 2026.

### Data Visualization

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Recharts | 3.8.x | React charting library | Built on D3.js, declarative API, responsive containers, supports all common financial chart types (bar, line, area, pie). Requires `"use client"` directive (client-side only). Published March 2026. |

**Confidence:** HIGH — npm registry, version 3.8.0 published 5 days ago.

## Supporting Libraries

### Excel & CSV Parsing

| Library | Version | Purpose | When to Use | Confidence |
|---------|---------|---------|-------------|------------|
| xlsx (SheetJS) | 0.19.x (from CDN) | Parse Excel files (.xlsx) | Standard Excel uploads. Use `dense: true` option for files >10MB. V8 limit: ~50M numeric cells (~512MB strings). **Note:** npm version (0.18.5) is outdated; use CDN version from https://cdn.sheetjs.com | HIGH |
| papaparse | 5.x | Parse CSV files | Chart of accounts seed file. Fast, RFC 4180 compliant, supports streaming for large files. | MEDIUM |

**Important:** SheetJS stopped publishing to npm after 0.18.5. For versions 0.18.6+, install from SheetJS CDN:
```bash
npm install https://cdn.sheetjs.com/xlsx-0.19.3/xlsx-0.19.3.tgz
```

For 26k+ row Excel files, use:
```typescript
const workbook = XLSX.readFile(file, { dense: true });
```

**Alternative consideration:** ExcelJS for streaming reads if memory issues arise, but SheetJS with dense mode is standard.

### Form Handling & Validation

| Library | Version | Purpose | When to Use | Confidence |
|---------|---------|---------|-------------|------------|
| react-hook-form | 7.x (8.x beta) | Form state management | Budget upload form, scenario selector. Minimal re-renders, uncontrolled components, works with Server Actions. | HIGH |
| zod | 4.x | Schema validation | Client + server validation. Type-safe schemas, runtime validation, integrates with react-hook-form via @hookform/resolvers. | HIGH |
| @hookform/resolvers | 5.x | Bridge RHF + Zod | Required for react-hook-form + zod integration. | HIGH |

**Pattern:** Define Zod schema once, infer TypeScript types, validate on both client (react-hook-form) and server (Server Actions).

```typescript
const budgetSchema = z.object({
  scenario: z.enum(['Base', 'Optimista', 'Pesimista']),
  file: z.instanceof(File).refine(f => f.size <= 50_000_000, 'Max 50MB')
});

type BudgetInput = z.infer<typeof budgetSchema>;
```

### Date Utilities

| Library | Version | Purpose | When to Use | Confidence |
|---------|---------|---------|-------------|------------|
| date-fns | 4.x | Date manipulation | Format FIX exchange rate dates, period grouping (monthly), date comparisons. v4.0 adds first-class timezone support. Tree-shakeable, smaller than moment.js. | HIGH |

**Why date-fns over dayjs:** date-fns v4.0 (March 2026) with timezone support, better tree-shaking (22.2MB unpacked but only imports what you use), comprehensive API for financial reporting (period grouping, range calculations).

### Styling

| Library | Version | Purpose | When to Use | Confidence |
|---------|---------|---------|-------------|------------|
| Tailwind CSS | 4.x | Utility-first CSS | Dashboard layout, responsive design. v4 has own bundler (no PostCSS), sub-100ms rebuilds. Standard for Next.js dashboards in 2026. | HIGH |
| clsx / classnames | Latest | Conditional classes | Combine Tailwind utilities dynamically (e.g., chart color states). | MEDIUM |

**Pattern:** Use Tailwind v4 with Next.js 15 built-in support. No PostCSS config needed.

### API Integration

| Library | Version | Purpose | When to Use | Confidence |
|---------|---------|---------|-------------|------------|
| Native fetch | Built-in | HTTP requests | Banxico API calls. Use in Server Components/Actions for automatic caching. Next.js extends fetch with `next: { revalidate }` option. | HIGH |

**Why fetch over axios:** Next.js App Router caching/revalidation is wired to native fetch. Axios opts out of these optimizations. For Server Actions, fetch is standard.

```typescript
// Server Action or RSC
const response = await fetch('https://banxico.api.example', {
  next: { revalidate: 3600 } // ISR: 1 hour
});
```

### Development Tools

| Tool | Purpose | When to Use | Confidence |
|------|---------|-------------|------------|
| ESLint | Linting | Next.js includes ESLint config. Extend with `eslint-config-next`. | HIGH |
| Prettier | Code formatting | Consistent formatting. Use with `prettier-plugin-tailwindcss` for class sorting. | HIGH |
| Vitest | Unit testing | Test utility functions (Excel parsing, data transformations). Faster than Jest (2s cold start vs 12s). Official Next.js support. | HIGH |
| React Testing Library | Component testing | Test client components. Works with Vitest. **Note:** Async Server Components not yet testable; use E2E for those. | MEDIUM |
| Playwright | E2E testing | Test upload flow, dashboard interactions. Recommended for Server Component testing. | MEDIUM |

**Testing recommendation:** Vitest over Jest for new projects in 2026. Vitest: 2s cold start, 80ms hot reload. Jest: 12s cold start, 4s hot reload.

## Installation

```bash
# Core framework
npm install next@latest react@latest react-dom@latest

# Supabase client
npm install @supabase/supabase-js

# Charts
npm install recharts

# Excel/CSV parsing
npm install https://cdn.sheetjs.com/xlsx-0.19.3/xlsx-0.19.3.tgz
npm install papaparse

# Form handling
npm install react-hook-form zod @hookform/resolvers

# Date utilities
npm install date-fns

# Styling
npm install tailwindcss postcss autoprefixer
npm install clsx

# Dev dependencies
npm install -D typescript @types/node @types/react @types/react-dom
npm install -D eslint eslint-config-next
npm install -D prettier prettier-plugin-tailwindcss
npm install -D vitest @vitejs/plugin-react jsdom
npm install -D @testing-library/react @testing-library/jest-dom
npm install -D @playwright/test
npm install -D @types/papaparse
```

## Alternatives Considered

| Category | Recommended | Alternative | Why Not Alternative |
|----------|-------------|-------------|---------------------|
| Excel parsing | xlsx (SheetJS) | ExcelJS | SheetJS has better docs, wider adoption, faster for read-only use. ExcelJS better for streaming writes (not needed here). |
| Charts | Recharts | Chart.js / Victory / Nivo | Recharts has best React integration, declarative API. Chart.js requires wrapper. Nivo heavier bundle. Victory less maintained. |
| Form validation | Zod | Yup / Joi | Zod is TypeScript-first (inference), smaller bundle, better DX in 2026. Yup older, Joi Node.js focused. |
| Date library | date-fns | dayjs / moment.js | date-fns v4 has timezone support, tree-shakeable. dayjs smaller (670kb) but less comprehensive. moment.js deprecated. |
| CSS framework | Tailwind CSS | CSS Modules / styled-components | Tailwind standard for dashboards, no runtime cost. CSS-in-JS (styled-components) runtime overhead. CSS Modules verbose for rapid prototyping. |
| Hosting | Railway | Vercel / Netlify | Railway easier for Supabase integration, handles env vars well. Vercel excellent but not required for this stack. Netlify weaker for dynamic routes. |
| Testing | Vitest | Jest | Vitest faster (80ms hot reload vs 4s), better Vite integration, modern API. Jest still viable but slower. |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| xlsx npm version (0.18.5) | Outdated (4 years old). SheetJS stopped publishing to npm. | Install from SheetJS CDN: `https://cdn.sheetjs.com/xlsx-0.19.3/xlsx-0.19.3.tgz` |
| Axios in Server Components | Opts out of Next.js fetch caching/revalidation. | Native fetch with `next: { revalidate }` |
| moment.js | Deprecated, large bundle size, mutable API. | date-fns v4 or dayjs |
| Next.js Pages Router | Older architecture. App Router is stable and standard in 2026. | Next.js App Router |
| getServerSideProps / getStaticProps | Pages Router APIs. Replaced in App Router. | Server Components, `fetch` with revalidate, or route segment config |
| CSS-in-JS (emotion/styled-components) | Runtime cost, SSR complexity, slower than static CSS. | Tailwind CSS v4 |
| Client-side file processing for large files | 26k+ rows will block UI thread. | Process in Server Action or API route with streaming |
| Jest for new projects | Slower than Vitest (12s vs 2s cold start). | Vitest |

## Stack Patterns by Use Case

### Idempotent Excel Upload with Versioning

**Pattern:**
1. Client: react-hook-form + zod validation (file type, size)
2. Client: Upload to Supabase Storage via signed URL (avoid Server Action 1MB body limit)
3. Server Action: Triggered after upload, parse with SheetJS `dense: true`
4. Server Action: Upsert to Supabase with version number, timestamp
5. Server Action: Revalidate dashboard page cache

**Why:** Keeps file data out of Server Action body, processes parsing server-side to avoid blocking UI.

### Banxico API Integration

**Pattern:**
1. Server Component: Fetch FIX rates with `fetch(url, { next: { revalidate: 86400 } })` (24hr cache)
2. Display in dashboard without client state
3. Manual refresh button triggers Server Action to revalidate

**Why:** ISR caches external API calls, reduces Banxico API load, faster page loads.

### Chart Rendering with Large Datasets

**Pattern:**
1. Server Component: Fetch data from Supabase, aggregate/filter server-side
2. Pass aggregated data (not raw 26k rows) to client component
3. Client Component: `"use client"` + Recharts with ResponsiveContainer

**Why:** Recharts requires DOM (client-only), but data prep happens server-side to reduce client bundle.

## Version Compatibility

| Package | Compatible With | Notes |
|---------|-----------------|-------|
| Next.js 15.x | React 19.x | Required. Next.js 15 needs React 19. |
| Recharts 3.x | React 18+ | Works with React 19. Requires `"use client"`. |
| react-hook-form 7.x | React 18+ | v8 in beta (as of Jan 2026), stick with v7 for stability. |
| Supabase client 2.x | Next.js 15 | Create client with `createClientComponentClient` for client components, `createServerComponentClient` for server. |
| Tailwind CSS 4.x | Next.js 15 | Built-in support, no PostCSS config needed. |
| Vitest | Next.js 15 | Official support added. Use `@vitejs/plugin-react`. |
| xlsx (SheetJS) 0.19.x | Node.js 18+ | CDN version, not npm. Works in Next.js API routes and Server Actions. |

## Railway Deployment Considerations

### Environment Variables

Railway auto-detects `.env` files from GitHub. For `NEXT_PUBLIC_*` variables:
- **Important:** `NEXT_PUBLIC_` vars are inlined at **BUILD TIME**, not runtime
- Ensure they're available in Railway's build step

### Build Configuration

Railway auto-runs `npm run build && npm start`. No custom config needed for standard Next.js.

### File Upload Size Limits

- Next.js Server Action body limit: **1MB default**
- Workaround: Use Supabase Storage signed upload URLs (recommended for files >5MB)
- Supabase Storage limit: **50MB** (use TUS Resumable Upload for >6MB)

**Pattern for large files:**
```typescript
// Client: Get signed upload URL from Server Action
const { signedUrl } = await getUploadUrl();
// Client: Upload directly to Supabase Storage
await fetch(signedUrl, { method: 'PUT', body: file });
// Client: Trigger Server Action to process uploaded file
await processUploadedFile(fileId);
```

## Sources

### High Confidence (Official Docs, npm Registry, Context7)
- [Next.js 15 App Router Documentation](https://nextjs.org/docs/app) — App Router patterns, Server Actions, routing
- [Supabase JavaScript Client npm](https://www.npmjs.com/package/@supabase/supabase-js) — Version 2.99.x verified
- [Recharts npm](https://www.npmjs.com/package/recharts) — Version 3.8.0 verified March 2026
- [date-fns v4.0 Release](https://blog.date-fns.org/v40-with-time-zone-support/) — Timezone support announcement
- [SheetJS CDN Migration](https://cdn.sheetjs.com/xlsx/) — npm deprecation, CDN versions
- [Railway Next.js Deployment](https://railway.com/deploy/nextjs) — Official Railway docs
- [Next.js TypeScript Configuration](https://nextjs.org/docs/app/api-reference/config/typescript) — Official TypeScript guide
- [Tailwind CSS v4 Migration](https://www.digitalapplied.com/blog/tailwind-css-v4-2026-migration-best-practices) — v4 features, performance

### Medium Confidence (WebSearch + Official Source Verification)
- [Next.js File Upload Best Practices 2026](https://www.pronextjs.dev/next-js-file-uploads-server-side-solutions) — Server Action patterns, signed URLs
- [Supabase Storage Guide](https://supalaunch.com/blog/file-upload-nextjs-supabase) — Large file handling, TUS uploads
- [React Hook Form + Zod Guide 2026](https://dev.to/marufrahmanlive/react-hook-form-with-zod-complete-guide-for-2026-1em1) — Integration patterns
- [Next.js App Router Patterns 2026](https://dev.to/teguh_coding/nextjs-app-router-the-patterns-that-actually-matter-in-2026-146) — Server Components, caching strategies
- [Vitest vs Jest 2026](https://howtotestfrontend.com/resources/vitest-vs-jest-which-to-pick) — Performance comparison
- [Recharts Next.js Integration](https://app-generator.dev/docs/technologies/nextjs/integrate-recharts.html) — Client-side requirements
- [papaparse Documentation](https://www.papaparse.com/) — CSV parsing features

### Low Confidence (WebSearch Only — Verify Before Use)
- None flagged. All recommendations cross-referenced with official sources.

---

**Stack research for:** Immermex Financial Dashboard
**Researched:** 2026-03-15
**Researcher:** GSD Project Researcher
**Next step:** Feed into roadmap creation (Phase structure, technology decisions)
