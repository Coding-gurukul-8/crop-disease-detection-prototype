import { useEffect, useState } from 'react'
import { usePrefersReducedMotion } from '@/utils/motion'

/** Counts from 0 to `target` once `active` becomes true. Reduced motion jumps straight to the target. */
export function useCountUp(target: number, active: boolean, durationMs = 1200): number {
  const reduced = usePrefersReducedMotion()
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!active || reduced) return
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min((now - start) / durationMs, 1)
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3)))) // ease-out cubic
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, active, reduced, durationMs])

  // Reduced motion: no animation, show the final number as soon as it is in view.
  return reduced && active ? target : value
}
