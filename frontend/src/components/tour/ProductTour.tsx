import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import Button from '@/components/ui/Button'
import { useAuth } from '@/hooks/useAuth'
import { useTourStore } from '@/store/tourStore'
import { usePrefersReducedMotion } from '@/utils/motion'

interface TourStep {
  /** Value of the element's data-tour attribute; null means a centred card with no spotlight. */
  target: string | null
  title: string
  body: string
}

const STEPS: TourStep[] = [
  { target: 'new-scan', title: 'Start a new scan', body: 'Tap here to photograph or upload a leaf. You get a diagnosis in seconds.' },
  { target: 'stats', title: 'Your numbers at a glance', body: 'Total scans, diseases found and healthy plants confirmed, all in one row.' },
  { target: 'recent-scans', title: 'Recent scans', body: 'Your latest results live here. Open any row to see symptoms and what to do next.' },
  { target: 'notifications', title: 'Notifications', body: 'Scan results, weather alerts and tips show up under the bell.' },
  { target: 'theme', title: 'Light, dark or system', body: 'Switch the look of CropCare whenever you like. It remembers your choice.' },
  // The command palette is not built yet, so this step is a plain hint (no spotlight).
  { target: null, title: 'Keyboard shortcuts are coming', body: 'A command palette for jumping anywhere with Ctrl/Cmd + K will land in a later update. You can replay this tour any time from Profile or the Help page.' },
]

const PAD = 6
const POPOVER_WIDTH = 320
const POPOVER_HEIGHT_GUESS = 220

/** Mounted once by Layout. Shows the spotlight only while the store says running and the dashboard is open. */
export default function ProductTour() {
  const running = useTourStore((state) => state.running)
  const { isAuthenticated } = useAuth()
  const { pathname } = useLocation()
  if (!running || !isAuthenticated || pathname !== '/dashboard') return null
  return <TourOverlay />
}

function TourOverlay() {
  const finish = useTourStore((state) => state.finish)
  const reduced = usePrefersReducedMotion()
  const titleId = useId()
  const bodyId = useId()
  const popRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [measured, setMeasured] = useState<{ target: string | null; rect: DOMRect } | null>(null)
  const step = STEPS[index] as TourStep
  // Only trust a measurement taken for the current step (no stale spotlight while the next one is located).
  const rect = measured && measured.target === step.target ? measured.rect : null
  const last = index === STEPS.length - 1

  const find = useCallback(() => (step.target ? document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`) : null), [step.target])

  // Bring the target into view and measure it. The page may still be mounting, so retry briefly.
  useEffect(() => {
    let tries = 0
    let timer = 0
    const locate = () => {
      const el = find()
      if (el) {
        el.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' })
        setMeasured({ target: step.target, rect: el.getBoundingClientRect() })
      } else if (step.target && tries < 15) {
        tries += 1
        timer = window.setTimeout(locate, 100)
      }
    }
    timer = window.setTimeout(locate, 0)
    return () => window.clearTimeout(timer)
  }, [find, step.target, reduced])

  // Keep the spotlight glued to its target while scrolling or resizing.
  useEffect(() => {
    let frame = 0
    const remeasure = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const el = find()
        if (el) setMeasured({ target: step.target, rect: el.getBoundingClientRect() })
      })
    }
    window.addEventListener('resize', remeasure)
    window.addEventListener('scroll', remeasure, true)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', remeasure)
      window.removeEventListener('scroll', remeasure, true)
    }
  }, [find, step.target])

  // Focus management: remember the opener, focus the primary action on every step, restore on close.
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    return () => {
      if (opener && document.contains(opener)) opener.focus()
    }
  }, [])
  useEffect(() => {
    const buttons = popRef.current?.querySelectorAll<HTMLElement>('button')
    buttons?.[buttons.length - 1]?.focus()
  }, [index])

  const next = useCallback(() => (last ? finish() : setIndex((i) => i + 1)), [last, finish])
  const back = useCallback(() => setIndex((i) => Math.max(i - 1, 0)), [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        finish()
      } else if (event.key === 'ArrowRight') next()
      else if (event.key === 'ArrowLeft') back()
      else if (event.key === 'Tab') {
        const buttons = [...(popRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? [])]
        const first = buttons[0]
        const end = buttons[buttons.length - 1]
        if (!first || !end) return
        const active = document.activeElement
        if (!popRef.current?.contains(active)) {
          event.preventDefault()
          first.focus()
        } else if (event.shiftKey && active === first) {
          event.preventDefault()
          end.focus()
        } else if (!event.shiftKey && active === end) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [finish, next, back])

  const vw = window.innerWidth
  const vh = window.innerHeight
  const width = Math.min(POPOVER_WIDTH, vw - 16)
  let popStyle: React.CSSProperties | undefined
  if (rect) {
    const left = Math.min(Math.max(rect.left, 8), vw - width - 8)
    const below = rect.bottom + PAD + 12 + POPOVER_HEIGHT_GUESS < vh
    popStyle = below ? { left, top: rect.bottom + PAD + 12, width } : { left, bottom: vh - rect.top + PAD + 12, width }
  }

  const dim = 'absolute bg-ink/60'
  return (
    <div className="fixed inset-0 z-tour no-print" data-testid="product-tour">
      {rect ? (
        <>
          <div className={dim} style={{ left: 0, right: 0, top: 0, height: Math.max(rect.top - PAD, 0) }} />
          <div className={dim} style={{ left: 0, right: 0, top: rect.bottom + PAD, bottom: 0 }} />
          <div className={dim} style={{ left: 0, width: Math.max(rect.left - PAD, 0), top: rect.top - PAD, height: rect.height + PAD * 2 }} />
          <div className={dim} style={{ left: rect.right + PAD, right: 0, top: rect.top - PAD, height: rect.height + PAD * 2 }} />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute rounded-lg ring-2 ring-primary-400"
            style={{ left: rect.left - PAD, top: rect.top - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 }}
          />
        </>
      ) : (
        <div className={`${dim} inset-0`} />
      )}

      <div className={rect ? undefined : 'absolute inset-0 flex items-center justify-center p-4'}>
        <div
          ref={popRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={bodyId}
          style={popStyle}
          className={`${rect ? 'absolute' : 'relative w-full max-w-sm'} rounded-card border border-line bg-surface-overlay p-4 text-ink shadow-lift`}
        >
          <p className="text-xs font-medium text-ink-muted" aria-live="polite">
            Step {index + 1} of {STEPS.length}
          </p>
          <h2 id={titleId} className="mt-1 text-base font-semibold">
            {step.title}
          </h2>
          <p id={bodyId} className="mt-1 text-sm text-ink-muted">
            {step.body}
          </p>
          <div className="mt-4 flex items-center justify-between gap-2">
            <Button variant="ghost" size="sm" onClick={finish}>
              Skip
            </Button>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" disabled={index === 0} onClick={back}>
                Back
              </Button>
              <Button size="sm" onClick={next}>
                {last ? 'Done' : 'Next'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
