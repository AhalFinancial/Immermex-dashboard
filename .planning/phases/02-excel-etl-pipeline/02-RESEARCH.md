# Phase 2: Excel ETL Pipeline - Research

**Researched:** 2026-03-15
**Domain:** Excel file parsing, validation, and database loading for Next.js 15 + Supabase + TypeScript
**Confidence:** HIGH

## Summary

Phase 2 implements a complete ETL (Extract, Transform, Load) pipeline for processing monthly Excel templates (4 sheets: Balanza, Ventas, Inv Planta, Inv Fiscal) and loading validated data into Supabase PostgreSQL tables with version tracking. The research confirms that the modern TypeScript ecosystem provides robust, battle-tested solutions for:

1. **Excel parsing** using SheetJS (xlsx) — the industry standard with TypeScript support
2. **File upload UI** using react-dropzone + shadcn/ui for drag-and-drop with fallback
3. **Schema validation** using Zod for type-safe file and data validation
4. **Transactional loading** using Supabase RPC functions (PostgreSQL stored procedures) for all-or-nothing commits
5. **Server-side processing** using Next.js 15 Server Actions for secure file handling
6. **Progressive feedback** using React Suspense and streaming for responsive UX

The standard architecture processes files server-side via Next.js Server Actions, validates both structure (headers, sheets) and content (data types, required fields) using Zod schemas, parses Excel using SheetJS, and loads data transactionally via PostgreSQL RPC functions to ensure atomic batch commits with automatic rollback on any validation failure.

**Primary recommendation:** Use SheetJS xlsx (installed via tarball, not npm registry due to stale version), react-dropzone for file upload UI, Zod for validation schemas, Next.js Server Actions for file processing, PostgreSQL RPC functions (via Supabase .rpc()) for transactional batch inserts, and React Suspense boundaries for progressive loading states.

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Upload experience:**
- Drag-and-drop zone with a fallback "browse" button inside it — covers both preferences
- System auto-detects the period (month/year) from the file and shows it for user confirmation before loading
- After successful upload, show a summary card with row counts per sheet and a link to upload history
- Stay on the upload page after success (summary card appears in-place)

**Validation & errors:**
- All-or-nothing: if any sheet fails validation, nothing gets loaded — data stays consistent across all 4 tables
- Strict data type validation: any mismatch (e.g., text in numeric column) is a rejection error — user must fix the Excel
- Errors displayed grouped by sheet tab: "Balanza: 3 errors, Ventas: 1 error" — expandable to see details
- Each error includes row + column reference: "Balanza > Row 15, Column D (Saldo Final): expected number, got text"

**Re-upload & versioning:**
- When uploading for an already-loaded period: show confirmation warning with diff summary (row count comparison per sheet between old and new data)
- On confirm, hard delete old data from fact tables and load new data — no soft delete
- Track version counter per period (e.g., "Jan 2026 v3") — increments on each re-upload

**Upload history:**
- Compact rows: period, upload date, version number, status (completed/failed) — expandable to see row counts and details
- Sorted by period (newest period first), grouped by year
- Show both successful and failed uploads — failed ones include error summary
- Delete action available per row with confirmation dialog: "Delete Jan 2026 data? This removes all loaded rows."

### Claude's Discretion
- Progress feedback approach during file processing (step-by-step vs spinner vs other)
- Exact layout and styling of the upload page, summary card, and history table
- Error message wording and formatting details
- Empty state for upload history (when no uploads exist yet)

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope

</user_constraints>

---

<phase_requirements>
## Phase Requirements

This phase MUST address the following requirements from REQUIREMENTS.md:

| ID | Description | Research Support |
|----|-------------|-----------------|
| DATA-01 | User can upload monthly Excel template (4 sheets: Balanza, Ventas, Inv Planta, Inv Fiscal) via dashboard upload form | react-dropzone + shadcn/ui file upload components provide drag-and-drop UI; Next.js Server Actions handle secure file upload |
| DATA-02 | System validates uploaded Excel (required sheets present, correct headers, valid data types, basic totals check) | Zod schemas validate file structure and data types; SheetJS xlsx parses and validates sheet presence and headers |
| DATA-03 | System parses and loads Excel data into granular Supabase tables (gl_trial_balance, sales_transactions, inventory_plant, inventory_fiscal) | SheetJS xlsx parses all 4 sheets; PostgreSQL RPC functions handle transactional batch inserts into fact tables |
| DATA-04 | System detects upload period and handles re-uploads idempotently (version tracking, active_version flag, no duplicates) | Period detection from filename or sheet data; upload_batches table tracks version counter; re-upload logic deletes old batch and increments version |
| DATA-07 | System displays validation errors with clear, actionable messages when upload fails validation | Zod error formatting provides row/column references; upload_validation_errors table stores detailed error messages; UI displays errors grouped by sheet |

</phase_requirements>

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| xlsx (SheetJS) | 0.18.5+ (via tarball) | Excel file parsing and manipulation | Industry standard for Excel processing in JavaScript; supports .xlsx/.xls formats with full TypeScript support |
| react-dropzone | 15.0.0+ | Drag-and-drop file upload UI | Most popular React drag-and-drop library (8M weekly downloads); HTML5-compliant with accessibility support |
| zod | 3.24+ | Schema validation and type inference | Most popular TypeScript validation library (40M+ weekly downloads); provides runtime validation with static type inference |
| Next.js Server Actions | 15.1.6+ | Server-side file processing | Native Next.js feature for secure server-side mutations; supports FormData handling with configurable size limits |
| @supabase/supabase-js | 2.99.1+ | Database client with RPC support | Official Supabase client; provides type-safe RPC calls to PostgreSQL functions |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| shadcn/ui components | Latest | Pre-built UI components | For consistent styling with Tailwind CSS; file upload blocks available |
| React Suspense | React 19+ | Loading states and streaming | For progressive UI updates during long-running operations |
| useOptimistic | React 19+ | Optimistic UI updates | For immediate feedback before server confirmation (optional for upload) |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| SheetJS xlsx | exceljs | exceljs has better streaming support but xlsx has broader adoption and simpler API for read-only parsing |
| react-dropzone | Custom HTML5 file input | Custom solution requires reinventing drag-drop, accessibility, and file type validation |
| Zod | Yup, Joi | Zod offers better TypeScript integration with type inference; Yup/Joi lack first-class TS support |
| Server Actions | API Routes | Server Actions provide better DX with automatic serialization and built-in form handling |
| PostgreSQL RPC | Client-side inserts | RPC wraps operations in automatic transactions; client-side lacks atomic multi-table commits |

**Installation:**
```bash
# CRITICAL: Do NOT install xlsx from npm registry (stale v0.18.5 from 2022 with CVEs)
# Install from official tarball or scoped package
npm install https://cdn.sheetjs.com/xlsx-latest/xlsx-latest.tgz

# File upload and validation
npm install react-dropzone zod

# Supabase client (already installed from Phase 1)
# npm install @supabase/supabase-js @supabase/ssr

# shadcn/ui components (if not already initialized)
npx shadcn@latest init
npx shadcn@latest add button card dialog
```

**Configuration:**
```typescript
// next.config.js — Increase Server Action body size limit for Excel files
module.exports = {
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb'  // Default is 1MB
    }
  }
}
```

---

## Architecture Patterns

### Recommended Project Structure
```
src/
├── app/
│   ├── upload/
│   │   ├── page.tsx                 # Upload page with drag-drop zone
│   │   ├── actions.ts               # Server Actions for file processing
│   │   └── components/
│   │       ├── FileDropzone.tsx     # react-dropzone wrapper
│   │       ├── UploadSummary.tsx    # Post-upload summary card
│   │       └── UploadHistory.tsx    # History table with delete actions
│   └── layout.tsx
├── lib/
│   ├── excel/
│   │   ├── parser.ts                # SheetJS xlsx parsing logic
│   │   ├── validators.ts            # Zod schemas for each sheet
│   │   └── period-detector.ts       # Auto-detect period from file/data
│   ├── supabase/
│   │   ├── client.ts                # Browser client
│   │   ├── server.ts                # Server client
│   │   └── rpc/
│   │       └── load-batch.ts        # RPC call to load_batch_data()
│   └── types/
│       └── excel.ts                 # TypeScript types for parsed Excel data
supabase/
└── migrations/
    └── 000XX_create_load_batch_rpc.sql  # RPC function for transactional loading
```

### Pattern 1: Server Action File Upload Flow

**What:** Next.js Server Actions handle file upload, validation, parsing, and database loading in a single secure server-side operation.

**When to use:** For all file upload operations requiring server-side processing and database mutations.

**Flow:**
1. Client uploads file via FormData from FileDropzone component
2. Server Action receives File object, validates size/type
3. Parse file to ArrayBuffer and process with SheetJS
4. Validate structure (4 sheets present, headers match expected)
5. Validate content (data types, required fields) with Zod
6. Detect period from filename or data
7. Call Supabase RPC function to load all 4 sheets transactionally
8. Return success with summary or detailed errors

**Example:**
```typescript
// app/upload/actions.ts
'use server'

import * as XLSX from 'xlsx'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { validateBalanzaSheet, validateVentasSheet } from '@/lib/excel/validators'
import { detectPeriod } from '@/lib/excel/period-detector'

export async function uploadExcelFile(formData: FormData) {
  const file = formData.get('file') as File

  // Step 1: Basic file validation
  if (!file || !file.name.endsWith('.xlsx')) {
    return { success: false, error: 'Invalid file format. Please upload .xlsx file.' }
  }

  // Step 2: Parse Excel file
  const arrayBuffer = await file.arrayBuffer()
  const workbook = XLSX.read(arrayBuffer, { type: 'array' })

  // Step 3: Validate required sheets
  const requiredSheets = ['Balanza', 'Ventas', 'Inv Planta', 'Inv Fiscal']
  const missingSheets = requiredSheets.filter(s => !workbook.SheetNames.includes(s))
  if (missingSheets.length > 0) {
    return {
      success: false,
      error: `Missing required sheets: ${missingSheets.join(', ')}`
    }
  }

  // Step 4: Parse and validate each sheet
  const balanzaData = XLSX.utils.sheet_to_json(workbook.Sheets['Balanza'], { header: 1 })
  const balanzaResult = validateBalanzaSheet(balanzaData)

  if (!balanzaResult.success) {
    return {
      success: false,
      errors: balanzaResult.errors  // Grouped by sheet with row/col references
    }
  }

  // Step 5: Detect period
  const period = detectPeriod(file.name, balanzaData)

  // Step 6: Load data via RPC (transactional)
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('load_batch_data', {
    p_batch_key: period.batchKey,  // e.g., '2026-01'
    p_balanza_rows: balanzaResult.data,
    p_ventas_rows: ventasResult.data,
    p_inv_planta_rows: invPlantaResult.data,
    p_inv_fiscal_rows: invFiscalResult.data
  })

  if (error) {
    return { success: false, error: error.message }
  }

  return {
    success: true,
    batch: data,
    summary: {
      period: period.display,  // e.g., 'January 2026'
      rowCounts: {
        balanza: balanzaResult.data.length,
        ventas: ventasResult.data.length,
        invPlanta: invPlantaResult.data.length,
        invFiscal: invFiscalResult.data.length
      }
    }
  }
}
```

### Pattern 2: Zod Schema Validation for Excel Data

**What:** Define Zod schemas that validate both structure and content of parsed Excel data with detailed error messages.

**When to use:** For validating each sheet's data after parsing but before database insertion.

**Example:**
```typescript
// lib/excel/validators.ts
import { z } from 'zod'

// Balanza sheet row schema
const BalanzaRowSchema = z.object({
  cuenta_codigo: z.string().min(1, 'Account code is required'),
  nombre: z.string().min(1, 'Account name is required'),
  saldo_inicial: z.number().finite().or(z.string().transform(val => {
    const num = parseFloat(val)
    if (isNaN(num)) throw new Error('Invalid number')
    return num
  })),
  cargos: z.number().finite().or(z.string().transform(val => parseFloat(val))),
  abonos: z.number().finite().or(z.string().transform(val => parseFloat(val))),
  saldo_final: z.number().finite().or(z.string().transform(val => parseFloat(val))),
})

export function validateBalanzaSheet(rawData: any[][]) {
  const errors: Array<{ row: number; column: string; message: string }> = []
  const validatedRows: any[] = []

  // Skip header row, skip "BORRAR" rows
  const dataRows = rawData.slice(1).filter(row =>
    !row[1]?.toString().toUpperCase().includes('BORRAR')
  )

  dataRows.forEach((row, idx) => {
    const rowData = {
      cuenta_codigo: row[0],
      nombre: row[1],
      saldo_inicial: row[2],
      cargos: row[3],
      abonos: row[4],
      saldo_final: row[5]
    }

    const result = BalanzaRowSchema.safeParse(rowData)

    if (!result.success) {
      result.error.errors.forEach(err => {
        errors.push({
          row: idx + 2,  // +2 accounts for 0-index and header row
          column: err.path.join('.'),
          message: err.message
        })
      })
    } else {
      validatedRows.push(result.data)
    }
  })

  return {
    success: errors.length === 0,
    data: validatedRows,
    errors
  }
}
```

### Pattern 3: PostgreSQL RPC for Transactional Batch Loading

**What:** PostgreSQL stored procedure (RPC function) that handles all 4 table inserts atomically with automatic rollback on any error.

**When to use:** When inserting data into multiple tables that must succeed or fail together (all-or-nothing requirement).

**Example:**
```sql
-- supabase/migrations/000XX_create_load_batch_rpc.sql
CREATE OR REPLACE FUNCTION load_batch_data(
  p_batch_key TEXT,
  p_balanza_rows JSONB,
  p_ventas_rows JSONB,
  p_inv_planta_rows JSONB,
  p_inv_fiscal_rows JSONB
) RETURNS JSONB AS $$
DECLARE
  v_batch_id BIGINT;
  v_period_id BIGINT;
  v_version INTEGER;
  v_existing_batch_id BIGINT;
BEGIN
  -- Parse period from batch_key (e.g., '2026-01')
  SELECT period_id INTO v_period_id
  FROM dim_period
  WHERE year_num = CAST(SPLIT_PART(p_batch_key, '-', 1) AS INTEGER)
    AND period_num = CAST(SPLIT_PART(p_batch_key, '-', 2) AS INTEGER);

  IF v_period_id IS NULL THEN
    RAISE EXCEPTION 'Period not found for batch_key: %', p_batch_key;
  END IF;

  -- Check for existing batch (re-upload scenario)
  SELECT id, version INTO v_existing_batch_id, v_version
  FROM upload_batches
  WHERE batch_key = p_batch_key
  ORDER BY version DESC
  LIMIT 1;

  IF v_existing_batch_id IS NOT NULL THEN
    -- Hard delete old batch data (CASCADE deletes fact table rows)
    DELETE FROM upload_batches WHERE id = v_existing_batch_id;
    v_version := v_version + 1;
  ELSE
    v_version := 1;
  END IF;

  -- Create new batch record
  INSERT INTO upload_batches (batch_key, version, status)
  VALUES (p_batch_key, v_version, 'processing')
  RETURNING id INTO v_batch_id;

  -- Insert gl_trial_balance rows
  INSERT INTO gl_trial_balance (
    batch_id, period_id, cuenta_codigo, nombre,
    saldo_inicial, cargos, abonos, saldo_final
  )
  SELECT
    v_batch_id,
    v_period_id,
    (row->>'cuenta_codigo')::TEXT,
    (row->>'nombre')::TEXT,
    (row->>'saldo_inicial')::NUMERIC(18,2),
    (row->>'cargos')::NUMERIC(18,2),
    (row->>'abonos')::NUMERIC(18,2),
    (row->>'saldo_final')::NUMERIC(18,2)
  FROM jsonb_array_elements(p_balanza_rows) AS row;

  -- Insert sales_transactions rows
  INSERT INTO sales_transactions (
    batch_id, period_id, cliente, ano, mes, codigo,
    kgs, mxn, total, familia
  )
  SELECT
    v_batch_id,
    v_period_id,
    (row->>'cliente')::TEXT,
    (row->>'ano')::INTEGER,
    (row->>'mes')::INTEGER,
    (row->>'codigo')::TEXT,
    (row->>'kgs')::NUMERIC(12,2),
    (row->>'mxn')::NUMERIC(18,2),
    (row->>'total')::NUMERIC(18,2),
    (row->>'familia')::TEXT
  FROM jsonb_array_elements(p_ventas_rows) AS row;

  -- Insert inventory_plant rows
  INSERT INTO inventory_plant (
    batch_id, period_id, codigo, producto,
    existencia, familia, ancho
  )
  SELECT
    v_batch_id,
    v_period_id,
    (row->>'codigo')::TEXT,
    (row->>'producto')::TEXT,
    (row->>'existencia')::NUMERIC(12,2),
    (row->>'familia')::TEXT,
    (row->>'ancho')::TEXT
  FROM jsonb_array_elements(p_inv_planta_rows) AS row;

  -- Insert inventory_fiscal rows
  INSERT INTO inventory_fiscal (
    batch_id, period_id, imi, material,
    existencia, familia, ancho, proveedor
  )
  SELECT
    v_batch_id,
    v_period_id,
    (row->>'imi')::TEXT,
    (row->>'material')::TEXT,
    (row->>'existencia')::NUMERIC(12,2),
    (row->>'familia')::TEXT,
    (row->>'ancho')::TEXT,
    (row->>'proveedor')::TEXT
  FROM jsonb_array_elements(p_inv_fiscal_rows) AS row;

  -- Mark batch as completed
  UPDATE upload_batches
  SET status = 'completed', completed_at = NOW()
  WHERE id = v_batch_id;

  -- Return batch summary
  RETURN jsonb_build_object(
    'batch_id', v_batch_id,
    'batch_key', p_batch_key,
    'version', v_version,
    'period_id', v_period_id
  );

EXCEPTION
  WHEN OTHERS THEN
    -- Automatic rollback on any error
    RAISE EXCEPTION 'Batch loading failed: %', SQLERRM;
END;
$$ LANGUAGE plpgsql;
```

**Key insight:** Every call to a PostgreSQL function via Supabase .rpc() is automatically wrapped in a transaction. Any RAISE EXCEPTION triggers automatic rollback of all changes.

### Pattern 4: Period Detection from File

**What:** Auto-detect period (month/year) from filename or Excel data for user confirmation.

**When to use:** Before loading data to populate batch_key and show confirmation dialog.

**Strategies:**
1. **From filename:** Parse patterns like `Plantilla Reporte Enero 2026.xlsx` or `2026-01.xlsx`
2. **From Balanza data:** Extract from first row or metadata cells
3. **From Ventas data:** Use most recent ano_mes value

**Example:**
```typescript
// lib/excel/period-detector.ts
import { z } from 'zod'

interface Period {
  year: number
  month: number
  batchKey: string      // '2026-01'
  display: string       // 'January 2026'
}

const MONTH_NAMES_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
]

export function detectPeriod(filename: string, balanzaData: any[][]): Period {
  // Strategy 1: Parse filename
  const filenameMatch = filename.match(/(\d{4})-(\d{2})/)
  if (filenameMatch) {
    const year = parseInt(filenameMatch[1])
    const month = parseInt(filenameMatch[2])
    return formatPeriod(year, month)
  }

  // Strategy 2: Parse Spanish month name from filename
  const monthIndex = MONTH_NAMES_ES.findIndex(m =>
    filename.toLowerCase().includes(m.toLowerCase())
  )
  if (monthIndex !== -1) {
    const yearMatch = filename.match(/20\d{2}/)
    if (yearMatch) {
      return formatPeriod(parseInt(yearMatch[0]), monthIndex + 1)
    }
  }

  // Strategy 3: Fallback to current month
  const now = new Date()
  return formatPeriod(now.getFullYear(), now.getMonth() + 1)
}

function formatPeriod(year: number, month: number): Period {
  return {
    year,
    month,
    batchKey: `${year}-${String(month).padStart(2, '0')}`,
    display: `${MONTH_NAMES_ES[month - 1]} ${year}`
  }
}
```

### Pattern 5: Drag-Drop UI with React Dropzone

**What:** User-friendly file upload UI with drag-and-drop zone and browse button fallback.

**When to use:** For the main upload interface component.

**Example:**
```typescript
// app/upload/components/FileDropzone.tsx
'use client'

import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { uploadExcelFile } from '../actions'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

export function FileDropzone() {
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<any>(null)

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return

    setUploading(true)
    const formData = new FormData()
    formData.append('file', acceptedFiles[0])

    const result = await uploadExcelFile(formData)
    setResult(result)
    setUploading(false)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx']
    },
    maxFiles: 1,
    disabled: uploading
  })

  return (
    <div>
      <Card
        {...getRootProps()}
        className={`p-12 border-2 border-dashed cursor-pointer transition-colors ${
          isDragActive ? 'border-primary bg-primary/5' : 'border-muted'
        }`}
      >
        <input {...getInputProps()} />
        <div className="text-center space-y-4">
          {isDragActive ? (
            <p className="text-lg">Drop the Excel file here...</p>
          ) : (
            <>
              <p className="text-lg">Drag & drop your Excel file here</p>
              <p className="text-sm text-muted-foreground">or</p>
              <Button type="button" variant="outline">
                Browse files
              </Button>
            </>
          )}
        </div>
      </Card>

      {uploading && <p className="mt-4">Processing file...</p>}

      {result && (
        <UploadResult result={result} />
      )}
    </div>
  )
}
```

### Anti-Patterns to Avoid

- **Client-side Excel parsing:** Never parse Excel files in the browser — files can be large (26k+ rows) and parsing blocks the UI thread. Always use Server Actions.

- **Multiple database calls instead of RPC:** Don't insert into 4 tables with separate Supabase queries — use a single RPC call for atomic transaction.

- **Storing File objects in state:** Don't store the File object in React state after upload — extract necessary data and discard the file reference immediately.

- **Silent validation failures:** Don't fail validation without showing specific row/column errors — users need actionable feedback to fix their Excel files.

- **Loading entire workbook into memory:** Don't use `sheet_to_json` with no filtering — skip rows marked "BORRAR" and empty rows during parsing.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Excel parsing | Custom XML parser for .xlsx format | SheetJS xlsx library | Excel .xlsx is a complex ZIP archive with XML schemas; xlsx handles all edge cases (formulas, formats, merged cells) |
| File validation | Custom MIME type checking | Zod + react-dropzone accept prop | File validation requires checking magic bytes, not just extension; libraries handle this correctly |
| Drag-and-drop | Custom HTML5 drag events | react-dropzone | Drag-drop requires handling browser quirks, accessibility, keyboard navigation, focus management |
| Database transactions | Multiple try/catch with manual rollback | PostgreSQL stored procedures (RPC) | Manual transaction management is error-prone; PostgreSQL guarantees atomicity automatically |
| Period detection | Regex-only parsing | Structured parser with fallbacks | Month names vary (Enero/enero/ENERO), filename formats vary; need robust multi-strategy detection |
| File size limits | Client-side file.size checks only | Server-side validation + Next.js bodySizeLimit config | Client checks can be bypassed; server must enforce limits |

**Key insight:** Excel parsing and transactional multi-table inserts are deceptively complex domains. SheetJS has handled edge cases for 10+ years; PostgreSQL transactions provide guarantees impossible to replicate manually.

---

## Common Pitfalls

### Pitfall 1: Using Stale xlsx Package from npm Registry

**What goes wrong:** Installing `xlsx` via `npm install xlsx` installs version 0.18.5 from 2022 with known high-severity vulnerabilities.

**Why it happens:** SheetJS stopped publishing to the npm registry at v0.18.5 and now distributes via CDN tarballs and a scoped package.

**How to avoid:**
```bash
# DO THIS — Install from official CDN tarball
npm install https://cdn.sheetjs.com/xlsx-latest/xlsx-latest.tgz

# NOT THIS — Stale package with CVEs
npm install xlsx  # ❌ WRONG
```

**Warning signs:** npm audit warnings about xlsx; version shows 0.18.5; package last updated 2+ years ago.

**Source:** [NPM + SheetJS XLSX in 2026: Safe Installation](https://thelinuxcode.com/npm-sheetjs-xlsx-in-2026-safe-installation-secure-parsing-and-real-world-nodejs-patterns/)

### Pitfall 2: Exceeding Next.js Server Action Body Size Limit

**What goes wrong:** File uploads fail with "Body exceeded 1MB limit" error even though file is under 1MB after base64 encoding.

**Why it happens:** Next.js Server Actions default to 1MB request body limit. Excel files with 26k+ rows easily exceed this.

**How to avoid:**
```typescript
// next.config.js
module.exports = {
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb'  // Adjust based on expected file sizes
    }
  }
}
```

**Warning signs:** Upload works for small files but fails for real templates; error message mentions "1mb limit".

**Source:** [Next.js Server Actions Configuration](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverActions)

### Pitfall 3: Client-Side Transaction Management

**What goes wrong:** Attempting to insert into 4 tables sequentially from the client fails partially — some tables succeed, others fail, leaving inconsistent data.

**Why it happens:** Supabase client (supabase-js) does not support transactions because it's built on PostgREST, which is stateless.

**How to avoid:** Always use PostgreSQL stored procedures (RPC functions) for multi-table operations. Every RPC call is automatically wrapped in a transaction.

**Example:**
```typescript
// ❌ WRONG — Client-side, no transaction
await supabase.from('gl_trial_balance').insert(balanzaRows)
await supabase.from('sales_transactions').insert(ventasRows)
// If this fails, balanza is committed but ventas is not!

// ✅ CORRECT — Single RPC call, automatic transaction
await supabase.rpc('load_batch_data', {
  p_balanza_rows: balanzaRows,
  p_ventas_rows: ventasRows,
  // All succeed or all roll back
})
```

**Warning signs:** Partial data in database after failed uploads; batch records exist but fact tables are incomplete.

**Source:** [Supabase Database Transactions Discussion](https://github.com/orgs/supabase/discussions/3732)

### Pitfall 4: Type Coercion Inconsistencies in Excel Data

**What goes wrong:** Excel numeric cells parsed as strings (e.g., `"123.45"` instead of `123.45`) cause validation errors or database insert failures.

**Why it happens:** SheetJS `sheet_to_json` preserves Excel cell types, but formulas, formatted cells, and text-as-numbers produce inconsistent types.

**How to avoid:** Use Zod transformers to handle both string and number inputs:

```typescript
const AmountSchema = z.number().finite()
  .or(z.string().transform(val => {
    const num = parseFloat(val.replace(/,/g, ''))  // Handle "1,234.56"
    if (isNaN(num)) throw new Error('Invalid number')
    return num
  }))
```

**Warning signs:** Validation errors like "expected number, got string" for cells that look numeric in Excel.

### Pitfall 5: Not Handling Re-Upload Race Conditions

**What goes wrong:** User uploads same period twice quickly; both uploads create separate batches with version 2.

**Why it happens:** Version increment logic reads current version, then inserts new version without locking. Second upload reads same version before first commits.

**How to avoid:** Use row-level locking in RPC function:

```sql
-- Inside load_batch_data RPC
SELECT id, version INTO v_existing_batch_id, v_version
FROM upload_batches
WHERE batch_key = p_batch_key
FOR UPDATE  -- Lock row to prevent concurrent version increments
ORDER BY version DESC
LIMIT 1;
```

**Warning signs:** Duplicate version numbers in upload_batches for same batch_key.

### Pitfall 6: Memory Issues with Large Excel Files

**What goes wrong:** Server runs out of memory when parsing 26k+ row Excel files.

**Why it happens:** SheetJS `sheet_to_json` loads entire sheet into memory as array before filtering.

**How to avoid:** Filter during parsing, not after:

```typescript
// ❌ WRONG — Loads all rows then filters
const allRows = XLSX.utils.sheet_to_json(sheet)
const filtered = allRows.filter(row => !row.nombre?.includes('BORRAR'))

// ✅ BETTER — Filter during iteration
const rows: any[] = []
const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1')
for (let R = range.s.r + 1; R <= range.e.r; ++R) {
  const row = getRowData(sheet, R)
  if (row.nombre?.includes('BORRAR')) continue  // Skip early
  rows.push(row)
}
```

**Warning signs:** Server timeouts or out-of-memory errors on large files.

---

## Code Examples

Verified patterns from official sources and research:

### Example 1: File Upload with Validation Feedback

```typescript
// app/upload/components/FileDropzone.tsx
'use client'

import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { z } from 'zod'

const FileSchema = z.instanceof(File)
  .refine(file => file.size <= 10 * 1024 * 1024, 'File must be less than 10MB')
  .refine(file => file.name.endsWith('.xlsx'), 'File must be .xlsx format')

export function FileDropzone({ onUpload }: { onUpload: (file: File) => Promise<void> }) {
  const [error, setError] = useState<string | null>(null)

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    setError(null)

    if (acceptedFiles.length === 0) return

    const result = FileSchema.safeParse(acceptedFiles[0])
    if (!result.success) {
      setError(result.error.errors[0].message)
      return
    }

    await onUpload(result.data)
  }, [onUpload])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx']
    },
    maxFiles: 1
  })

  return (
    <div>
      <div {...getRootProps()} className="border-2 border-dashed p-8">
        <input {...getInputProps()} />
        {isDragActive ? (
          <p>Drop file here...</p>
        ) : (
          <p>Drag & drop or click to browse</p>
        )}
      </div>
      {error && <p className="text-destructive mt-2">{error}</p>}
    </div>
  )
}
```

**Source:** [Zod File Validation](https://dev.to/drprime01/how-to-validate-a-file-input-with-zod-5739), [react-dropzone docs](https://react-dropzone.js.org/)

### Example 2: Period Confirmation Dialog

```typescript
// app/upload/components/PeriodConfirmation.tsx
'use client'

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

interface PeriodConfirmationProps {
  detectedPeriod: string      // 'January 2026'
  isReupload: boolean
  existingData?: {
    version: number
    rowCounts: Record<string, number>
  }
  newRowCounts: Record<string, number>
  onConfirm: () => void
  onCancel: () => void
}

export function PeriodConfirmation({
  detectedPeriod,
  isReupload,
  existingData,
  newRowCounts,
  onConfirm,
  onCancel
}: PeriodConfirmationProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isReupload ? 'Confirm Re-upload' : 'Confirm Upload'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p>
            <strong>Detected period:</strong> {detectedPeriod}
          </p>

          {isReupload && existingData && (
            <div className="border rounded p-4 space-y-2">
              <p className="font-medium text-destructive">
                Warning: This will replace existing data (v{existingData.version})
              </p>

              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="text-left">Sheet</th>
                    <th className="text-right">Current</th>
                    <th className="text-right">New</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(newRowCounts).map(([sheet, count]) => (
                    <tr key={sheet}>
                      <td>{sheet}</td>
                      <td className="text-right">{existingData.rowCounts[sheet]}</td>
                      <td className="text-right">{count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="space-y-1">
            <p className="text-sm font-medium">New data to load:</p>
            <ul className="text-sm space-y-1">
              {Object.entries(newRowCounts).map(([sheet, count]) => (
                <li key={sheet}>
                  {sheet}: {count.toLocaleString()} rows
                </li>
              ))}
            </ul>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={onConfirm} variant={isReupload ? 'destructive' : 'default'}>
            {isReupload ? 'Replace Data' : 'Load Data'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
```

### Example 3: Error Display Grouped by Sheet

```typescript
// app/upload/components/ValidationErrors.tsx
'use client'

import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface ValidationError {
  sheet: string
  row: number
  column: string
  message: string
}

interface ValidationErrorsProps {
  errors: ValidationError[]
}

export function ValidationErrors({ errors }: ValidationErrorsProps) {
  const [expandedSheets, setExpandedSheets] = useState<Set<string>>(new Set())

  // Group errors by sheet
  const errorsBySheet = errors.reduce((acc, error) => {
    if (!acc[error.sheet]) acc[error.sheet] = []
    acc[error.sheet].push(error)
    return acc
  }, {} as Record<string, ValidationError[]>)

  const toggleSheet = (sheet: string) => {
    setExpandedSheets(prev => {
      const next = new Set(prev)
      if (next.has(sheet)) {
        next.delete(sheet)
      } else {
        next.add(sheet)
      }
      return next
    })
  }

  return (
    <Card className="p-4 border-destructive">
      <h3 className="font-semibold text-destructive mb-4">
        Validation Failed — {errors.length} error{errors.length > 1 ? 's' : ''} found
      </h3>

      <div className="space-y-2">
        {Object.entries(errorsBySheet).map(([sheet, sheetErrors]) => (
          <div key={sheet} className="border rounded">
            <Button
              variant="ghost"
              className="w-full justify-between"
              onClick={() => toggleSheet(sheet)}
            >
              <span className="font-medium">
                {sheet}: {sheetErrors.length} error{sheetErrors.length > 1 ? 's' : ''}
              </span>
              {expandedSheets.has(sheet) ? <ChevronDown /> : <ChevronRight />}
            </Button>

            {expandedSheets.has(sheet) && (
              <div className="px-4 pb-4 space-y-2">
                {sheetErrors.map((error, idx) => (
                  <div key={idx} className="text-sm border-l-2 border-destructive pl-3 py-1">
                    <p className="font-mono">
                      Row {error.row}, Column {error.column}
                    </p>
                    <p className="text-muted-foreground">{error.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <p className="text-sm text-muted-foreground mt-4">
        Please fix these errors in your Excel file and try uploading again.
      </p>
    </Card>
  )
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| API Routes for file upload | Next.js Server Actions | Next.js 13 (2023), stable in 14 (2024) | Simpler DX, automatic serialization, built-in form handling |
| useState + useEffect for async | useOptimistic + Suspense | React 18-19 (2024-2025) | Better loading states, automatic fallback management |
| Client-side Excel parsing | Server-side parsing via Server Actions | Best practice since ~2020 | Prevents UI blocking, handles larger files, more secure |
| Manual transaction management | PostgreSQL RPC functions | Always available, emphasized in Supabase docs ~2023 | Guaranteed atomicity, simpler error handling |
| npm xlsx package | CDN tarball or scoped package | SheetJS stopped npm publishing ~2022 | Avoids stale packages with vulnerabilities |

**Deprecated/outdated:**
- **API Routes for mutations:** Server Actions are now preferred for form submissions and file uploads
- **Callback-based Supabase client:** v2 uses Promise-based API exclusively
- **Class-based validation:** Zod and other function-based validators have replaced class-validator patterns
- **Manual FormData parsing:** Server Actions receive FormData directly, no need for multer or busboy

---

## Open Questions

### 1. Period Detection Ambiguity

**What we know:** Filename parsing works for consistent naming (e.g., "2026-01.xlsx"), Spanish month names can be detected, fallback to current month is safe default.

**What's unclear:** If filename contains no date and Excel has no metadata, how to handle ambiguous cases? Should we force user to select period manually?

**Recommendation:** Implement 3-tier strategy: (1) parse filename, (2) if ambiguous, show dropdown with last 3 months + current month for selection, (3) remember user's last selection as smart default. Store detected vs user-selected in upload_batches.metadata for audit trail.

### 2. Large File Streaming

**What we know:** Files up to 26k+ rows (Ventas sheet) need efficient parsing; SheetJS loads sheets into memory; Server Actions have configurable body size limit.

**What's unclear:** At what file size threshold should we switch to streaming parsing? SheetJS supports streaming but requires different API.

**Recommendation:** Start with in-memory parsing (simpler implementation). If real-world files exceed 50MB, refactor to streaming. Monitor Server Action timeouts in production to determine threshold.

### 3. Progress Feedback Granularity

**What we know:** User constraint allows discretion on progress approach (step-by-step vs spinner). React Suspense supports streaming. Server Actions are single-shot (no streaming updates).

**What's unclear:** Can we provide step-by-step progress ("Validating Balanza... Validating Ventas...") without WebSockets or polling?

**Recommendation:** Use simple loading spinner with overall status text ("Processing file...") for MVP. If users request detailed progress, implement via streaming Server Action response using ReadableStream (supported in Next.js 15) or fallback to optimistic UI with state machine ("Parsing → Validating → Loading").

---

## Sources

### Primary (HIGH confidence)

**SheetJS / xlsx:**
- [Official SheetJS Next.js Documentation](https://docs.sheetjs.com/docs/demos/static/nextjs/)
- [NPM + SheetJS XLSX in 2026: Safe Installation](https://thelinuxcode.com/npm-sheetjs-xlsx-in-2026-safe-installation-secure-parsing-and-real-world-nodejs-patterns/)

**react-dropzone:**
- [react-dropzone Official Documentation](https://react-dropzone.js.org/)
- [react-dropzone npm Package](https://www.npmjs.com/package/react-dropzone)

**Zod:**
- [Zod Official Documentation](https://zod.dev/)
- [Validating File Uploads with Zod in TypeScript](https://medium.com/@bashaus/validating-file-uploads-and-their-contents-with-zod-in-typescript-38a122b5b926)
- [How to Validate File Inputs in TypeScript with Zod](https://dev.to/drprime01/how-to-validate-a-file-input-with-zod-5739)

**Next.js Server Actions:**
- [Next.js 15 Server Actions Configuration](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverActions)
- [Next.js 15 Tutorial Part 5: File Upload with Server Actions](https://strapi.io/blog/epic-next-js-15-tutorial-part-5-file-upload-using-server-actions)
- [Handling File Uploads in Next.js Best Practices](https://moldstud.com/articles/p-handling-file-uploads-in-nextjs-best-practices-and-security-considerations)

**Supabase Transactions:**
- [Supabase Database Transactions Discussion](https://github.com/orgs/supabase/discussions/3732)
- [Supabase RPC Documentation](https://supabase.com/docs/reference/javascript/rpc)
- [Data Integrity First: Mastering Transactions in Supabase SQL](https://dev.to/damasosanoja/data-integrity-first-mastering-transactions-in-supabase-sql-for-reliable-applications-2dbb)

**React 19 Features:**
- [useOptimistic – React Documentation](https://react.dev/reference/react/useOptimistic)
- [React Server Components Streaming Performance Guide 2026](https://www.sitepoint.com/react-server-components-streaming-performance-2026/)

### Secondary (MEDIUM confidence)

**shadcn/ui File Upload:**
- [File Upload Components for Shadcn UI](https://www.shadcnblocks.com/components/file-upload)
- [File Uploader - shadcn Template](https://www.shadcn.io/template/sadmann7-file-uploader)
- [shadcn-dropzone GitHub](https://github.com/diragb/shadcn-dropzone)

**ETL Patterns:**
- [Use TypeScript instead of Python for ETL pipelines](https://blog.logrocket.com/use-typescript-instead-python-etl-pipelines/)
- [Building Type-Safe ETL Pipelines in TypeScript](https://dev.to/hodeware/building-type-safe-etl-pipelines-in-typescript-4k5b)

**Optimistic UI:**
- [Understanding optimistic UI and React's useOptimistic Hook](https://blog.logrocket.com/understanding-optimistic-ui-react-useoptimistic-hook/)
- [How to Implement Optimistic Updates in React with React Query](https://oneuptime.com/blog/post/2026-01-15-react-optimistic-updates-react-query/view)

### Tertiary (LOW confidence)

None — all critical findings verified with official documentation or multiple credible sources.

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — All libraries are industry-standard with official documentation and large user bases
- Architecture: HIGH — Patterns verified with official Next.js, Supabase, and React documentation
- Pitfalls: HIGH — Sourced from GitHub issues, official migration guides, and 2026 best practices articles

**Research date:** 2026-03-15
**Valid until:** ~2026-06-15 (90 days for stable technologies; Next.js 15 and React 19 are current stable versions)

---

**Note on Excel Template Analysis:**

The user provided `Plantilla Reporte.xlsx` as a reference template. The template structure referenced in Phase 1 research (user constraints section) contains the exact column mappings and sheet structures that must be validated:

- **Balanza:** 1,780 rows, 6 columns (position-based parsing due to duplicate headers)
- **Ventas:** 26,444 rows, skip columns L, P, Q (redundant)
- **Inv Planta:** 4,270 rows, skip empty/phantom rows
- **Inv Fiscal:** 26 rows

This phase must implement parsers that respect these exact structures with position-based column mapping for Balanza and column name mapping for other sheets.
