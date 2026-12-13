import { ClipboardList, History, Languages, Map, WifiOff, Zap } from 'lucide-react'
import Reveal from '@/components/motion/Reveal'
import Badge from '@/components/ui/Badge'
import Card from '@/components/ui/Card'
import Icon from '@/components/ui/Icon'

// `soon` features are on the roadmap but not built yet: they carry a visible "Coming soon" badge.
// Flip to 'live' when the matching prompt (fields, language, offline) ships.
const FEATURES = [
  { icon: Zap, title: 'Instant diagnosis', body: 'Upload a leaf photo and get the likely disease and a confidence score in seconds.', status: 'live' },
  { icon: ClipboardList, title: 'Treatment plans', body: 'Clear prevention and management steps for every result, in plain language.', status: 'live' },
  { icon: History, title: 'Scan history', body: 'Every scan is saved so you can compare, filter and revisit past results.', status: 'live' },
  { icon: Map, title: 'Field tracking', body: 'Group scans by field and watch how each plot is doing over time.', status: 'soon' },
  { icon: Languages, title: 'Multilingual', body: 'Use CropCare in English, Hindi or Bengali.', status: 'soon' },
  { icon: WifiOff, title: 'Works offline', body: 'Keep scanning with a weak signal and sync when you are back online.', status: 'soon' },
] as const

export default function FeatureGrid() {
  return (
    <section id="features" aria-labelledby="features-heading" className="scroll-mt-20 bg-surface-muted py-16 sm:py-20">
      <div className="mx-auto max-w-page px-4 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 id="features-heading" className="text-3xl font-bold tracking-tight">
            Everything you need to look after your crop
          </h2>
        </Reveal>
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, i) => (
            <li key={feature.title}>
              <Reveal delay={(i % 3) * 0.08} className="h-full">
                <Card className="h-full">
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
                      <Icon icon={feature.icon} />
                    </span>
                    {feature.status === 'soon' && <Badge tone="info">Coming soon</Badge>}
                  </div>
                  <h3 className="mt-4 text-lg font-semibold">{feature.title}</h3>
                  <p className="mt-2 text-sm text-ink-muted">{feature.body}</p>
                </Card>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
