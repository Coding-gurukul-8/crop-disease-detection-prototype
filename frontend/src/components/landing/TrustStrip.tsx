import { Smartphone, Sprout, Gift } from 'lucide-react'
import Icon from '@/components/ui/Icon'

// PLACEHOLDER: replace with the real launch region before going public.
const REGION = 'West Bengal and eastern India'

const POINTS = [
  { icon: Gift, text: 'Free to try' },
  { icon: Smartphone, text: 'Works in any phone browser' },
  { icon: Sprout, text: 'Made for small and mid-size farms' },
] as const

export default function TrustStrip() {
  return (
    <section aria-label="Who CropCare is for" className="border-y border-line bg-surface">
      <div className="mx-auto flex max-w-page flex-col items-center justify-between gap-4 px-4 py-6 sm:px-6 lg:flex-row">
        <p className="text-center font-semibold text-ink">Built for farmers in {REGION}</p>
        <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          {POINTS.map(({ icon, text }) => (
            <li key={text} className="flex items-center gap-2 text-sm text-ink-muted">
              <Icon icon={icon} size="sm" className="text-primary-600 dark:text-primary-300" />
              {text}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
