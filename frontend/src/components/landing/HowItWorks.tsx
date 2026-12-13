import { Camera, ClipboardCheck, ScanSearch } from 'lucide-react'
import Reveal from '@/components/motion/Reveal'
import Icon from '@/components/ui/Icon'

const STEPS = [
  { icon: Camera, title: 'Snap', body: 'Take or upload a clear photo of one leaf, ideally in daylight.' },
  { icon: ScanSearch, title: 'Analyze', body: 'CropCare checks the leaf and shows the most likely problem with a confidence score.' },
  { icon: ClipboardCheck, title: 'Act', body: 'Follow plain-language prevention and management steps, and keep the result in your history.' },
] as const

export default function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-20 py-16 sm:py-20">
      <div className="mx-auto max-w-page px-4 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 id="how-heading" className="text-3xl font-bold tracking-tight">
            How it works
          </h2>
          <p className="mt-3 text-ink-muted">From leaf to answer in three simple steps.</p>
        </Reveal>
        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title}>
              <Reveal delay={i * 0.1} className="h-full">
                <div className="relative h-full rounded-xl2 border border-line bg-surface p-6 shadow-soft">
                  <span className="absolute right-5 top-4 text-5xl font-bold text-line-strong" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
                    <Icon icon={step.icon} size="lg" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold">
                    <span className="sr-only">Step {i + 1}: </span>
                    {step.title}
                  </h3>
                  <p className="mt-2 text-ink-muted">{step.body}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
