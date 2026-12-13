import { Droplets, Focus, Hand, Sun } from 'lucide-react'
import { useMemo, useState } from 'react'
import ContactForm from '@/components/help/ContactForm'
import Reveal from '@/components/motion/Reveal'
import Accordion from '@/components/ui/Accordion'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Icon from '@/components/ui/Icon'
import Input from '@/components/ui/Input'
import { FAQ_CATEGORIES, FAQ_ITEMS, PHOTO_TIPS, type FaqCategory } from '@/content/helpContent'
import { useAuth } from '@/hooks/useAuth'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useMetaDescription } from '@/hooks/useMetaDescription'
import { useReplayTour } from '@/hooks/useReplayTour'
import { cn } from '@/utils/cn'

const TIP_ICONS = { daylight: Sun, frame: Focus, steady: Hand, dry: Droplets } as const

type Filter = 'All' | FaqCategory

/** Public page (PublicLayout): searchable FAQ, photo tips, contact form, tour replay. */
export default function Help() {
  useDocumentTitle('Help Center — CropCare')
  useMetaDescription('Answers about scanning leaves, reading results and managing your CropCare account, plus a way to contact us.')
  const { isAuthenticated } = useAuth()
  const replayTour = useReplayTour()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Filter>('All')

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return FAQ_ITEMS.filter(
      (item) => (category === 'All' || item.category === category) && (!needle || `${item.question} ${item.answer}`.toLowerCase().includes(needle)),
    )
  }, [query, category])

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Help Center</h1>
          <p className="mt-1 text-ink-muted">Quick answers, photo tips and a way to reach us.</p>
        </div>
        {isAuthenticated && (
          <Button variant="secondary" onClick={replayTour}>
            Replay tour
          </Button>
        )}
      </header>

      <section aria-labelledby="faq-heading" className="space-y-4">
        <h2 id="faq-heading" className="text-lg font-semibold">
          Frequently asked questions
        </h2>
        <Input label="Search help" type="search" name="q" value={query} onChange={setQuery} placeholder="e.g. photo, password, confidence" />
        <div role="group" aria-label="FAQ categories" className="flex flex-wrap gap-2">
          {(['All', ...FAQ_CATEGORIES] as Filter[]).map((name) => (
            <Button
              key={name}
              variant="ghost"
              size="sm"
              ariaPressed={category === name}
              className={cn('!rounded-pill border-line-strong', category === name && '!border-primary-600 bg-primary-50 !text-primary-800 dark:bg-primary-500/20 dark:!text-primary-200')}
              onClick={() => setCategory(name)}
            >
              {name}
            </Button>
          ))}
        </div>
        <p role="status" className="text-sm text-ink-muted">
          {results.length === 1 ? '1 question' : `${results.length} questions`}
          {query.trim() ? ` match “${query.trim()}”` : ''}
        </p>
        {results.length === 0 ? (
          <Card>
            <EmptyState
              title="No matching questions"
              description="Try different words, or send us a message below."
              action={
                <Button variant="secondary" onClick={() => { setQuery(''); setCategory('All') }}>
                  Clear search
                </Button>
              }
            />
          </Card>
        ) : (
          <div className="space-y-3">
            {results.map((item) => (
              <Accordion key={item.id} title={item.question}>
                <p className="text-ink-muted">{item.answer}</p>
              </Accordion>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="tips-heading" className="space-y-4">
        <h2 id="tips-heading" className="text-lg font-semibold">
          Photo tips
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {PHOTO_TIPS.map((tip, i) => (
            <Reveal key={tip.id} delay={i * 0.05}>
              <Card className="flex h-full gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
                  <Icon icon={TIP_ICONS[tip.id as keyof typeof TIP_ICONS]} size="lg" />
                </span>
                <div>
                  <h3 className="font-semibold">{tip.title}</h3>
                  <p className="mt-1 text-sm text-ink-muted">{tip.body}</p>
                </div>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>

      <section aria-labelledby="contact-heading" className="space-y-4">
        <h2 id="contact-heading" className="text-lg font-semibold">
          Contact us
        </h2>
        <ContactForm />
      </section>
    </div>
  )
}
