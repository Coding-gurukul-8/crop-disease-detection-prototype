import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import { Info } from 'lucide-react'
import Card from '@/components/ui/Card'
import { fetchAnalytics } from '@/services/api'
import Button from '@/components/ui/Button'

type ScoreData = {
  score: number
  healthyShare: number
  confidentRate: number
  scans: number
}

function calculateScore(healthy: number, total: number, averageConfidence: number): ScoreData {
  const healthyShare = total > 0 ? healthy / total : 0
  const confidentRate = Math.max(0, Math.min(1, averageConfidence))
  const score = total > 0
  ? Math.round(healthyShare * 70 + confidentRate * 30)
  : 0

  return { score, healthyShare, confidentRate, scans: total }
}

function scoreLabel(score: number) {
  if (score >= 85) return { label: 'excellent', tone: 'text-primary-600 dark:text-primary-400' }
  if (score >= 70) return { label: 'good', tone: 'text-primary-500' }
  if (score >= 45) return { label: 'attention', tone: 'text-warning-500' }
  return { label: 'critical', tone: 'text-danger-700 dark:text-danger-500' }
}

export default function HealthScoreGauge() {
  const { t } = useTranslation('dashboard')
  const [data, setData] = useState<ScoreData | null>(null)
  const [displayScore, setDisplayScore] = useState(0)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    fetchAnalytics('30d')
      .then((result) => {
        if (!active) return
        setData(calculateScore(
          result.healthy_confirmed,
          result.total_scans,
          result.average_confidence,
        ))
      })
      .catch(() => {
        if (active) setError(true)
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!data) return
    setDisplayScore(0)
    const start = window.requestAnimationFrame(() => setDisplayScore(data.score))
    return () => window.cancelAnimationFrame(start)
  }, [data])

  const score = data?.score ?? 0
  const status = scoreLabel(score)
  const radius = 72
  const circumference = Math.PI * radius
  const progress = circumference * (displayScore / 100)

  return (
    <Card className="min-w-0 space-y-2" data-slot="health-score">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-ink">{t('health.title')}</h3>
        <div className="group relative">
          <Button variant="bare" type="button" ariaLabel={t('health.explanation')} className="rounded-full p-1 text-ink-muted hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-500">
            <Info size={17} />
          </Button>
          <div role="tooltip" className="pointer-events-none absolute right-0 top-full z-raised mt-2 w-64 rounded-lg border border-line bg-surface p-3 text-xs text-ink shadow-lg opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
            {t('health.formula')}
          </div>
        </div>
      </div>

      {error ? (
        <p className="py-8 text-sm text-ink-muted">{t('healthScore.loadError')}</p>
      ) : (
        <>
          <div className="relative mx-auto w-full max-w-gauge">
            <svg viewBox="0 0 180 110" role="img" aria-label={t('health.aria', { score })}>
              <path d="M 18 90 A 72 72 0 0 1 162 90" fill="none" stroke="currentColor" className="text-surface-muted" strokeWidth="13" strokeLinecap="round" />
              <path
                className={`gauge-fill ${status.tone}`}
                d="M 18 90 A 72 72 0 0 1 162 90"
                fill="none"
                stroke="currentColor"
                strokeWidth="13"
                strokeLinecap="round"
                strokeDasharray={`${progress} ${circumference}`}
                style={{ transition: 'stroke-dasharray 900ms ease-out' }}
              />
              <text x="90" y="76" textAnchor="middle" className="fill-current text-ink" fontSize="30" fontWeight="700">{displayScore}</text>
              <text x="90" y="96" textAnchor="middle" className="fill-current text-ink-muted" fontSize="10">{t('health.outOf')}</text>
            </svg>
          </div>
          <p className={`text-center font-semibold ${status.tone}`}>{data ? t(`health.${status.label}`) : t('health.loading')}</p>
          <p className="text-center text-xs text-ink-muted">
            {data?.scans ? t('health.basedOn', { count: data.scans }) : t('health.none')}
          </p>
          <p className="text-center text-xs text-ink-muted">
            {t('health.note')}
          </p>
        </>
      )}
    </Card>
  )
}