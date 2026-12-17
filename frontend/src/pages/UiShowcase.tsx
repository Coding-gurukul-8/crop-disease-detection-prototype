import OverlayShowcase from '@/components/OverlayShowcase'
import TokenSwatches from '@/components/TokenSwatches'
// TEMPORARY showcase for Prompt 3 (route /__ui). Removed when the real pages land.
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useState } from 'react'
import Avatar from '@/components/ui/Avatar'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import Spinner from '@/components/ui/Spinner'
import { apiGet, apiPost, apiPostFormData, ApiError } from '@/services/api'
import { useAuthStore } from '@/store/authStore'
import type { Prediction, Token, UserProfile } from '@/types'
import { formatDate, formatPercent, timeAgo } from '@/utils/format'

// 1x1 transparent-ish green PNG so "valid URL" renders without network access.
const OK_IMG =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="%2352B788"/><circle cx="40" cy="40" r="20" fill="%23D8F3DC"/></svg>'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="mb-6">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </Card>
  )
}

async function makeTestFile(name: string): Promise<File> {
  const canvas = document.createElement('canvas')
  canvas.width = 800
  canvas.height = 600
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = 'green'
    ctx.fillRect(0, 0, 800, 600)
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  return new File([blob ?? new Blob()], name, { type: 'image/png' })
}

// TEMPORARY (Prompt 4): proves api.ts -> mock works. Removed with this page.
function ApiPlayground() {
  const [output, setOutput] = useState('Click a button…')

  const run = async (fn: () => Promise<unknown>) => {
    setOutput('Running…')
    try {
      setOutput(JSON.stringify(await fn(), null, 2))
    } catch (e) {
      setOutput(e instanceof ApiError ? `ApiError ${e.status} ${e.errorCode}: ${e.detail}` : String(e))
    }
  }

  const token = useAuthStore((state) => state.token)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const userName = useAuthStore((state) => state.user?.name ?? null)

  const login = (password: string) => async () => {
    const t = await apiPost<Token>('/auth/login', { email: 'demo@cropcare.app', password })
    // Temporary hack: api.ts reads the token from the store, so seed it before fetching the profile.
    useAuthStore.setState({ token: t.access_token })
    try {
      const me = await apiGet<UserProfile>('/users/me')
      useAuthStore.getState().login(me, t.access_token)
      return me
    } catch (e) {
      useAuthStore.getState().logout()
      throw e
    }
  }

  return (
    <Section title="API playground (mock)">
      <Button size="sm" onClick={() => void run(login('Demo@1234'))}>Login ok</Button>
      <Button size="sm" variant="secondary" onClick={() => void run(login('wrong'))}>Login wrong</Button>
      <Button size="sm" variant="ghost" onClick={() => useAuthStore.getState().logout()}>Logout</Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => {
          const u = useAuthStore.getState().user
          if (u) useAuthStore.getState().setUser({ ...u, name: `${u.name}!` })
        }}
      >
        setUser (append !)
      </Button>
      <Button size="sm" variant="ghost" onClick={() => useAuthStore.setState({ token: 'mock.999.1' })}>
        Corrupt token
      </Button>
      <p className="w-full text-xs text-neutral-600" data-testid="auth-status">
        auth: {String(isAuthenticated)} | user: {userName ?? 'none'} | token: {token ?? 'none'}
      </p>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => void run(() => apiGet('/predictions/history?page=1&page_size=5&sort_by=created_at&sort_order=desc'))}
      >
        History (5)
      </Button>
      <Button size="sm" variant="secondary" onClick={() => void run(() => apiGet('/users/me/stats'))}>Stats</Button>
      <Button
        size="sm"
        variant="secondary"
        onClick={() =>
          void run(async () => {
            const fd = new FormData()
            fd.append('file', await makeTestFile('tomato_uncertain.png'))
            const p = await apiPostFormData<Prediction>('/predict', fd)
            return { ...p, image_url: p.image_url ? `${p.image_url.slice(0, 30)}…` : null }
          })
        }
      >
        Predict (uncertain tomato)
      </Button>
      <pre className="max-h-64 w-full overflow-auto rounded-lg bg-neutral-100 p-3 text-xs">{output}</pre>
    </Section>
  )
}

export default function UiShowcase() {
  useDocumentTitle('UI showcase — CropCare')
  const [twoHoursAgo] = useState(() => new Date(Date.now() - 2 * 3_600_000).toISOString())
  const [clicks, setClicks] = useState(0)
  const [disabledClicks, setDisabledClicks] = useState(0)
  const [loading, setLoading] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const emailError = email && !email.includes('@') ? 'Enter a valid email address' : undefined

  const toggleLoading = () => {
    setLoading(true)
    window.setTimeout(() => setLoading(false), 2000)
  }

  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="mb-6 text-2xl font-bold">UI primitives showcase</h1>

      <Section title="Button variants">
        <Button onClick={() => setClicks((c) => c + 1)}>Primary</Button>
        <Button variant="secondary" onClick={() => setClicks((c) => c + 1)}>
          Secondary
        </Button>
        <Button variant="ghost" onClick={() => setClicks((c) => c + 1)}>
          Ghost
        </Button>
        <span className="text-sm text-neutral-600">Clicks: {clicks}</span>
      </Section>

      <Section title="Button sizes">
        <Button size="sm">Small</Button>
        <Button size="md">Medium</Button>
        <Button size="lg">Large</Button>
      </Section>

      <Section title="Disabled (must never fire)">
        <Button disabled onClick={() => setDisabledClicks((c) => c + 1)}>
          Disabled primary
        </Button>
        <Button variant="secondary" disabled onClick={() => setDisabledClicks((c) => c + 1)}>
          Disabled secondary
        </Button>
        <span className="text-sm text-neutral-600">Fired: {disabledClicks} (should stay 0)</span>
      </Section>

      <Section title="Loading (no size change) + full width">
        <Button loading={loading} onClick={toggleLoading}>
          Analyze photo
        </Button>
        <Button variant="secondary" loading>
          Saving
        </Button>
        <Button variant="ghost" loading>
          Ghost
        </Button>
        <Button fullWidth type="submit">
          Full width submit
        </Button>
      </Section>

      <Section title="Spinner">
        <Spinner size="sm" />
        <Spinner size="md" />
        <Spinner size="lg" />
      </Section>

      <Section title="Input">
        <div className="grid w-full gap-4 sm:grid-cols-2">
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={setEmail}
            error={emailError}
            placeholder="you@example.com"
            required
            autoComplete="email"
          />
          <Input label="Password" type="password" value={password} onChange={setPassword} />
          <Input label="Always-error field" value="" onChange={() => undefined} error="This field is required" />
        </div>
      </Section>

      <Section title="Avatar">
        {(
          [
            ['Valid URL', OK_IMG, 'Asha Patel'],
            ['null', null, 'Asha Patel'],
            ['Empty string', '', 'Ravi Kumar Singh'],
            ['One word', undefined, 'Meera'],
            ['Two words', undefined, 'jane doe'],
            ['Empty name', undefined, '   '],
            ['Broken URL', 'https://invalid.invalid/x.png', 'Broken Link'],
          ] as const
        ).map(([label, url, name]) => (
          <div key={label} className="flex flex-col items-center gap-1 text-xs text-neutral-600">
            <Avatar photoUrl={url} name={name} size="lg" />
            {label}
          </div>
        ))}
        <Avatar name="Asha Patel" size="sm" />
        <Avatar name="Asha Patel" size="md" />
      </Section>

      <ApiPlayground />

      <Section title="Format helpers">
        <span>{formatPercent(0.874)}</span>
        <span>{formatDate('2026-12-12T10:00:00Z')}</span>
        <span>{timeAgo(twoHoursAgo)}</span>
      </Section>
      <OverlayShowcase />
      <TokenSwatches />
    </main>
  )
}
