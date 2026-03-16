'use server'

// Server Actions for upload history operations
// Provides history listing and batch deletion with revalidation

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

// =============================================================================
// Types
// =============================================================================

export interface BatchRecord {
  batch_id: number
  batch_key: string
  version: number
  status: string
  uploaded_at: string
  completed_at: string | null
  error_message: string | null
  row_counts: Record<string, number> | null
  file_name: string | null
}

// =============================================================================
// Action 1: Fetch Upload History
// =============================================================================

/**
 * Fetch all upload batches from the database
 * Sorted by batch_key DESC, version DESC
 */
export async function fetchUploadHistory(): Promise<BatchRecord[]> {
  try {
    const supabase = await createClient()

    const { data, error } = (await supabase.rpc('get_upload_history')) as {
      data: any[]
      error: any
    }

    if (error) {
      console.error('Error fetching upload history:', error)
      return []
    }

    // Transform the data to match BatchRecord type
    const batches: BatchRecord[] = (data || []).map((batch: any) => ({
      batch_id: batch.batch_id,
      batch_key: batch.batch_key,
      version: batch.version,
      status: batch.status,
      uploaded_at: batch.uploaded_at,
      completed_at: batch.completed_at,
      error_message: batch.error_message,
      row_counts: batch.row_counts as Record<string, number> | null,
      file_name: batch.file_name
    }))

    return batches
  } catch (error) {
    console.error('Error in fetchUploadHistory:', error)
    return []
  }
}

// =============================================================================
// Action 2: Delete Batch
// =============================================================================

/**
 * Delete a batch and all associated fact table rows
 * Revalidates the history page after deletion
 */
export async function deleteBatch(batchId: number): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const supabase = await createClient()

    const { data, error } = (await supabase.rpc('delete_batch_data', {
      p_batch_id: batchId
    } as any)) as { data: any; error: any }

    if (error) {
      console.error('Error deleting batch:', error)
      return {
        success: false,
        error: error.message || 'Failed to delete batch'
      }
    }

    // Revalidate the history page to reflect deletion
    revalidatePath('/upload/history')

    return {
      success: true
    }
  } catch (error) {
    console.error('Error in deleteBatch:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }
  }
}
