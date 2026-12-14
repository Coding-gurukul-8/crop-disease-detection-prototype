import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Cloud, CloudDrizzle, CloudRain, CloudSun, Sun, Wind, AlertTriangle, CheckCircle2, Info } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fetchAdvisory } from '@/services/api'
import type { WeatherAdvisory, DiseaseRisk } from '@/types/advisory'
import Spinner from '@/components/ui/Spinner'
import { USE_MOCK } from '@/services/api'

interface Props {
  location: string | null
  compact?: boolean
}

function WeatherIcon({ condition }: { condition: string }) {
  const common = { size: 25, 'aria-hidden': true as const }
  if (condition.toLowerCase().includes('rain')) return <CloudRain {...common} />
  if (condition.toLowerCase().includes('drizzle')) return <CloudDrizzle {...common} />
  if (condition.toLowerCase().includes('wind')) return <Wind {...common} />
  if (condition.toLowerCase().includes('cloud')) return condition.toLowerCase().includes('partly')
    ? <CloudSun {...common} />
    : <Cloud {...common} />
  return <Sun {...common} />
}

function RiskChip({ risk }: { risk: DiseaseRisk }) {
  const { t } = useTranslation('dashboard')
  const Icon = risk.level === 'high' ? AlertTriangle : risk.level === 'moderate' ? Info : CheckCircle2
  const color = risk.level === 'high'
    ? 'border-danger-500/30 bg-danger-500/10 text-danger-700 dark:text-danger-300'
    : risk.level === 'moderate'
      ? 'border-warning-500/30 bg-warning-500/10 text-warning-700 dark:text-warning-300'
      : 'border-success-500/30 bg-success-500/10 text-success-700 dark:text-success-300'

  return (
    <span
      title={risk.reason}
      tabIndex={0}
      aria-label={`${risk.label}: ${risk.level} risk. ${risk.reason}`}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${color}`}
    >
      <Icon size={13} aria-hidden="true" />
      {risk.label}: {t(`advisory.risk`)} ({risk.level})
    </span>
  )
}

export default function AdvisoryCard({ location, compact = false }: Props) {
  const { t } = useTranslation('dashboard')
  const [data, setData] = useState<WeatherAdvisory | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    let active = true
    if (!location?.trim()) {
      setData(null)
      return
    }
    setLoading(true)
    setError(null)
    fetchAdvisory(location.trim())
      .then((result) => { if (active) setData(result) })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Could not load advisory.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [location])

  return (
    <section className="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold text-ink">{t('advisory.title')}</h2>
          <p className="mt-0.5 text-xs text-ink-muted">{location || t('advisory.locationNotSet')}</p>
        </div>
        {USE_MOCK && <span className="shrink-0 rounded-full bg-warning-500/10 px-2 py-1 text-xs font-medium text-warning-700 dark:text-warning-300">{t('advisory.sampleData')}</span>}
      </div>

      {!location?.trim() ? (
        <div className="mt-4 rounded-xl bg-surface-muted p-4">
          <p className="text-sm text-ink-muted">{t('advisory.addLocation')}</p>
          <Link className="mt-2 inline-flex text-sm font-semibold text-primary-700 underline dark:text-primary-300" to="/profile">{t('advisory.setLocation')}</Link>
        </div>
      ) : loading ? (
        <div className="flex min-h-28 items-center justify-center"><Spinner /></div>
      ) : error ? (
        <p role="alert" className="mt-4 text-sm text-danger-600">{error}</p>
      ) : data ? (
        <>
          <div className="mt-4 flex items-center gap-4">
            <motion.div
              animate={reduceMotion ? undefined : { y: [0, -4, 0], rotate: [0, 4, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              className="text-primary-600 dark:text-primary-300"
            >
              <WeatherIcon condition={data.current.condition} />
            </motion.div>
            <div>
              <p className="text-3xl font-bold tabular-nums text-ink">{data.current.temp_c}Â°C</p>
              <p className="text-sm text-ink-muted">{data.current.condition} Â· {t('advisory.humidity')} {data.current.humidity}%</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-5 gap-1.5">
            {data.forecast.map((day) => (
              <div key={day.date} className="rounded-lg bg-surface-muted px-1 py-2 text-center">
                <p className="text-xs text-ink-muted">{day.day}</p>
                <div className="my-1 flex justify-center text-primary-600 dark:text-primary-300"><WeatherIcon condition={day.condition} /></div>
                <p className="text-xs font-semibold text-ink">{day.high_c}Â°</p>
                <p className="text-xs text-ink-muted">{day.low_c}Â°</p>
              </div>
            ))}
          </div>

          <div className="mt-4">
            <p className="mb-2 text-sm font-semibold text-ink">{t('advisory.diseaseRisk')}</p>
            <div className="flex flex-wrap gap-2">
              {data.disease_risk.map((risk) => <RiskChip key={risk.id} risk={risk} />)}
            </div>
          </div>
          {!compact && <p className="mt-3 text-xs text-ink-muted">{t('advisory.disclaimer')}</p>}
        </>
      ) : null}
    </section>
  )
}

