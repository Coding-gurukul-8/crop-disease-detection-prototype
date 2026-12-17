import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import Layout from '@/components/Layout'
import Dashboard from '@/pages/Dashboard'
import History from '@/pages/History'
import Landing from '@/pages/Landing'
import Profile from '@/pages/Profile'
import Result from '@/pages/Result'
import { useAuthStore } from '@/store/authStore'
import { useThemeStore } from '@/store/themeStore'
import { createScan, signInDemo, stubImagePipeline } from '@/test/helpers'

// jsdom has no layout engine, so colour contrast cannot be computed here (see A11Y_REPORT.md).
// "region" is off because each page is rendered alone, without the surrounding app shell test.
const AXE_OPTIONS = { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } }
const SERIOUS = new Set(['serious', 'critical'])

async function audit(container: HTMLElement): Promise<string[]> {
  const results = await axe(container, AXE_OPTIONS)
  return results.violations
    .filter((v) => SERIOUS.has(v.impact ?? ''))
    .map((v) => `${v.id} (${v.impact}): ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)
}

function renderAuthed(path: string, ui: React.ReactElement, route: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<Layout />}>
          <Route path={route} element={ui} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

let scanId = 0

beforeAll(async () => {
  stubImagePipeline()
})

afterEach(() => {
  useThemeStore.getState().setMode('light')
  useAuthStore.getState().logout()
})

describe.each(['light', 'dark'] as const)('axe: serious/critical violations (%s theme)', (theme) => {
  const prepare = async () => {
    await signInDemo()
    scanId = (await createScan('tomato_late_blight.jpg')).id
    useThemeStore.getState().setMode(theme)
  }

  it('Landing', async () => {
    useThemeStore.getState().setMode(theme)
    const { container } = render(<MemoryRouter><Landing /></MemoryRouter>)
    await screen.findByRole('main')
    expect(await audit(container)).toEqual([])
  })

  it('Dashboard', async () => {
    await prepare()
    const { container } = renderAuthed('/dashboard', <Dashboard />, '/dashboard')
    await screen.findByRole('main')
    await screen.findAllByText(/tomato/i, {}, { timeout: 8000 })
    expect(await audit(container)).toEqual([])
  })

  it('Result', async () => {
    await prepare()
    const { container } = renderAuthed(`/scan/result/${scanId}`, <Result />, '/scan/result/:id')
    await screen.findAllByRole('heading', { level: 1 }, { timeout: 8000 })
    expect(await audit(container)).toEqual([])
  })

  it('History', async () => {
    await prepare()
    const { container } = renderAuthed('/history', <History />, '/history')
    await screen.findByRole('main')
    await screen.findAllByText(/tomato/i, {}, { timeout: 8000 })
    expect(await audit(container)).toEqual([])
  })

  it('Profile', async () => {
    await prepare()
    const { container } = renderAuthed('/profile', <Profile />, '/profile')
    await screen.findByRole('main')
    expect(await audit(container)).toEqual([])
  })
})
