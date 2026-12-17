import { useTranslation } from 'react-i18next'

import AdvisoryCard from '@/components/AdvisoryCard'
import HealthScoreGauge from '@/components/HealthScoreGauge'
import ActivityTimeline from '@/components/ActivityTimeline'
import AlertsStrip from '@/components/AlertsStrip'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Camera,
  CheckCircle2,
  Leaf,
  ScanLine,
  Sprout,
} from 'lucide-react'
import { ScanLeaf } from '@/components/illustrations'
import Reveal from '@/components/motion/Reveal'
import Stagger from '@/components/motion/Stagger'
import RecentScansTable from '@/components/RecentScansTable'
import StatsCard from '@/components/StatsCard'
const AnalyticsPanel = lazy(() => import('@/components/AnalyticsPanel'))
import Avatar from '@/components/ui/Avatar'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import ErrorState from '@/components/ui/ErrorState'
import Skeleton from '@/components/ui/Skeleton'
import { useAuth } from '@/hooks/useAuth'
import { useDensity } from '@/hooks/useDensity'
import { useFetch } from '@/hooks/useFetch'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { fetchStats } from '@/services/api'

function LazyAnalyticsSlot() {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const element = containerRef.current
    if (!element) return

    if (!('IntersectionObserver' in window)) {
      setIsVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '200px' },
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={containerRef} data-slot="analytics" className="min-w-0">
      {isVisible ? (
        <Suspense
          fallback={
            <Card className="min-h-64 animate-pulse space-y-4">
              <div className="h-5 w-36 rounded bg-surface-muted" />
              <div className="h-48 rounded-lg bg-surface-muted" />
            </Card>
          }
        >
          <AnalyticsPanel />
        </Suspense>
      ) : (
        <Card className="min-h-64 animate-pulse space-y-4">
          <div className="h-5 w-36 rounded bg-surface-muted" />
          <div className="h-48 rounded-lg bg-surface-muted" />
        </Card>
      )}
    </div>
  )
}

export default function Dashboard() {
  const { t, i18n } = useTranslation('dashboard')
  useDocumentTitle(`${t('title')} - CropCare`)

  const { user } = useAuth()
  const density = useDensity()
  const { state: stats, reload: reloadStats } = useFetch(fetchStats)

  const firstName = user?.name?.trim().split(/\s+/)[0] || 'Farmer'

  const today = new Intl.DateTimeFormat(i18n.language === 'hi' ? 'hi-IN' : i18n.language === 'bn' ? 'bn-IN' : 'en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  const actionPadding = density === 'compact' ? '!p-4' : '!p-5'

  return (
    <div className="space-y-6">
      <AlertsStrip />
      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar
            photoUrl={user?.profile_photo_url}
            name={user?.name ?? ''}
            size="md"
          />
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-ink">
              {(new Date().getHours() < 12 ? t('greeting.morning') : new Date().getHours() < 17 ? t('greeting.afternoon') : t('greeting.evening'))}, {firstName}
            </h1>
            <p className="mt-1 flex items-center gap-2 text-sm text-ink-muted">
              <CalendarDays size={15} />
              {today}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button to="/scan" size="md">
            <ScanLine size={17} />
            {t('actions.newScan')}
          </Button>
          <Button variant="secondary" size="md" disabled className="!opacity-100 !text-ink-muted">
            <Camera size={17} />
            {t('actions.openCamera')}
          </Button>
          <Button to="/profile" variant="secondary" size="md">
            <Sprout size={17} />
            {t('actions.viewFields')}
          </Button>
        </div>
      </header>

      <section
        aria-label={t('quickScan')}
        className="grid grid-cols-1 gap-4 xl:grid-cols-12"
      >
        <Card
          className={`relative overflow-hidden border-0 bg-hero-gradient text-white xl:col-span-8 ${actionPadding}`}
        >
          <div className="relative z-raised flex min-h-40 flex-col justify-center gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-lg space-y-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
                <Leaf size={14} />
                {t('cropCareLabel')}
              </span>
              <h2 className="text-2xl font-bold sm:text-3xl">
                {t('heroTitle')}
              </h2>
              <p className="max-w-md text-sm leading-6 text-white/85">
                {t('heroDescription')}
              </p>
              <Button
                to="/scan"
                variant="secondary"
                size="lg"
                className="mt-1"
              >
                {t('scanLeaf')}
                <ArrowRight size={17} />
              </Button>
            </div>

            <div className="mx-auto w-36 shrink-0 animate-float sm:mx-4 sm:w-44">
              <ScanLeaf />
            </div>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl"
          />
        </Card>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-4 xl:grid-cols-1">
          <AdvisoryCard location={user?.location ?? null} compact />
          <HealthScoreGauge />
        </div>
      </section>

      <section aria-label={t('stats.section')} data-tour="stats">
        {stats.status === 'loading' && (
          <div
            role="status"
            aria-label={t('stats.loading')}
            className="grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            {Array.from({ length: 3 }, (_, i) => (
              <Card key={i} className="flex items-center gap-4">
                <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
                <div className="w-full space-y-2">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-7 w-12" />
                </div>
              </Card>
            ))}
          </div>
        )}

        {stats.status === 'error' && (
          <Card>
            <ErrorState message={stats.message} onRetry={reloadStats} />
          </Card>
        )}

        {stats.status === 'success' && (
          <Stagger className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatsCard
              label={t('stats.totalScans')}
              metric="totalScans"
              value={stats.data.total_scans}
              icon={<ScanLine size={22} />}
              density={density}
            />
            <StatsCard
              label={t('stats.diseasesDetected')}
              metric="diseasesDetected"
              value={stats.data.diseases_detected}
              icon={<AlertTriangle size={22} />}
              density={density}
            />
            <StatsCard
              label={t('stats.healthyConfirmed')}
              metric="healthyConfirmed"
              value={stats.data.healthy_confirmed}
              icon={<CheckCircle2 size={22} />}
              density={density}
            />
          </Stagger>
        )}
      </section>

      <section
        className="grid grid-cols-1 gap-4 xl:grid-cols-12"
        aria-label={t('overview')}
      >
        <div className="min-w-0 xl:col-span-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold" id="recent-scans-heading">
              {t('recentScans.title')}
            </h2>
            <Button to="/history" variant="ghost" size="sm">
              {t('viewAll')}
            </Button>
          </div>
          <Reveal>
            <RecentScansTable />
          </Reveal>
        </div>

        <div className="min-w-0 space-y-4 xl:col-span-4">
          <LazyAnalyticsSlot />
          <ActivityTimeline />
        </div>
      </section>
    </div>
  )
}





