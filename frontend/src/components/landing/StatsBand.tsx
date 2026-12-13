import { useInView } from 'framer-motion'
import { useRef } from 'react'
import { useCountUp } from '@/hooks/useCountUp'

// PROTOTYPE SAMPLE DATA. Replace with real figures (or remove the band) before launch.
const STATS = [
  { label: 'Leaves scanned', value: 12480, suffix: '' },
  { label: 'Farmers helped', value: 1250, suffix: '+' },
  { label: 'Average time to result', value: 3, suffix: ' sec' },
  { label: 'Conditions covered', value: 8, suffix: '' },
] as const

function Stat({ label, value, suffix, active }: { label: string; value: number; suffix: string; active: boolean }) {
  const shown = useCountUp(value, active)
  return (
    <div className="text-center">
      <dt className="text-sm text-primary-100">{label}</dt>
      <dd className="mt-1 text-4xl font-bold tabular-nums">
        {shown.toLocaleString('en-IN')}
        {suffix}
      </dd>
    </div>
  )
}

export default function StatsBand() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -80px 0px' })

  return (
    <section aria-labelledby="stats-heading" className="bg-hero-gradient py-14 text-white">
      <div ref={ref} className="mx-auto max-w-page px-4 sm:px-6">
        <h2 id="stats-heading" className="sr-only">
          CropCare in numbers
        </h2>
        <dl className="grid grid-cols-2 gap-8 lg:grid-cols-4">
          {STATS.map((stat) => (
            <Stat key={stat.label} {...stat} active={inView} />
          ))}
        </dl>
        <p className="mt-8 text-center text-xs font-medium uppercase tracking-wide text-primary-100">Prototype sample data</p>
      </div>
    </section>
  )
}
