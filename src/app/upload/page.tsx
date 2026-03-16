'use client'

// Upload page orchestrating the complete Excel upload flow
// State machine: idle → validating → preview → confirming → loading → success/error

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { FileDropzone } from './components/FileDropzone'
import { PeriodConfirmation } from './components/PeriodConfirmation'
import { UploadSummary } from './components/UploadSummary'
import { ValidationErrors } from './components/ValidationErrors'
import { FuzzyMatchConfirm } from './components/FuzzyMatchConfirm'
import type { FuzzyMatch } from './components/FuzzyMatchConfirm'
import { validateAndPreview, confirmAndLoad } from './actions'
import type { PreviewResult, LoadResult } from './actions'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

type UploadState = 'idle' | 'validating' | 'preview' | 'fuzzy-review' | 'confirming' | 'loading' | 'success' | 'error'

export default function UploadPage() {
  const router = useRouter()

  // State machine
  const [state, setState] = useState<UploadState>('idle')

  // Preview data (from Step 1: validateAndPreview)
  const [previewData, setPreviewData] = useState<PreviewResult | null>(null)

  // Success data (from Step 2: confirmAndLoad)
  const [loadResult, setLoadResult] = useState<LoadResult | null>(null)

  // Error state
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // File name for display
  const [fileName, setFileName] = useState<string>('')

  // Confirmed customer merges from fuzzy matching
  const [confirmedMerges, setConfirmedMerges] = useState<Array<{ newName: string; existingId: number }>>([])

  // =============================================================================
  // Step 1: File Selection & Validation
  // =============================================================================

  const handleFileSelect = async (file: File) => {
    setFileName(file.name)
    setState('validating')
    setErrorMessage(null)

    try {
      // Create FormData and call validateAndPreview Server Action
      const formData = new FormData()
      formData.append('file', file)

      const result = await validateAndPreview(formData)

      if (!result.success) {
        // Validation failed - show errors
        setPreviewData(result)
        setState('error')
      } else {
        // Validation passed - show preview/confirmation
        setPreviewData(result)
        setState('preview')
      }
    } catch (error) {
      console.error('Error during validation:', error)
      setErrorMessage(error instanceof Error ? error.message : 'Unknown error occurred')
      setState('error')
    }
  }

  // =============================================================================
  // Step 2: Period Confirmation
  // =============================================================================

  const handleConfirm = () => {
    if (!previewData || !previewData.period || !previewData.parsedData) {
      setErrorMessage('Missing preview data')
      setState('error')
      return
    }

    // Check if fuzzy matches need confirmation
    if (previewData.fuzzyMatches && previewData.fuzzyMatches.length > 0) {
      setState('fuzzy-review')
    } else {
      // No fuzzy matches - proceed directly to load
      handleFinalLoad([])
    }
  }

  const handleCancel = () => {
    setState('idle')
    setPreviewData(null)
    setConfirmedMerges([])
  }

  // =============================================================================
  // Step 3: Fuzzy Match Confirmation
  // =============================================================================

  const handleFuzzyConfirm = (merges: Array<{ newName: string; existingId: number }>) => {
    setConfirmedMerges(merges)
    handleFinalLoad(merges)
  }

  const handleFuzzyCancel = () => {
    setState('preview')
  }

  // =============================================================================
  // Step 4: Final Data Load
  // =============================================================================

  const handleFinalLoad = async (merges: Array<{ newName: string; existingId: number }>) => {
    if (!previewData || !previewData.period || !previewData.parsedData) {
      setErrorMessage('Missing preview data')
      setState('error')
      return
    }

    setState('confirming')
    setErrorMessage(null)

    try {
      // Call confirmAndLoad with parsed data and confirmed merges
      const result = await confirmAndLoad({
        batchKey: previewData.period.batchKey,
        periodYear: previewData.period.year,
        periodMonth: previewData.period.month,
        fileName,
        balanzaRows: previewData.parsedData.balanzaRows,
        ventasRows: previewData.parsedData.ventasRows,
        invPlantaRows: previewData.parsedData.invPlantaRows,
        invFiscalRows: previewData.parsedData.invFiscalRows,
        confirmedCustomerMerges: merges.length > 0 ? merges : undefined
      })

      if (!result.success) {
        // Loading failed
        setErrorMessage(result.error || 'Failed to load data')
        setState('error')
      } else {
        // Success!
        setLoadResult(result)
        setState('success')
      }
    } catch (error) {
      console.error('Error during data loading:', error)
      setErrorMessage(error instanceof Error ? error.message : 'Unknown error occurred')
      setState('error')
    }
  }

  // =============================================================================
  // Reset Flow
  // =============================================================================

  const handleReset = () => {
    setState('idle')
    setPreviewData(null)
    setLoadResult(null)
    setErrorMessage(null)
    setFileName('')
    setConfirmedMerges([])
  }

  const handleViewHistory = () => {
    router.push('/upload/history')
  }

  // =============================================================================
  // Render
  // =============================================================================

  const isProcessing = state === 'validating' || state === 'confirming'

  return (
    <div className="container max-w-2xl mx-auto py-12 px-4">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">
          Upload Monthly Report
        </h1>
        <p className="text-muted-foreground mt-2">
          Upload your monthly Excel template to load financial data.
        </p>
      </div>

      {/* File Dropzone (always visible, disabled during processing) */}
      <div className="mb-6">
        <FileDropzone
          onFileSelect={handleFileSelect}
          disabled={isProcessing || state === 'preview' || state === 'fuzzy-review' || state === 'success'}
        />
      </div>

      {/* Processing Status */}
      {isProcessing && (
        <div className="flex items-center justify-center gap-3 p-6 bg-muted rounded-lg mb-6">
          <Loader2 className="w-5 h-5 animate-spin" />
          <p className="text-sm font-medium">
            {state === 'validating' && 'Validating file...'}
            {state === 'confirming' && 'Loading data into database...'}
          </p>
        </div>
      )}

      {/* Period Confirmation Dialog */}
      {state === 'preview' && previewData && previewData.period && previewData.newRowCounts && (
        <PeriodConfirmation
          open={true}
          period={previewData.period}
          isReupload={previewData.needsConfirmation || false}
          existingData={previewData.existingData}
          newRowCounts={previewData.newRowCounts}
          onConfirm={handleConfirm}
          onCancel={handleCancel}
        />
      )}

      {/* Fuzzy Match Confirmation */}
      {state === 'fuzzy-review' && previewData && previewData.fuzzyMatches && (
        <FuzzyMatchConfirm
          fuzzyMatches={previewData.fuzzyMatches}
          onConfirm={handleFuzzyConfirm}
          onCancel={handleFuzzyCancel}
        />
      )}

      {/* Success Summary */}
      {state === 'success' && loadResult && loadResult.period && loadResult.rowCounts && (
        <div className="space-y-6">
          <UploadSummary
            period={loadResult.period.display}
            version={loadResult.version || 1}
            rowCounts={loadResult.rowCounts}
            onViewHistory={handleViewHistory}
            mappingSummary={loadResult.mappingSummary}
          />

          <Button onClick={handleReset} variant="outline" className="w-full">
            Upload Another File
          </Button>
        </div>
      )}

      {/* Validation Errors */}
      {state === 'error' && previewData?.errors && previewData.errors.length > 0 && (
        <div className="space-y-6">
          <ValidationErrors errors={previewData.errors} />

          <Button onClick={handleReset} variant="outline" className="w-full">
            Try Again
          </Button>
        </div>
      )}

      {/* Generic Error */}
      {state === 'error' && errorMessage && (!previewData?.errors || previewData.errors.length === 0) && (
        <div className="space-y-6">
          <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
            <p className="text-sm text-destructive font-medium">
              Error: {errorMessage}
            </p>
          </div>

          <Button onClick={handleReset} variant="outline" className="w-full">
            Try Again
          </Button>
        </div>
      )}

      {/* Upload History Link (always visible at bottom) */}
      {state === 'idle' && (
        <div className="mt-8 text-center">
          <Link
            href="/upload/history"
            className="text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            View upload history →
          </Link>
        </div>
      )}
    </div>
  )
}
