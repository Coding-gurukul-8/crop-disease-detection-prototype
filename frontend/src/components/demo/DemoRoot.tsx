// Mounts all demo chrome: corner handle, control panel, presenter mode, legend and checklist.
// App.tsx lazy-loads this behind a build-time flag, so none of it exists in a build with mock mode off.
import { lazy, Suspense, useEffect } from 'react'
import '@/components/demo/presenter.css'
import { FlaskConical } from 'lucide-react'
import { useDemoStore } from '@/components/demo/demoStore'
import { restoreNetworkSimulation } from '@/components/demo/networkSim'
import Button from '@/components/ui/Button'
import { useToastStore } from '@/store/toastStore'

const DemoPanel = lazy(() => import('@/components/demo/DemoPanel'))
const PresenterChecklist = lazy(() => import('@/components/demo/PresenterChecklist'))

const PRESENTER_FONT = '108%' // +8% on the base size; the UI is rem-based, so everything scales.

function PresenterLegend() {
  const setLegendHidden = useDemoStore((s) => s.setLegendHidden)
  return (
    <div role="note" aria-label="Presenter key legend" className="no-print fixed bottom-2 left-1/2 z-bar flex max-w-legend -translate-x-1/2 items-center gap-2 rounded-pill bg-ink/85 px-3 py-1 text-xs text-ink-inverse shadow-soft">
      <span>
        <kbd>Ctrl+Shift+P</kbd> exit · <kbd>Ctrl+Shift+D</kbd> panel · <kbd>PgDn</kbd>/<kbd>PgUp</kbd> checklist · <kbd>Ctrl+K</kbd> search · <kbd>N</kbd> new scan · <kbd>G</kbd> then <kbd>D</kbd>/<kbd>S</kbd>/<kbd>H</kbd> jump · <kbd>T</kbd> theme
      </span>
      <Button variant="ghost" size="sm" ariaLabel="Hide key legend" className="!min-h-0 !px-1.5 !py-0 !text-ink-inverse" onClick={() => setLegendHidden(true)}>×</Button>
    </div>
  )
}

export default function DemoRoot() {
  const { presenter, checklistOn, panelOpen, legendHidden, setPanelOpen, setPresenter } = useDemoStore()

  useEffect(() => { restoreNetworkSimulation() }, [])

  // Presenter mode: marker for CSS (hides demo chrome) and Tooltip (no delay), plus the larger base font.
  useEffect(() => {
    const root = document.documentElement
    if (presenter) {
      root.dataset.presenter = 'true'
      root.style.fontSize = PRESENTER_FONT
    }
    return () => {
      delete root.dataset.presenter
      root.style.fontSize = ''
    }
  }, [presenter])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && !event.altKey) {
        if (event.code === 'KeyD') {
          event.preventDefault()
          const { panelOpen: open, setPanelOpen: set } = useDemoStore.getState()
          set(!open)
        } else if (event.code === 'KeyP') {
          event.preventDefault()
          const next = !useDemoStore.getState().presenter
          setPresenter(next)
          useToastStore.getState().showToast({ type: 'info', message: next ? 'Presenter mode on. Press Ctrl+Shift+P to leave it.' : 'Presenter mode off.' })
        }
        return
      }
      if (event.key === 'Escape' && useDemoStore.getState().panelOpen && !document.querySelector('[role="dialog"][aria-modal="true"]')) {
        setPanelOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [setPanelOpen, setPresenter])

  return (
    <>
      {!panelOpen && (
        <Button variant="bare"
          type="button"
          dataDemoChrome
          ariaLabel="Open demo panel (Ctrl+Shift+D)"
          onClick={() => setPanelOpen(true)}
          className="no-print fixed bottom-2 left-2 z-bar flex h-7 w-7 items-center justify-center rounded-full bg-ink/70 text-ink-inverse opacity-40 transition hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          <FlaskConical size={14} aria-hidden="true" />
        </Button>
      )}
      <Suspense fallback={null}>
        {panelOpen && <DemoPanel />}
        {checklistOn && <PresenterChecklist />}
      </Suspense>
      {presenter && !legendHidden && <PresenterLegend />}
    </>
  )
}
