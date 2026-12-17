import { useTranslation } from 'react-i18next'
import { EmptyScans } from '@/components/illustrations'
import ScanTable from '@/components/ScanTable'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import { SkeletonTableRow } from '@/components/ui/Skeleton'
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
  const { t } = useTranslation('dashboard')
  const { state, reload } = useFetch(fetchRecentScans)

  if (state.status === 'loading') {
    return (
      <Card className="p-0">
        <div role="status" aria-label={t('recent.loading')}>
          {Array.from({ length: 5 }, (_, i) => <SkeletonTableRow key={i} />)}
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
          illustration={<EmptyScans />}
          title={t('recent.emptyTitle')}
          description={t('recent.emptyDescription')}
          action={
            <Button to="/scan" size="lg">
              {t('recentScans.startFirstScan')}
            </Button>
          }
        />
      </Card>
    )
  }

  return (
    <Card className="p-0">
      <ScanTable scans={scans} dateHeader={t('recent.scanned')} formatWhen={timeAgo} />
    </Card>
  )
}
