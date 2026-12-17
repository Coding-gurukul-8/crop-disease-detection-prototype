import { useInView } from 'framer-motion'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useCountUp } from '@/hooks/useCountUp'

const STATS = [
  { key: 'leaves', value: 12480, suffix: '' },
  { key: 'farmers', value: 1250, suffix: '+' },
  { key: 'time', value: 3, suffix: ' sec' },
  { key: 'conditions', value: 8, suffix: '' },
] as const

function Stat({ statKey, value, suffix, active }: { statKey: string; value: number; suffix: string; active: boolean }) {
  const { t, i18n } = useTranslation('landing')
  const shown = useCountUp(value, active)
  const locale = ({ en: 'en-IN', hi: 'hi-IN', bn: 'bn-BD' } as Record<string, string>)[i18n.language.split('-')[0]] ?? 'en-IN'
  return (
    <div className="text-center">
      <dt className="text-sm text-primary-100">{t(`stats.labels.${statKey}`)}</dt>
      <dd className="mt-1 text-4xl font-bold tabular-nums">
        {shown.toLocaleString(locale)}{suffix === ' sec' ? ` ${t('stats.seconds')}` : suffix}
      </dd>
    </div>
  )
}

export default function StatsBand() {
  const { t } = useTranslation('landing')
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -80px 0px' })

  return (
    <section aria-labelledby="stats-heading" className="bg-hero-gradient py-14 text-white">
      <div ref={ref} className="mx-auto max-w-page px-4 sm:px-6">
        <h2 id="stats-heading" className="sr-only">{t('stats.heading')}</h2>
        <dl className="grid grid-cols-2 gap-8 lg:grid-cols-4">
          {STATS.map((stat) => <Stat key={stat.key} statKey={stat.key} value={stat.value} suffix={stat.suffix} active={inView} />)}
        </dl>
        <p className="mt-8 text-center text-xs font-medium uppercase tracking-wide text-primary-100">{t('stats.disclaimer')}</p>
      </div>
    </section>
  )
}
