import { ClipboardList, History, Languages, Map, WifiOff, Zap } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Reveal from '@/components/motion/Reveal'
import Badge from '@/components/ui/Badge'
import Card from '@/components/ui/Card'
import Icon from '@/components/ui/Icon'

const FEATURES = [
  { icon: Zap, key: 'diagnosis', status: 'live' },
  { icon: ClipboardList, key: 'treatment', status: 'live' },
  { icon: History, key: 'history', status: 'live' },
  { icon: Map, key: 'fields', status: 'soon' },
  { icon: Languages, key: 'multilingual', status: 'live' },
  { icon: WifiOff, key: 'offline', status: 'soon' },
] as const

export default function FeatureGrid() {
  const { t } = useTranslation('landing')
  return (
    <section id="features" aria-labelledby="features-heading" className="scroll-mt-20 bg-surface-muted py-16 sm:py-20">
      <div className="mx-auto max-w-page px-4 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 id="features-heading" className="text-3xl font-bold tracking-tight">{t('features.title')}</h2>
        </Reveal>
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, i) => (
            <li key={feature.key}>
              <Reveal delay={(i % 3) * 0.08} className="h-full">
                <Card className="h-full">
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
                      <Icon icon={feature.icon} />
                    </span>
                    {feature.status === 'soon' && <Badge tone="info">{t('features.comingSoon')}</Badge>}
                  </div>
                  <h3 className="mt-4 text-lg font-semibold">{t(`features.items.${feature.key}.title`)}</h3>
                  <p className="mt-2 text-sm text-ink-muted">{t(`features.items.${feature.key}.body`)}</p>
                </Card>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
