import { useMemo } from 'react'
import Reveal from '@/components/motion/Reveal'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import Skeleton from '@/components/ui/Skeleton'
import Button from '@/components/ui/Button'
import { useFetch } from '@/hooks/useFetch'
import { fetchDiseases } from '@/services/api'
import type { Disease } from '@/types'
import { cropEmoji, groupByCrop } from '@/utils/diseases'

function CropPills({ diseases, hidden = false }: { diseases: Disease[]; hidden?: boolean }) {
  const crops = useMemo(() => groupByCrop(diseases), [diseases])
  return (
    <ul aria-hidden={hidden || undefined} className={`flex shrink-0 gap-4 pr-4 ${hidden ? 'motion-reduce:hidden' : ''}`}>
      {crops.map(([crop, items]) => (
        <li key={crop} className="flex items-center gap-3 whitespace-nowrap rounded-pill border border-line bg-surface px-5 py-3 shadow-soft">
          <span aria-hidden="true" className="text-2xl">
            {cropEmoji(crop)}
          </span>
          <span className="font-semibold">{crop}</span>
          <span className="text-sm text-ink-muted">{items.length} conditions</span>
        </li>
      ))}
    </ul>
  )
}

/** Crops come from GET /diseases (public). The track is duplicated so the loop is seamless; the copy is hidden from assistive tech. */
export default function CropMarquee() {
  const { state, reload } = useFetch(fetchDiseases)

  return (
    <section id="crops" aria-labelledby="crops-heading" className="scroll-mt-20 py-16 sm:py-20">
      <div className="mx-auto max-w-page px-4 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 id="crops-heading" className="text-3xl font-bold tracking-tight">
            Supported crops
          </h2>
          <p className="mt-3 text-ink-muted">A starter set today, with more on the way.</p>
        </Reveal>
      </div>
      <div className="mt-10">
        {state.status === 'loading' && (
          <div role="status" aria-label="Loading supported crops" className="mx-auto flex max-w-page gap-4 overflow-hidden px-4 sm:px-6">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-14 w-56 shrink-0 rounded-pill" />
            ))}
          </div>
        )}
        {state.status === 'error' && <ErrorState message={state.message} onRetry={reload} />}
        {state.status === 'success' && state.data.length === 0 && (
          <EmptyState title="No supported crops listed yet" action={<Button variant="secondary" onClick={reload}>Refresh</Button>} />
        )}
        {state.status === 'success' && state.data.length > 0 && (
          <div className="overflow-x-auto motion-safe:overflow-hidden">
            <div className="flex w-max motion-safe:animate-marquee motion-safe:hover:[animation-play-state:paused] px-4">
              <CropPills diseases={state.data} />
              <CropPills diseases={state.data} hidden />
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
