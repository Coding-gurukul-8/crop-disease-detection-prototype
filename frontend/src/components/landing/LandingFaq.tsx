import { useTranslation } from 'react-i18next'
import Reveal from '@/components/motion/Reveal'
import Accordion from '@/components/ui/Accordion'
import Button from '@/components/ui/Button'

const FEATURED = ['what-is', 'cost', 'crops', 'light', 'accurate', 'reset'] as const

export default function LandingFaq() {
  const { t } = useTranslation('landing')
  return (
    <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-20 bg-surface-muted py-16 sm:py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Reveal className="text-center">
          <h2 id="faq-heading" className="text-3xl font-bold tracking-tight">{t('faq.title')}</h2>
        </Reveal>
        <Reveal className="mt-10 space-y-3">
          {FEATURED.map((id) => (
            <Accordion key={id} title={t(`faq.items.${id}.question`)}>
              <p className="text-ink-muted">{t(`faq.items.${id}.answer`)}</p>
            </Accordion>
          ))}
        </Reveal>
        <div className="mt-8 text-center">
          <Button to="/help" variant="secondary">{t('faq.helpCenter')}</Button>
        </div>
      </div>
    </section>
  )
}
