import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { fetchUploadHistory } from './actions'
import { UploadHistory } from '../components/UploadHistory'

/**
 * Upload History Page
 * Server component that fetches upload history and renders it
 */
export default async function UploadHistoryPage() {
  // Fetch upload history data server-side
  const batches = await fetchUploadHistory()

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <Link
            href="/upload"
            className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to upload
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">Upload History</h1>
          <p className="text-gray-600 mt-2">
            View all uploaded monthly reports, including version history and status
          </p>
        </div>

        {/* History table or empty state */}
        {batches.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No uploads yet</h3>
            <p className="text-gray-600 mb-6">
              Upload your first monthly report to see it here
            </p>
            <Link
              href="/upload"
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition"
            >
              Upload Report
            </Link>
          </div>
        ) : (
          <UploadHistory batches={batches} />
        )}
      </div>
    </div>
  )
}
