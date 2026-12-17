import { motion } from 'framer-motion'
import { usePrefersReducedMotion } from '@/utils/motion'

const LEAF = 'M24 66C20 38 38 20 72 20c0 34-20 52-48 46Z'

/** Check-leaf illustration shown for ~600 ms after a successful login/signup. Covers the form panel. */
export default function SuccessCelebration({ message }: { message: string }) {
  const reduced = usePrefersReducedMotion()
  const draw = (delay: number) => ({
    initial: { pathLength: reduced ? 1 : 0 },
    animate: { pathLength: 1 },
    transition: { duration: reduced ? 0 : 0.35, delay: reduced ? 0 : delay },
  })
  return (
    <div role="status" className="absolute inset-0 z-raised flex flex-col items-center justify-center gap-3 bg-surface">
      <svg viewBox="0 0 96 96" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-24 w-24 text-primary-600 dark:text-primary-300">
        <motion.path d={LEAF} {...draw(0)} />
        <motion.path d="M36 50l10 10 18-20" {...draw(0.25)} />
      </svg>
      <p className="text-lg font-semibold text-ink">{message}</p>
    </div>
  )
}
