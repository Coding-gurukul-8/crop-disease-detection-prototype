import LeafPattern from '@/components/brand/LeafPattern'
import TryDemoButton from '@/components/landing/TryDemoButton'
import Reveal from '@/components/motion/Reveal'
import Button from '@/components/ui/Button'
import { USE_MOCK } from '@/services/api'

// The gradient is dark green in both themes, so these overrides are theme-independent.
const onGradient = '!border-primary-50 !text-primary-50 hover:!bg-primary-50/10'

export default function FinalCta() {
  return (
    <section aria-labelledby="cta-heading" className="px-4 py-16 sm:px-6 sm:py-20">
      <Reveal className="relative mx-auto max-w-page overflow-hidden rounded-xl2 bg-hero-gradient px-6 py-14 text-center text-white sm:px-12">
        <LeafPattern className="text-primary-50 opacity-10" />
        <div className="relative space-y-6">
          <h2 id="cta-heading" className="text-3xl font-bold tracking-tight sm:text-4xl">
            Ready to protect your harvest?
          </h2>
          <p className="mx-auto max-w-xl text-primary-100">Create a free account and run your first scan in under a minute.</p>
          <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row">
            <Button to="/signup" size="lg" className="!bg-primary-50 !text-primary-900 hover:!bg-primary-100">
              Get started free
            </Button>
            {USE_MOCK ? (
              <TryDemoButton className={onGradient} />
            ) : (
              <Button to="/login" size="lg" variant="secondary" className={onGradient}>
                Log in
              </Button>
            )}
          </div>
        </div>
      </Reveal>
    </section>
  )
}
