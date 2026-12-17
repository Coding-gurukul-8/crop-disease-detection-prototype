import { Smartphone, Sprout, Gift } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Icon from '@/components/ui/Icon'

const POINTS = [
  { icon: Gift, key: 'free' },
  { icon: Smartphone, key: 'phone' },
  { icon: Sprout, key: 'farms' },
] as const

export default function TrustStrip() {
  const { t } = useTranslation('landing')
  return (
    <section aria-label={t('trust.ariaLabel')} className="border-y border-line bg-surface">
      <div className="mx-auto flex max-w-page flex-col items-center justify-between gap-4 px-4 py-6 sm:px-6 lg:flex-row">
        <p className="text-center font-semibold text-ink">{t('trust.region')}</p>
        <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          {POINTS.map(({ icon, key }) => (
            <li key={key} className="flex items-center gap-2 text-sm text-ink-muted">
              <Icon icon={icon} size="sm" className="text-primary-600 dark:text-primary-300" />
              {t(`trust.${key}`)}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
