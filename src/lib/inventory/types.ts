// --- Raw row types (what comes from Supabase) ---
export interface PlantInventoryRow {
  codigo: string
  producto: string | null
  existencia: number  // KGS in database
  familia: string | null
  ancho: string | null
}

export interface FiscalInventoryRow {
  imi: string
  material: string
  existencia: number  // KGS in database
  familia: string | null
  ancho: string | null
  proveedor: string | null
}

// --- Grouped data for UI rendering ---
export interface PlantProduct {
  codigo: string
  producto: string
  ton: number
  ancho: string
}

export interface FiscalProduct {
  imi: string
  proveedor: string
  producto: string
  ton: number
  ancho: string
}

export interface FamiliaGroup<T> {
  familia: string
  totalTON: number
  stagnantTON: number
  productCount: number
  products: T[]
}

// --- Filter state ---
export interface FilterState {
  search: string
  familia: string      // 'all' or specific familia name
  tonMin: string       // string for input binding, parse to number
  tonMax: string
  showStagnantOnly: boolean
}

export const INITIAL_FILTERS: FilterState = {
  search: '',
  familia: 'all',
  tonMin: '',
  tonMax: '',
  showStagnantOnly: false,
}

// --- KPI data ---
export interface InventoryKPIData {
  plantTON: number
  fiscalTON: number
  totalTON: number
  stagnantTON: number
  priorYear: {
    plantTON: number
    fiscalTON: number
    totalTON: number
    stagnantTON: number
  } | null
}

// --- Historical data point (for 6-month trend chart) ---
export interface InventoryHistoricalPoint {
  year: number
  month: number
  monthLabel: string
  plantTon: number
  fiscalTon: number
}

// --- Page data (server-fetched) ---
export interface InventoryPageData {
  plantRows: PlantInventoryRow[]
  fiscalRows: FiscalInventoryRow[]
  kpis: InventoryKPIData
  historicalData?: InventoryHistoricalPoint[]
}
