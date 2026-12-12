import { LeafIcon } from '@/components/icons'
import ScanTable from '@/components/ScanTable'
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
 * - The table itself is ScanTable, shared with History.
 */
export default function RecentScansTable() {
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

  return (
    <Card className="p-0">
      <ScanTable scans={scans} confidence={{ header: 'Confidence' }} date={{ header: 'Scanned' }} formatWhen={timeAgo} />
    </Card>
  )
}
