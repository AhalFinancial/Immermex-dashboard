// Filter Type Definitions
// Entity filter state and cascade options for multi-select filtering

export interface EntityFilterState {
  clients: string[]
  familias: string[]
  products: string[]
  anchos: string[]
}

export interface CascadeOptions {
  allClients: string[]
  allFamilias: string[]
  allProducts: Array<{ code: string; name: string; familia: string }>
  allAnchos: string[]
  salesData: Array<{ client: string; familia: string; product: string; ancho: string }>
}

export const EMPTY_FILTERS: EntityFilterState = {
  clients: [],
  familias: [],
  products: [],
  anchos: [],
}
