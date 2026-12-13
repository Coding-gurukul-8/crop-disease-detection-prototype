import Reveal from '@/components/motion/Reveal'
import Accordion from '@/components/ui/Accordion'
import Button from '@/components/ui/Button'
import { FAQ_ITEMS } from '@/content/helpContent'

const FEATURED = ['what-is', 'cost', 'crops', 'light', 'accurate', 'reset']
const items = FEATURED.flatMap((id) => FAQ_ITEMS.filter((item) => item.id === id))

export default function LandingFaq() {
  return (
    <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-20 bg-surface-muted py-16 sm:py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Reveal className="text-center">
          <h2 id="faq-heading" className="text-3xl font-bold tracking-tight">
            Frequently asked questions
          </h2>
        </Reveal>
        <Reveal className="mt-10 space-y-3">
          {items.map((item) => (
            <Accordion key={item.id} title={item.question}>
              <p className="text-ink-muted">{item.answer}</p>
            </Accordion>
          ))}
        </Reveal>
        <div className="mt-8 text-center">
          <Button to="/help" variant="secondary">
            Visit the Help Center
          </Button>
        </div>
      </div>
    </section>
  )
}
