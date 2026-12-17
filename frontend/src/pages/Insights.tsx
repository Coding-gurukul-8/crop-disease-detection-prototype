
import { lazy, Suspense } from 'react'

const AnalyticsPanel = lazy(() => import('@/components/AnalyticsPanel'))
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export default function Insights() {
  useDocumentTitle('Insights - CropCare')

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-ink">Insights</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Explore scan trends, disease distribution, crop breakdown and
          prediction confidence.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="min-h-64 animate-pulse rounded-xl bg-surface-muted" />
        }
      >
        <AnalyticsPanel showAllCharts />
      </Suspense>
    </div>
  )
}

