// Demo control panel (mock mode only). Opens with Ctrl+Shift+D or the corner handle.
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '@/components/ui/Button'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import SegmentedControl from '@/components/ui/SegmentedControl'
import Switch from '@/components/ui/Switch'
import {
  clearNetworkSimulation,
  readNetworkState,
  setFailNext,
  setForceUncertain,
  setOffline,
  setSpeed,
  type NetworkSpeed,
} from '@/components/demo/networkSim'
import { useDemoStore, type ScriptLength } from '@/components/demo/demoStore'
import { useReplayTour } from '@/hooks/useReplayTour'
import { fetchCurrentUser, getDemoScenario, loginUser, resetDemoData } from '@/services/api'
import { DEMO_SCENARIOS, type DemoScenario } from '@/services/mock/demoKeys'
import { useAssistantStore } from '@/store/assistantStore'
import { useAuthStore } from '@/store/authStore'
import { LANGUAGES, useLanguageStore } from '@/store/languageStore'
import { useThemeStore, type ThemeMode } from '@/store/themeStore'
import { useToastStore } from '@/store/toastStore'
import { useTourStore } from '@/store/tourStore'
import type { LanguageCode } from '@/types'
import { DEMO_EMAIL, DEMO_PASSWORD } from '@/utils/demoAccount'

const ScriptViewer = lazy(() => import('@/components/demo/ScriptViewer'))

const SCENARIOS: Record<DemoScenario, { title: string; blurb: string }> = {
  fresh: { title: 'Fresh user', blurb: 'No scans or fields. Starts at the welcome wizard.' },
  active: { title: 'Active farmer', blurb: '14 scans over 30 days, 3 fields. The default.' },
  power: { title: 'Power user', blurb: '64 scans over 90 days, 5 fields, many tags and notes.' },
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line py-3">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">{title}</h3>
      <div className="space-y-1">{children}</div>
    </section>
  )
}

export default function DemoPanel() {
  const navigate = useNavigate()
  const showToast = useToastStore((s) => s.showToast)
  const user = useAuthStore((s) => s.user)
  const replayTour = useReplayTour()
  const { presenter, checklistOn, checklistLength, setPresenter, setChecklistOn, setChecklistLength, setPanelOpen, setScriptOpen, scriptOpen } = useDemoStore()
  const language = useLanguageStore((s) => s.language)
  const setLanguage = useLanguageStore((s) => s.setLanguage)
  const themeMode = useThemeStore((s) => s.mode)
  const setThemeMode = useThemeStore((s) => s.setMode)

  const ref = useRef<HTMLElement>(null)
  const [scenario, setScenario] = useState<DemoScenario>('active')
  const [pending, setPending] = useState<DemoScenario | null>(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [net, setNet] = useState(readNetworkState)

  useEffect(() => {
    void getDemoScenario().then(setScenario)
    setNet(readNetworkState())
    ref.current?.focus()
  }, [])

  /** Re-seeds `target`, clears every simulation flag and signs in as the demo user, with no logged-out flash. */
  const apply = async (target: DemoScenario) => {
    clearNetworkSimulation()
    setNet(readNetworkState())
    await resetDemoData(target)
    useAssistantStore.getState().clearMessages('1')
    // Fresh user should meet the tour after onboarding; the others should not be interrupted by it.
    useTourStore.setState({ seen: target !== 'fresh', running: false })
    useDemoStore.getState().setStepIndex(0)
    const { access_token } = await loginUser({ email: DEMO_EMAIL, password: DEMO_PASSWORD })
    const profile = await fetchCurrentUser(access_token)
    useAuthStore.getState().logout() // wipes the previous user's offline caches
    useAuthStore.getState().login(profile, access_token)
    setScenario(target)
    window.dispatchEvent(new Event('cropcare:demo-scenario'))
    navigate(target === 'fresh' ? '/welcome' : '/dashboard', { replace: true })
    showToast({ type: 'success', message: `${SCENARIOS[target].title} loaded.` })
  }

  const refreshNet = () => setNet(readNetworkState())

  return (
    <aside
      ref={ref}
      tabIndex={-1}
      aria-label="Demo control panel"
      className="no-print fixed bottom-0 right-0 top-0 z-modal flex w-panel max-w-full flex-col overflow-y-auto border-l border-line bg-surface-overlay px-4 pb-6 pt-4 text-sm text-ink shadow-lift focus:outline-none"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Demo controls</h2>
        <Button variant="ghost" size="sm" ariaLabel="Close demo panel" onClick={() => setPanelOpen(false)}>×</Button>
      </div>
      <p className="mt-1 text-xs text-ink-muted">Ctrl+Shift+D toggles this panel. Ctrl+Shift+P toggles presenter mode.</p>

      <Section title="Scenario">
        {DEMO_SCENARIOS.map((id) => (
          <Button
            key={id}
            variant={id === scenario ? 'primary' : 'secondary'}
            fullWidth
            ariaPressed={id === scenario}
            className="!justify-start !text-left"
            onClick={() => (id === scenario ? setResetOpen(true) : setPending(id))}
          >
            <span className="block">
              <span className="block font-semibold">{SCENARIOS[id].title}{id === scenario ? ' (current)' : ''}</span>
              <span className="block text-xs font-normal opacity-80">{SCENARIOS[id].blurb}</span>
            </span>
          </Button>
        ))}
      </Section>

      <Section title="Network">
        <SegmentedControl<NetworkSpeed>
          label="Network speed"
          value={net.speed}
          options={[{ value: 'normal', label: 'Normal' }, { value: 'slow3g', label: 'Slow 3G (×4)' }]}
          onChange={(speed) => { setSpeed(speed); refreshNet() }}
        />
        <Switch label="Offline" checked={net.offline} onChange={(on) => { setOffline(on); refreshNet() }} />
        <Switch label="Fail next scan" checked={net.failNext} onChange={(on) => { setFailNext(on); refreshNet() }} />
        <Switch label="Next scan is uncertain" checked={net.forceUncertain} onChange={(on) => { setForceUncertain(on); refreshNet() }} />
      </Section>

      <Section title="Quick toggles">
        <SegmentedControl<LanguageCode>
          label="Language"
          value={language}
          options={LANGUAGES.map((l) => ({ value: l.value, label: l.label }))}
          onChange={setLanguage}
        />
        <div>
          <SegmentedControl<ThemeMode>
            label="Theme"
            value={themeMode}
            options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'System' }]}
            onChange={setThemeMode}
          />
        </div>
      </Section>

      <Section title="Presenting">
        <Switch label="Presenter mode" checked={presenter} onChange={setPresenter} />
        <Switch label="Presenter checklist" checked={checklistOn} onChange={setChecklistOn} />
        {checklistOn && (
          <SegmentedControl<ScriptLength>
            label="Checklist length"
            value={checklistLength}
            options={[{ value: '10', label: '10 minutes' }, { value: '3', label: '3 minutes' }]}
            onChange={setChecklistLength}
          />
        )}
      </Section>

      <Section title="Actions">
        <Button variant="secondary" fullWidth onClick={() => setResetOpen(true)}>Reset demo data</Button>
        <Button variant="secondary" fullWidth disabled={!user} onClick={() => { setPanelOpen(false); replayTour() }}>
          {user ? 'Replay tour' : 'Replay tour (log in first)'}
        </Button>
        <Button variant="secondary" fullWidth onClick={() => setScriptOpen(true)}>Open DEMO_SCRIPT</Button>
      </Section>

      <ConfirmDialog
        open={pending !== null}
        onClose={() => setPending(null)}
        title={`Switch to ${pending ? SCENARIOS[pending].title : ''}?`}
        message="This replaces all demo data (scans, fields, notes, AgriBot chat), clears the network simulation and signs you in again."
        tone="danger"
        confirmLabel="Switch scenario"
        onConfirm={async () => { if (pending) await apply(pending) }}
      />
      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset demo data?"
        message={`This restores the ${SCENARIOS[scenario].title} data, clears the network simulation and signs you in again. Your demo changes are lost.`}
        tone="danger"
        confirmLabel="Reset data"
        onConfirm={() => apply(scenario)}
      />
      {scriptOpen && (
        <Suspense fallback={null}>
          <ScriptViewer open={scriptOpen} onClose={() => setScriptOpen(false)} />
        </Suspense>
      )}
    </aside>
  )
}
