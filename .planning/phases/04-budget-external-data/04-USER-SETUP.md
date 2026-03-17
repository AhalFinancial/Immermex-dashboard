# Phase 4: User Setup Required

**Generated:** 2026-03-16
**Phase:** 04-budget-external-data
**Status:** Partially Complete (migrations applied, Railway deployment pending)

Complete these items for the external data cron service to function. Claude automated everything possible; these items require human access to Railway and Supabase dashboards.

## Environment Variables

Railway cron service requires these environment variables:

| Status | Variable | Source | Add to |
|--------|----------|--------|--------|
| [ ] | `SUPABASE_URL` | Supabase Dashboard → Settings → API → Project URL | Railway cron service env vars |
| [ ] | `SUPABASE_SERVICE_ROLE_KEY` | Supabase Dashboard → Settings → API → service_role key | Railway cron service env vars |
| [x] | `BANXICO_TOKEN` | Already known: `1ddf0e1c23f3506d0b26c6bdebd6c52b9aa843d83372fedd3c9b1296f7f2c65f` | Railway cron service env vars |
| [x] | `FRED_API_KEY` | Already known: `66d3667f047fdeda505ce0020edf7bfc` | Railway cron service env vars |

## Database Migrations

Supabase migrations for external data tables:

| Status | Migration | Action |
|--------|-----------|--------|
| [x] | `00007_create_budget_tables.sql` | Applied via Supabase Dashboard SQL Editor |
| [x] | `00008_create_external_data_tables.sql` | Applied via Supabase Dashboard SQL Editor |

**Note:** User has already applied these migrations during checkpoint verification.

## Dashboard Configuration

### Railway Cron Service Setup

- [ ] **Create new cron service in Railway project**
  - Location: Railway Dashboard → Project → New Service → Select "Cron" type
  - Notes: This creates a separate service from the main Next.js app

- [ ] **Configure service root directory**
  - Location: Railway Dashboard → Service Settings → Root Directory
  - Set to: `railway-cron/`
  - Notes: Points Railway to the cron service directory

- [ ] **Set cron schedule**
  - Location: Railway Dashboard → Service Settings → Cron Schedule
  - Set to: `0 12 * * 1-5`
  - Notes: Runs at noon UTC, Monday through Friday (weekdays only)

- [ ] **Set start command**
  - Location: Railway Dashboard → Service Settings → Start Command
  - Set to: `npm run build && npm run run`
  - Notes: Compiles TypeScript and runs the compiled output

- [ ] **Add environment variables**
  - Location: Railway Dashboard → Service Settings → Variables
  - Add all 4 variables from the Environment Variables table above
  - Notes: Paste exact values from Supabase dashboard and provided API keys

## Initial Data Backfill

After deploying the cron service, run a one-time backfill to load 3 years of historical data:

- [ ] **Trigger backfill**
  - Location: Railway Dashboard → Cron Service → Manual Run
  - Add temporary env var: `BACKFILL=true`
  - Notes: This fetches 3 years of data instead of the default 7 days
  - Remove `BACKFILL=true` after first successful run

## Verification

After completing setup:

```bash
# Check that cron service deployed successfully
# Visit Railway Dashboard → Cron Service → Deployments
# Latest deployment should show "Success"

# Verify data was inserted into Supabase
# Run this query in Supabase SQL Editor:
SELECT series_id, COUNT(*) as count, MAX(date) as latest_date
FROM external_data
GROUP BY series_id;

# Expected results:
# - BANXICO_FIX_USDMXN: ~750 rows (3 years of weekday data)
# - DCOILBRENTEU: ~1095 rows (3 years of daily data)
# - DHHNGSP: ~1095 rows (3 years of daily data)

# Test the API route
curl http://localhost:3000/api/external-data

# Expected: JSON with fix_rate, brent_price, gas_price values
```

Expected results:
- Railway cron service shows "Success" status
- Supabase external_data table has ~3000 rows across 3 series
- API route returns populated JSON with latest values
- Navbar indicators display values (FIX, Brent, Gas)

## Local Development Notes

For local testing of the cron script:

```bash
# Copy env vars to railway-cron/.env
cd railway-cron
cp .env.example .env
# Edit .env with actual Supabase credentials

# Install dependencies
npm install

# Run the script locally
npm run start

# Check output for successful data fetch and upsert
# Expected: "Upserted N data points successfully"
```

---

**Once all items complete:** Mark status as "Complete" at top of file.
