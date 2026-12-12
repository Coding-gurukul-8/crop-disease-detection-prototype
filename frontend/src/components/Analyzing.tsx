import { useEffect, useState } from 'react'
import Spinner from '@/components/ui/Spinner'

const SUB_MESSAGES = ['Checking leaf texture…', 'Comparing with known diseases…', 'Preparing recommendations…']
const ROTATE_MS = 2000

/**
 * Full content-area loading state shown for the real duration of POST /predict.
 * It has no controls on purpose: nothing to click while the request is in flight.
 */
export default function Analyzing() {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % SUB_MESSAGES.length), ROTATE_MS)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
      <Spinner size="lg" />
      <h1 className="mt-6 text-2xl font-bold">Analyzing your photo…</h1>
      <p aria-live="polite" className="mt-2 text-neutral-600">
        {SUB_MESSAGES[index]}
      </p>
    </div>
  )
}
