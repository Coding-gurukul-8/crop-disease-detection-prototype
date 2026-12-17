// Guided "autopilot": a checklist overlay that suggests the next demo action. It never clicks anything for you;
// "Go there" only navigates. Off by default; switch it on in the demo panel.
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '@/components/ui/Button'
import { buildChecklist } from '@/components/demo/checklistSteps'
import { useDemoStore } from '@/components/demo/demoStore'
import { getDemoScenario } from '@/services/api'
import type { DemoScenario } from '@/services/mock/demoKeys'

export default function PresenterChecklist() {
  const navigate = useNavigate()
  const { checklistLength, stepIndex, setStepIndex, setChecklistOn, setPanelOpen } = useDemoStore()
  const [scenario, setScenario] = useState<DemoScenario>('active')

  useEffect(() => {
    void getDemoScenario().then(setScenario)
    const refresh = () => void getDemoScenario().then(setScenario)
    window.addEventListener('cropcare:demo-scenario', refresh)
    return () => window.removeEventListener('cropcare:demo-scenario', refresh)
  }, [])

  const steps = useMemo(() => buildChecklist(checklistLength, scenario), [checklistLength, scenario])
  const index = Math.min(Math.max(stepIndex, 0), steps.length - 1)
  const step = steps[index]!
  const done = stepIndex >= steps.length
  const upcoming = steps.slice(index + 1, index + 3)

  const next = () => setStepIndex(Math.min(steps.length, index + 1))
  const back = () => setStepIndex(Math.max(0, index - 1))

  // Clicker keys: PageDown / PageUp (what most presentation remotes send).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      const target = event.target
      if (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]')) return
      if (event.key === 'PageDown') { event.preventDefault(); setStepIndex(Math.min(steps.length, index + 1)) }
      if (event.key === 'PageUp') { event.preventDefault(); setStepIndex(Math.max(0, index - 1)) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, steps.length, setStepIndex])

  const goThere = () => {
    if (step.panel) setPanelOpen(true)
    if (step.route) navigate(step.route)
  }

  return (
    <aside
      aria-label="Presenter checklist"
      className="no-print fixed bottom-12 left-3 z-bar w-80 max-w-checklist rounded-xl2 border border-line bg-surface-overlay p-4 text-ink shadow-lift"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            Presenter checklist · {checklistLength} min
          </p>
          <p className="text-xs text-ink-muted" aria-live="polite">
            {done ? 'All steps done' : `Step ${index + 1} of ${steps.length} · at ${step.at}`}
          </p>
        </div>
        <Button variant="ghost" size="sm" ariaLabel="Close presenter checklist" onClick={() => setChecklistOn(false)}>×</Button>
      </div>

      {done ? (
        <div className="mt-3 space-y-3">
          <p className="font-semibold">That is the end of the script.</p>
          <Button variant="secondary" size="sm" onClick={() => setStepIndex(0)}>Start again</Button>
        </div>
      ) : (
        <>
          <h2 className="mt-3 font-semibold">{step.title}</h2>
          <p className="mt-1 text-sm"><span className="font-medium">Do:</span> {step.action}</p>
          <p className="mt-1 text-sm text-ink-muted"><span className="font-medium">Say:</span> {step.say}</p>
          {upcoming.length > 0 && (
            <p className="mt-3 text-xs text-ink-muted">Next: {upcoming.map((s) => s.title).join(' → ')}</p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {(step.route || step.panel) && <Button size="sm" onClick={goThere}>{step.panel ? 'Open panel' : 'Go there'}</Button>}
            <Button size="sm" variant="secondary" onClick={next}>{index === steps.length - 1 ? 'Finish' : 'Done, next'}</Button>
            <Button size="sm" variant="ghost" disabled={index === 0} onClick={back}>Back</Button>
          </div>
        </>
      )}
    </aside>
  )
}
