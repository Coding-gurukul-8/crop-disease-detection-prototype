import { Camera, ClipboardCheck, ScanSearch } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Reveal from '@/components/motion/Reveal'
import Icon from '@/components/ui/Icon'

const STEPS = [
  { icon: Camera, key: 'snap' },
  { icon: ScanSearch, key: 'analyze' },
  { icon: ClipboardCheck, key: 'act' },
] as const

export default function HowItWorks() {
  const { t } = useTranslation('landing')
  return (
    <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-20 py-16 sm:py-20">
      <div className="mx-auto max-w-page px-4 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 id="how-heading" className="text-3xl font-bold tracking-tight">{t('how.title')}</h2>
          <p className="mt-3 text-ink-muted">{t('how.subtitle')}</p>
        </Reveal>
        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.key}>
              <Reveal delay={i * 0.1} className="h-full">
                <div className="relative h-full rounded-xl2 border border-line bg-surface p-6 shadow-soft">
                  <span className="absolute right-5 top-4 text-5xl font-bold text-line-strong" aria-hidden="true">{i + 1}</span>
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
                    <Icon icon={step.icon} size="lg" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold">
                    <span className="sr-only">{t('how.step', { number: i + 1 })}: </span>
                    {t(`how.steps.${step.key}.title`)}
                  </h3>
                  <p className="mt-2 text-ink-muted">{t(`how.steps.${step.key}.body`)}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
