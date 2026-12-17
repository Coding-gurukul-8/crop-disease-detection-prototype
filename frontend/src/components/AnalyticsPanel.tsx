import { useTranslation } from 'react-i18next'

import { lazy, Suspense, useEffect, useState } from 'react'
import Card from '@/components/ui/Card'
import SegmentedControl from '@/components/ui/SegmentedControl'
import Tabs from '@/components/ui/Tabs'




import { fetchAnalytics } from '@/services/api'
import type { AnalyticsRange, UserAnalytics } from '@/types'
import Button from '@/components/ui/Button'
const ScansOverTimeChart = lazy(() => import('@/components/charts/ScansOverTimeChart'))
const DiseaseDistributionChart = lazy(() => import('@/components/charts/DiseaseDistributionChart'))
const CropBreakdownChart = lazy(() => import('@/components/charts/CropBreakdownChart'))
const ConfidenceHistogram = lazy(() => import('@/components/charts/ConfidenceHistogram'))

interface Props {
  showAllCharts?: boolean
}

export default function AnalyticsPanel({ showAllCharts = false }: Props) {
  const { t, i18n } = useTranslation('dashboard')
  const locale = i18n.language === 'hi' ? 'hi-IN' : i18n.language === 'bn' ? 'bn-IN' : 'en-IN'
  const rangeOptions = [
    { value: '7d', label: t('analytics.range7d') },
    { value: '30d', label: t('analytics.range30d') },
    { value: '90d', label: t('analytics.range90d') },
  ]
  const [range, setRange] = useState<AnalyticsRange>('30d')
  const [data, setData] = useState<UserAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    fetchAnalytics(range)
      .then((result) => {
        if (!cancelled) setData(result)
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : t('analytics.loadError'))
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [range, retryCount])

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {[1, 2].map((item) => (
          <Card key={item} className="min-h-64 animate-pulse">
            <div className="h-4 w-32 rounded bg-surface-muted" />
            <div className="mt-6 h-40 rounded-lg bg-surface-muted" />
          </Card>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <Card className="space-y-3">
        <p className="font-semibold text-ink">{t('analytics.loadError')}</p>
        <p className="text-sm text-ink-muted">{error}</p>
        <Button variant="bare"
          type="button"
          onClick={() => setRetryCount((count) => count + 1)}
          className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700"
        >{t('analytics.tryAgain')}</Button>
      </Card>
    )
  }

  if (!data || data.total_scans === 0) {
    return (
      <Card className="py-10 text-center">
        <p className="font-semibold text-ink">{t('analytics.emptyTitle')}</p>
        <p className="mt-2 text-sm text-ink-muted">
          {t('analytics.emptyDescription')}
        </p>
      </Card>
    )
  }

  const busiestDay = data.daily_scans.reduce(
    (best, point) => point.count > best.count ? point : best,
    data.daily_scans[0],
  )
  const mostCommonDisease = data.disease_distribution[0]

  const chartTabs = [
    {
      id: 'trends',
      label: t('analytics.trends'),
      content: (
        <Card>
          <h3 className="mb-3 font-semibold text-ink">{t('analytics.scansOverTime')}</h3>
          <ScansOverTimeChart data={data.daily_scans} />
        </Card>
      ),
    },
    {
      id: 'diseases',
      label: t('analytics.diseases'),
      content: (
        <Card>
          <h3 className="mb-3 font-semibold text-ink">{t('analytics.distribution')}</h3>
          <DiseaseDistributionChart data={data.disease_distribution} />
        </Card>
      ),
    },
    {
      id: 'crops',
      label: t('analytics.crops'),
      content: (
        <Card>
          <h3 className="mb-3 font-semibold text-ink">{t('analytics.breakdown')}</h3>
          <CropBreakdownChart data={data.crop_breakdown} />
        </Card>
      ),
    },
    {
      id: 'confidence',
      label: t('analytics.confidence'),
      content: (
        <Card>
          <h3 className="mb-3 font-semibold text-ink">{t('analytics.predictionConfidence')}</h3>
          <ConfidenceHistogram data={data.confidence_distribution} />
        </Card>
      ),
    },
  ]

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-ink">{t('analytics.title')}</h2>
          <p className="text-sm text-ink-muted">
            {t('analytics.insight', { count: data.total_scans })}
          </p>
        </div>
        <SegmentedControl
          label={t('analytics.dateRange')}
          value={range}
          options={rangeOptions}
          onChange={(value) => setRange(value as AnalyticsRange)}
        />
      </div>

      {showAllCharts && (
        <Card>
          <h3 className="font-semibold text-ink">{t('analytics.keyInsights')}</h3>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-sm text-ink-muted">{t('analytics.commonDisease')}</p>
              <p className="mt-1 font-semibold text-ink">
                {mostCommonDisease?.label ?? t('analytics.unavailable')}
              </p>
            </div>
            <div>
              <p className="text-sm text-ink-muted">{t('analytics.busiestDay')}</p>
              <p className="mt-1 font-semibold text-ink">
                {busiestDay?.count
                  ? new Date(`${busiestDay.date}T00:00:00`).toLocaleDateString(locale)
                  : t('analytics.noActivity')}
              </p>
            </div>
            <div>
              <p className="text-sm text-ink-muted">{t('analytics.averageConfidence')}</p>
              <p className="mt-1 font-semibold text-ink">
                {(data.average_confidence * 100).toFixed(1)}%
              </p>
            </div>
          </div>
        </Card>
      )}

      <Suspense
        fallback={
          <div className="grid gap-4 sm:grid-cols-2" role="status" aria-label="Loading charts">
            {[1, 2].map((item) => (
              <Card key={item} className="min-h-64 animate-pulse">
                <div className="h-4 w-32 rounded bg-surface-muted" />
                <div className="mt-6 h-40 rounded-lg bg-surface-muted" />
              </Card>
            ))}
          </div>
        }
      >
        <Tabs
          label={t('analytics.chartsLabel')}
          tabs={showAllCharts ? chartTabs : chartTabs.slice(0, 3)}
          defaultValue="trends"
        />
      </Suspense>
    </section>
  )
}

