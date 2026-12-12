import type { MouseEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import ConfidenceBar from '@/components/ConfidenceBar'
import { LeafIcon } from '@/components/icons'
import LowConfidenceBadge from '@/components/LowConfidenceBadge'
import ScanThumbnail from '@/components/ScanThumbnail'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import Skeleton from '@/components/ui/Skeleton'
import { useFetch } from '@/hooks/useFetch'
import { fetchHistory } from '@/services/api'
import { timeAgo } from '@/utils/format'

// Module-level so useFetch sees a stable function.
const fetchRecentScans = () => fetchHistory({ page: 1, page_size: 5, sort_by: 'created_at', sort_order: 'desc' })

/**
 * DECISIONS
 * - Row click opens a dedicated route (/history/:id), not a modal, so results are linkable.
 *   The disease name is also a real link so keyboard and screen-reader users can open a row.
 * - App-wide table rule: wrap every table in `overflow-x-auto` (with a min width on the table)
 *   so narrow screens scroll the table, never the page. History reuses this pattern.
 */
export default function RecentScansTable() {
  const navigate = useNavigate()
  const { state, reload } = useFetch(fetchRecentScans)

  if (state.status === 'loading') {
    return (
      <Card>
        <div role="status" aria-label="Loading recent scans" className="space-y-3">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 shrink-0" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </div>
      </Card>
    )
  }

  if (state.status === 'error') {
    return (
      <Card>
        <ErrorState message={state.message} onRetry={reload} />
      </Card>
    )
  }

  const scans = state.data.items
  if (scans.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<LeafIcon />}
          title="No scans yet — start your first scan"
          description="Upload a photo of a leaf and get a diagnosis in seconds."
          action={
            <Button to="/scan" size="lg">
              Start your first scan
            </Button>
          }
        />
      </Card>
    )
  }

  // The link inside a row handles its own click (and calls preventDefault); don't navigate twice.
  const openRow = (id: number) => (event: MouseEvent) => {
    if (!event.defaultPrevented) navigate(`/history/${id}`)
  }

  return (
    <Card className="p-0">
      <div className="overflow-x-auto">
        <table className="min-w-[36rem] w-full text-left text-sm">
          <thead className="border-b border-neutral-200 text-neutral-600">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">
                <span className="sr-only">Photo</span>
              </th>
              <th scope="col" className="px-4 py-3 font-medium">Crop</th>
              <th scope="col" className="px-4 py-3 font-medium">Disease</th>
              <th scope="col" className="px-4 py-3 font-medium">Confidence</th>
              <th scope="col" className="px-4 py-3 font-medium">Scanned</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {scans.map((scan) => (
              <tr key={scan.id} onClick={openRow(scan.id)} className="cursor-pointer hover:bg-neutral-50">
                <td className="px-4 py-3">
                  <ScanThumbnail imageUrl={scan.image_url} alt={`${scan.crop} leaf`} />
                </td>
                <td className="px-4 py-3 text-neutral-900">{scan.crop}</td>
                <td className="px-4 py-3">
                  <Button to={`/history/${scan.id}`} variant="ghost" size="sm" className="-ml-3 !justify-start font-medium !text-neutral-900">
                    {scan.disease}
                  </Button>
                  {!scan.is_confident && (
                    <div className="mt-0.5">
                      <LowConfidenceBadge />
                    </div>
                  )}
                </td>
                <td className="px-4 py-3">
                  <ConfidenceBar confidence={scan.confidence} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-neutral-600">{timeAgo(scan.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
