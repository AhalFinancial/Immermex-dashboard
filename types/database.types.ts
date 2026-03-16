// Auto-generated TypeScript types for IMMERMEX Supabase Database Schema
// This file reflects all 12 tables: 3 control + 5 dimension + 4 fact tables
// Manual stub - will be replaced by Supabase CLI generation when local stack runs

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      // =============================================================================
      // CONTROL TABLES (Upload Tracking)
      // =============================================================================
      upload_batches: {
        Row: {
          id: number
          batch_key: string
          version: number
          uploaded_at: string
          uploaded_by: string | null
          status: 'pending' | 'processing' | 'completed' | 'failed'
          error_message: string | null
          metadata: Json | null
          row_counts: Json | null
          completed_at: string | null
        }
        Insert: {
          id?: number
          batch_key: string
          version?: number
          uploaded_at?: string
          uploaded_by?: string | null
          status?: 'pending' | 'processing' | 'completed' | 'failed'
          error_message?: string | null
          metadata?: Json | null
          row_counts?: Json | null
          completed_at?: string | null
        }
        Update: {
          id?: number
          batch_key?: string
          version?: number
          uploaded_at?: string
          uploaded_by?: string | null
          status?: 'pending' | 'processing' | 'completed' | 'failed'
          error_message?: string | null
          metadata?: Json | null
          row_counts?: Json | null
          completed_at?: string | null
        }
      }
      uploaded_files: {
        Row: {
          id: number
          batch_id: number
          file_name: string
          sheet_name: 'Balanza' | 'Ventas' | 'Inv Planta' | 'Inv Fiscal'
          row_count: number | null
          status: 'pending' | 'processing' | 'completed' | 'failed'
          error_message: string | null
          uploaded_at: string
        }
        Insert: {
          id?: number
          batch_id: number
          file_name: string
          sheet_name: 'Balanza' | 'Ventas' | 'Inv Planta' | 'Inv Fiscal'
          row_count?: number | null
          status?: 'pending' | 'processing' | 'completed' | 'failed'
          error_message?: string | null
          uploaded_at?: string
        }
        Update: {
          id?: number
          batch_id?: number
          file_name?: string
          sheet_name?: 'Balanza' | 'Ventas' | 'Inv Planta' | 'Inv Fiscal'
          row_count?: number | null
          status?: 'pending' | 'processing' | 'completed' | 'failed'
          error_message?: string | null
          uploaded_at?: string
        }
      }
      upload_validation_errors: {
        Row: {
          id: number
          batch_id: number
          file_id: number | null
          sheet_name: string | null
          row_number: number | null
          column_name: string | null
          error_type: string
          error_message: string
          raw_value: string | null
          created_at: string
        }
        Insert: {
          id?: number
          batch_id: number
          file_id?: number | null
          sheet_name?: string | null
          row_number?: number | null
          column_name?: string | null
          error_type: string
          error_message: string
          raw_value?: string | null
          created_at?: string
        }
        Update: {
          id?: number
          batch_id?: number
          file_id?: number | null
          sheet_name?: string | null
          row_number?: number | null
          column_name?: string | null
          error_type?: string
          error_message?: string
          raw_value?: string | null
          created_at?: string
        }
      }
      // =============================================================================
      // DIMENSION TABLES
      // =============================================================================
      dim_period: {
        Row: {
          period_id: number
          year: number
          month: number
          period_number: number
          fiscal_year: number
          period_name: string
          is_current: boolean
        }
        Insert: {
          period_id?: number
          year: number
          month: number
          period_number: number
          fiscal_year: number
          period_name: string
          is_current?: boolean
        }
        Update: {
          period_id?: number
          year?: number
          month?: number
          period_number?: number
          fiscal_year?: number
          period_name?: string
          is_current?: boolean
        }
      }
      dim_account: {
        Row: {
          account_id: number
          cuenta_codigo: string
          nombre: string
          parent_codigo: string | null
          level: number
          account_type: string | null
          is_leaf: boolean
          created_at: string
          confidence: string
          needs_review: boolean
          user_corrected: boolean
          modified_at: string
        }
        Insert: {
          account_id?: number
          cuenta_codigo: string
          nombre: string
          parent_codigo?: string | null
          level: number
          account_type?: string | null
          is_leaf?: boolean
          created_at?: string
          confidence?: string
          needs_review?: boolean
          user_corrected?: boolean
          modified_at?: string
        }
        Update: {
          account_id?: number
          cuenta_codigo?: string
          nombre?: string
          parent_codigo?: string | null
          level?: number
          account_type?: string | null
          is_leaf?: boolean
          created_at?: string
          confidence?: string
          needs_review?: boolean
          user_corrected?: boolean
          modified_at?: string
        }
      }
      dim_family: {
        Row: {
          family_id: number
          familia_codigo: string
          descripcion: string | null
          created_at: string
        }
        Insert: {
          family_id?: number
          familia_codigo: string
          descripcion?: string | null
          created_at?: string
        }
        Update: {
          family_id?: number
          familia_codigo?: string
          descripcion?: string | null
          created_at?: string
        }
      }
      dim_customer: {
        Row: {
          customer_id: number
          nombre_cliente: string
          created_at: string
        }
        Insert: {
          customer_id?: number
          nombre_cliente: string
          created_at?: string
        }
        Update: {
          customer_id?: number
          nombre_cliente?: string
          created_at?: string
        }
      }
      dim_product: {
        Row: {
          product_id: number
          codigo: string
          nombre_producto: string | null
          micrage: string | null
          medida: string | null
          family_id: number | null
          created_at: string
        }
        Insert: {
          product_id?: number
          codigo: string
          nombre_producto?: string | null
          micrage?: string | null
          medida?: string | null
          family_id?: number | null
          created_at?: string
        }
        Update: {
          product_id?: number
          codigo?: string
          nombre_producto?: string | null
          micrage?: string | null
          medida?: string | null
          family_id?: number | null
          created_at?: string
        }
      }
      // =============================================================================
      // FACT TABLES
      // =============================================================================
      gl_trial_balance: {
        Row: {
          id: number
          batch_id: number
          period_id: number
          account_id: number | null
          cuenta_codigo: string
          nombre: string
          saldo_inicial: number
          cargos: number
          abonos: number
          saldo_final: number
          is_summary_row: boolean
          created_at: string
        }
        Insert: {
          id?: number
          batch_id: number
          period_id: number
          account_id?: number | null
          cuenta_codigo: string
          nombre: string
          saldo_inicial?: number
          cargos?: number
          abonos?: number
          saldo_final?: number
          is_summary_row?: boolean
          created_at?: string
        }
        Update: {
          id?: number
          batch_id?: number
          period_id?: number
          account_id?: number | null
          cuenta_codigo?: string
          nombre?: string
          saldo_inicial?: number
          cargos?: number
          abonos?: number
          saldo_final?: number
          is_summary_row?: boolean
          created_at?: string
        }
      }
      sales_transactions: {
        Row: {
          id: number
          batch_id: number
          period_id: number
          customer_id: number | null
          product_id: number | null
          cliente: string
          ano: number
          mes: number
          ano_mes: number | null
          codigo: string
          nombre_producto: string | null
          micrage: string | null
          medida: string | null
          kgs: number
          unidad: string
          mxn: number
          neto_descuento: number | null
          impuesto: number | null
          total: number
          familia: string | null
          created_at: string
        }
        Insert: {
          id?: number
          batch_id: number
          period_id: number
          customer_id?: number | null
          product_id?: number | null
          cliente: string
          ano: number
          mes: number
          ano_mes?: number | null
          codigo: string
          nombre_producto?: string | null
          micrage?: string | null
          medida?: string | null
          kgs: number
          unidad?: string
          mxn: number
          neto_descuento?: number | null
          impuesto?: number | null
          total: number
          familia?: string | null
          created_at?: string
        }
        Update: {
          id?: number
          batch_id?: number
          period_id?: number
          customer_id?: number | null
          product_id?: number | null
          cliente?: string
          ano?: number
          mes?: number
          ano_mes?: number | null
          codigo?: string
          nombre_producto?: string | null
          micrage?: string | null
          medida?: string | null
          kgs?: number
          unidad?: string
          mxn?: number
          neto_descuento?: number | null
          impuesto?: number | null
          total?: number
          familia?: string | null
          created_at?: string
        }
      }
      inventory_plant: {
        Row: {
          id: number
          batch_id: number
          period_id: number
          product_id: number | null
          codigo: string
          producto: string | null
          existencia: number
          unidad: string
          familia: string | null
          ancho: string | null
          created_at: string
        }
        Insert: {
          id?: number
          batch_id: number
          period_id: number
          product_id?: number | null
          codigo: string
          producto?: string | null
          existencia: number
          unidad?: string
          familia?: string | null
          ancho?: string | null
          created_at?: string
        }
        Update: {
          id?: number
          batch_id?: number
          period_id?: number
          product_id?: number | null
          codigo?: string
          producto?: string | null
          existencia?: number
          unidad?: string
          familia?: string | null
          ancho?: string | null
          created_at?: string
        }
      }
      inventory_fiscal: {
        Row: {
          id: number
          batch_id: number
          period_id: number
          product_id: number | null
          imi: string
          material: string
          existencia: number
          unidad: string
          familia: string | null
          ancho: string | null
          proveedor: string | null
          created_at: string
        }
        Insert: {
          id?: number
          batch_id: number
          period_id: number
          product_id?: number | null
          imi: string
          material: string
          existencia: number
          unidad?: string
          familia?: string | null
          ancho?: string | null
          proveedor?: string | null
          created_at?: string
        }
        Update: {
          id?: number
          batch_id?: number
          period_id?: number
          product_id?: number | null
          imi?: string
          material?: string
          existencia?: number
          unidad?: string
          familia?: string | null
          ancho?: string | null
          proveedor?: string | null
          created_at?: string
        }
      }
      // =============================================================================
      // BUDGET & EXTERNAL DATA TABLES (Phase 4)
      // =============================================================================
      budget_metrics: {
        Row: {
          id: number
          period_id: number
          scenario: 'Base' | 'Optimista' | 'Pesimista'
          metric_name: string
          metric_value: number
          created_at: string
        }
        Insert: {
          id?: number
          period_id: number
          scenario: 'Base' | 'Optimista' | 'Pesimista'
          metric_name: string
          metric_value: number
          created_at?: string
        }
        Update: {
          id?: number
          period_id?: number
          scenario?: 'Base' | 'Optimista' | 'Pesimista'
          metric_name?: string
          metric_value?: number
          created_at?: string
        }
      }
      sales_targets: {
        Row: {
          id: number
          customer_id: number | null
          cliente: string
          year: number
          target_kgs: number
          strategy_type: string | null
          created_at: string
        }
        Insert: {
          id?: number
          customer_id?: number | null
          cliente: string
          year: number
          target_kgs: number
          strategy_type?: string | null
          created_at?: string
        }
        Update: {
          id?: number
          customer_id?: number | null
          cliente?: string
          year?: number
          target_kgs?: number
          strategy_type?: string | null
          created_at?: string
        }
      }
      external_data: {
        Row: {
          id: number
          series_id: string
          date: string
          value: number
          fetched_at: string
        }
        Insert: {
          id?: number
          series_id: string
          date: string
          value: number
          fetched_at?: string
        }
        Update: {
          id?: number
          series_id?: string
          date?: string
          value?: number
          fetched_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      load_batch_data: {
        Args: {
          p_batch_key: string
          p_period_year: number
          p_period_month: number
          p_file_name: string
          p_balanza_rows: Json
          p_ventas_rows: Json
          p_inv_planta_rows: Json
          p_inv_fiscal_rows: Json
        }
        Returns: Json
      }
      delete_batch_data: {
        Args: {
          p_batch_id: number
        }
        Returns: Json
      }
      get_upload_history: {
        Args: Record<string, never>
        Returns: {
          batch_id: number
          batch_key: string
          version: number
          status: string
          uploaded_at: string
          completed_at: string | null
          error_message: string | null
          row_counts: Json
          file_name: string
        }[]
      }
      classify_and_upsert_accounts: {
        Args: {
          p_balanza_rows: Json
        }
        Returns: Json
      }
      upsert_dimension_entities: {
        Args: {
          p_customers: Json
          p_products: Json
          p_families: Json
        }
        Returns: Json
      }
      get_account_catalog: {
        Args: Record<string, never>
        Returns: {
          account_id: number
          cuenta_codigo: string
          nombre: string
          parent_codigo: string | null
          level: number
          account_type: string | null
          is_leaf: boolean
          confidence: string
          needs_review: boolean
          user_corrected: boolean
          modified_at: string
        }[]
      }
      update_account_mapping: {
        Args: {
          p_account_id: number
          p_account_type: string
          p_parent_codigo?: string
        }
        Returns: Json
      }
      load_budget_batch: {
        Args: {
          p_budget_data: Json
          p_targets_data: Json
        }
        Returns: Json
      }
      upsert_external_data: {
        Args: {
          p_data: Json
        }
        Returns: Json
      }
      get_latest_external_data: {
        Args: Record<string, never>
        Returns: {
          fix_rate: number | null
          brent_price: number | null
          gas_price: number | null
          fix_date: string | null
          brent_date: string | null
          gas_date: string | null
          updated_at: string
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
