import { useCallback, useState } from 'react'

const CELEBRATION_MS = 600

/** Shows a short success state before a redirect. `celebrate()` resolves when the moment is over. */
export function useCelebration() {
  const [celebrating, setCelebrating] = useState(false)
  const celebrate = useCallback(async () => {
    setCelebrating(true)
    await new Promise<void>((resolve) => window.setTimeout(resolve, CELEBRATION_MS))
  }, [])
  return { celebrating, celebrate }
}
