import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import DemoRoot from '@/components/demo/DemoRoot'
import PresenterChecklist from '@/components/demo/PresenterChecklist'
import SampleGallery from '@/components/demo/SampleGallery'
import ScriptViewer from '@/components/demo/ScriptViewer'
import { buildChecklist } from '@/components/demo/checklistSteps'
import { useDemoStore } from '@/components/demo/demoStore'
import { setOffline } from '@/components/demo/networkSim'
import NewScan from '@/pages/NewScan'
import Result from '@/pages/Result'
import { getMockScenario, loadPredictions, resetMockDb } from '@/services/mock/mockDb'
import { useAuthStore } from '@/store/authStore'
import { signInDemo, stubImagePipeline } from '@/test/helpers'

const initialDemoState = useDemoStore.getState()

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>
}

function renderDemo(ui = <DemoRoot />, path = '/dashboard') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Where />
      {ui}
    </MemoryRouter>,
  )
}

const chord = (code: string) =>
  act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code.slice(3).toLowerCase(), ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true })) })

beforeEach(() => {
  useDemoStore.setState({ ...initialDemoState, presenter: false, checklistOn: false, panelOpen: false, stepIndex: 0, legendHidden: false }, true)
  resetMockDb('active')
})

afterEach(() => {
  document.documentElement.style.fontSize = ''
  delete document.documentElement.dataset.presenter
  setOffline(false)
})

describe('Demo panel', () => {
  it('opens with Ctrl+Shift+D and from the corner handle, and closes with Escape', async () => {
    renderDemo()
    expect(screen.queryByRole('complementary', { name: 'Demo control panel' })).not.toBeInTheDocument()
    chord('KeyD')
    expect(await screen.findByRole('complementary', { name: 'Demo control panel' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('complementary', { name: 'Demo control panel' })).not.toBeInTheDocument())
    await userEvent.click(screen.getByRole('button', { name: /open demo panel/i }))
    expect(await screen.findByRole('complementary', { name: 'Demo control panel' })).toBeInTheDocument()
  })

  it('asks for confirmation before switching scenario, then re-seeds and signs in', async () => {
    renderDemo()
    chord('KeyD')
    await userEvent.click(await screen.findByRole('button', { name: /power user/i }))
    const dialog = await screen.findByRole('dialog', { name: /switch to power user/i })
    // Nothing has changed yet.
    expect(getMockScenario()).toBe('active')
    expect(loadPredictions()).toHaveLength(14)

    await userEvent.click(within(dialog).getByRole('button', { name: 'Switch scenario' }))
    await waitFor(() => expect(getMockScenario()).toBe('power'), { timeout: 8000 })
    expect(loadPredictions().length).toBeGreaterThanOrEqual(60)
    await waitFor(() => expect(useAuthStore.getState().isAuthenticated).toBe(true), { timeout: 8000 })
    expect(screen.getByTestId('where')).toHaveTextContent('/dashboard')
  }, 20_000)

  it('Cancel leaves the data alone', async () => {
    renderDemo()
    chord('KeyD')
    await userEvent.click(await screen.findByRole('button', { name: /fresh user/i }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: /cancel/i }))
    expect(getMockScenario()).toBe('active')
    expect(loadPredictions()).toHaveLength(14)
  })

  it('the Fresh scenario lands on the welcome wizard route', async () => {
    renderDemo()
    chord('KeyD')
    await userEvent.click(await screen.findByRole('button', { name: /fresh user/i }))
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Switch scenario' }))
    await waitFor(() => expect(screen.getByTestId('where')).toHaveTextContent('/welcome'), { timeout: 8000 })
    expect(loadPredictions()).toEqual([])
    expect(useAuthStore.getState().user?.onboarded).toBe(false)
  }, 20_000)

  it('Offline toggle makes the app see a dead connection and turning it off restores it', async () => {
    renderDemo()
    chord('KeyD')
    await userEvent.click(await screen.findByRole('switch', { name: /^offline$/i }))
    expect(navigator.onLine).toBe(false)
    await userEvent.click(screen.getByRole('switch', { name: /^offline$/i }))
    expect(navigator.onLine).toBe(true)
  })
})

describe('Presenter mode', () => {
  it('Ctrl+Shift+P enlarges the base font by 8%, marks the page, shows the legend and toggles back', async () => {
    renderDemo()
    chord('KeyP')
    expect(document.documentElement.style.fontSize).toBe('108%')
    expect(document.documentElement.dataset.presenter).toBe('true')
    expect(await screen.findByRole('note', { name: /presenter key legend/i })).toBeInTheDocument()
    chord('KeyP')
    expect(document.documentElement.style.fontSize).toBe('')
    expect(document.documentElement.dataset.presenter).toBeUndefined()
    expect(screen.queryByRole('note', { name: /presenter key legend/i })).not.toBeInTheDocument()
  })

  it('marks the corner handle as demo chrome so presenter CSS can hide it', () => {
    renderDemo()
    expect(screen.getByRole('button', { name: /open demo panel/i })).toHaveAttribute('data-demo-chrome')
  })
})

describe('Presenter checklist', () => {
  it('is off by default and has a 10 and a 3 minute version', () => {
    expect(useDemoStore.getState().checklistOn).toBe(false)
    expect(buildChecklist('10', 'active').length).toBeGreaterThan(buildChecklist('3', 'active').length)
    expect(buildChecklist('10', 'fresh')[0]!.id).toBe('welcome')
  })

  it('suggests the next action, "Go there" navigates and PageDown advances', async () => {
    renderDemo(<PresenterChecklist />, '/dashboard')
    const first = buildChecklist('10', 'active')
    expect(await screen.findByRole('heading', { name: first[0]!.title })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /go there/i }))
    expect(screen.getByTestId('where')).toHaveTextContent(first[0]!.route!)
    await userEvent.click(screen.getByRole('button', { name: /done, next/i }))
    expect(screen.getByRole('heading', { name: first[1]!.title })).toBeInTheDocument()
    await userEvent.keyboard('{PageDown}')
    expect(screen.getByRole('heading', { name: first[2]!.title })).toBeInTheDocument()
    await userEvent.keyboard('{PageUp}')
    expect(screen.getByRole('heading', { name: first[1]!.title })).toBeInTheDocument()
  })
})

// jsdom's Blob does not work with Node's Response, so fake the tiny part of fetch() that the gallery uses.
function stubSampleFetch(status: number) {
  const body = new Blob([new Uint8Array([255, 216, 255, 224, 1, 2, 3])])
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: status === 200, status, blob: () => Promise.resolve(body) })))
}

describe('Try a sample', () => {
  beforeEach(() => {
    stubImagePipeline()
    useAuthStore.getState().logout()
    // Serve each sample as a few bytes, like the static file server would.
    stubSampleFetch(200)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('hands the page a File named after the sample, typed as a JPEG', async () => {
    const onPick = vi.fn<(file: File) => void>()
    render(<SampleGallery onPick={onPick} />)
    expect(screen.getAllByRole('button', { name: /^try sample/i })).toHaveLength(6)
    await userEvent.click(screen.getByRole('button', { name: /tomato leaf/i }))
    await waitFor(() => expect(onPick).toHaveBeenCalledTimes(1))
    expect(onPick.mock.calls[0]![0].name).toBe('tomato_blight.jpg')
    expect(onPick.mock.calls[0]![0].type).toBe('image/jpeg')
  })

  it('shows an error instead of crashing when a sample cannot be loaded', async () => {
    stubSampleFetch(404)
    render(<SampleGallery onPick={vi.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: /tomato leaf/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not be loaded/i)
  })

  it('one click on the Scan page runs a full scan and lands on the matching result', async () => {
    await signInDemo()
    render(
      <MemoryRouter initialEntries={['/scan']}>
        <Routes>
          <Route path="/scan" element={<NewScan />} />
          <Route path="/scan/result/:id" element={<Result />} />
        </Routes>
      </MemoryRouter>,
    )
    await userEvent.click(await screen.findByRole('button', { name: /try sample: tomato leaf/i }))
    // No Review / Analyze clicks: the sample goes straight through.
    expect(await screen.findByRole('heading', { level: 1, name: /late blight/i }, { timeout: 25_000 })).toBeInTheDocument()
    expect(loadPredictions().some((p) => p.disease === 'Late Blight' && p.id > 14)).toBe(true)
  }, 40_000)

  it('when offline it only loads the sample, so the offline queue can be shown', async () => {
    await signInDemo()
    setOffline(true)
    render(
      <MemoryRouter initialEntries={['/scan']}>
        <Routes><Route path="/scan" element={<NewScan />} /></Routes>
      </MemoryRouter>,
    )
    await userEvent.click(await screen.findByRole('button', { name: /try sample: tomato leaf/i }))
    expect(await screen.findByRole('button', { name: 'Analyze' })).toBeEnabled()
    expect(loadPredictions()).toHaveLength(14)
  })

})

describe('DEMO_SCRIPT viewer', () => {
  it('renders the real script, including its tables, checklist items and headings', async () => {
    render(<ScriptViewer open onClose={() => undefined} />)
    const dialog = await screen.findByRole('dialog', { name: 'DEMO_SCRIPT.md' })
    expect(within(dialog).getByRole('heading', { name: /pre-presentation checklist/i })).toBeInTheDocument()
    expect(within(dialog).getByRole('heading', { name: /10-minute run/i })).toBeInTheDocument()
    expect(within(dialog).getByRole('heading', { name: /3-minute run/i })).toBeInTheDocument()
    expect(within(dialog).getAllByRole('table').length).toBeGreaterThanOrEqual(5)
    expect(within(dialog).getByText(/clear the cache/i)).toBeInTheDocument()
    expect(within(dialog).getByText(/projector/i, { selector: 'li' })).toBeInTheDocument()
  })
})
