import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import ConfidenceBar from '@/components/ConfidenceBar'
import RadialGauge from '@/components/RadialGauge'
import ProtectedRoute from '@/components/ProtectedRoute'
import Avatar from '@/components/ui/Avatar'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import Tabs from '@/components/ui/Tabs'
import { useAuthStore } from '@/store/authStore'
import type { UserProfile } from '@/types'

describe('Button', () => {
  it('calls onClick when enabled', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Go</Button>)
    await userEvent.click(screen.getByRole('button', { name: 'Go' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })
  it('never fires onClick when disabled', async () => {
    const onClick = vi.fn()
    render(<Button disabled onClick={onClick}>Go</Button>)
    await userEvent.click(screen.getByRole('button', { name: 'Go' }))
    expect(onClick).not.toHaveBeenCalled()
  })
  it('blocks clicks while loading and shows a spinner', async () => {
    const onClick = vi.fn()
    render(<Button loading onClick={onClick}>Save</Button>)
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toBeInTheDocument()
  })
})

describe('Input', () => {
  it('links the label and shows an error with aria-invalid', () => {
    render(<Input label="Email" value="" onChange={() => undefined} error="Enter a valid email address" />)
    const input = screen.getByLabelText('Email')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument()
  })
  it('translates validation keys passed as the error', () => {
    render(<Input label="Email" value="" onChange={() => undefined} error="validation.emailRequired" />)
    expect(screen.getByText('Email is required')).toBeInTheDocument()
  })
  it('is not marked invalid without an error', () => {
    render(<Input label="Name" value="" onChange={() => undefined} />)
    expect(screen.getByLabelText('Name')).not.toHaveAttribute('aria-invalid', 'true')
  })
})

describe('Avatar', () => {
  it('shows initials when there is no photo', () => {
    render(<Avatar name="Demo Farmer" photoUrl={null} />)
    expect(screen.getByText('DF')).toBeInTheDocument()
  })
  it('shows an image with the name as alt text when a photo exists', () => {
    render(<Avatar name="Demo Farmer" photoUrl="data:image/png;base64,AAAA" />)
    expect(screen.getByRole('img', { name: 'Demo Farmer' })).toBeInTheDocument()
  })
  it('falls back to "?" for an empty name and empty-string photo', () => {
    render(<Avatar name="" photoUrl="" />)
    expect(screen.getByText('?')).toBeInTheDocument()
  })
})

describe('ConfidenceBar', () => {
  const fill = (c: number) => {
    const { container, unmount } = render(<ConfidenceBar confidence={c} />)
    const cls = container.querySelector('[role="progressbar"] > div')?.className ?? ''
    unmount()
    return cls
  }
  it('uses primary / warning / danger colour bands (presentational)', () => {
    expect(fill(0.9)).toContain('bg-primary-600')
    expect(fill(0.75)).toContain('bg-warning-500')
    expect(fill(0.5)).toContain('bg-danger-500')
  })
  it('clamps out-of-range values and exposes aria values', () => {
    render(<ConfidenceBar confidence={1.7} />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
    expect(screen.getByText('100%')).toBeInTheDocument()
  })
})

describe('Modal', () => {
  function Harness({ onClose }: { onClose: () => void }) {
    return (
      <Modal open onClose={onClose} title="Confirm">
        <button>First</button>
        <button>Last</button>
      </Modal>
    )
  }
  it('renders an accessible dialog with its title', () => {
    render(<Harness onClose={() => undefined} />)
    expect(screen.getByRole('dialog', { name: 'Confirm' })).toHaveAttribute('aria-modal', 'true')
  })
  it('closes on Escape', async () => {
    const onClose = vi.fn()
    render(<Harness onClose={onClose} />)
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })
  it('keeps Tab focus inside the dialog', async () => {
    render(<><button>Outside</button><Harness onClose={() => undefined} /></>)
    const dialog = screen.getByRole('dialog')
    for (let i = 0; i < 6; i++) {
      await userEvent.tab()
      expect(dialog.contains(document.activeElement)).toBe(true)
    }
  })
})

describe('Tabs', () => {
  function Harness() {
    const [value, setValue] = useState('a')
    return (
      <MemoryRouter>
        <Tabs label="Demo" value={value} onChange={setValue} tabs={[
          { id: 'a', label: 'Alpha', content: <p>Alpha panel</p> },
          { id: 'b', label: 'Beta', content: <p>Beta panel</p> },
          { id: 'c', label: 'Gamma', content: <p>Gamma panel</p> },
        ]} />
      </MemoryRouter>
    )
  }
  it('moves between tabs with arrow keys, Home and End', async () => {
    render(<Harness />)
    screen.getByRole('tab', { name: 'Alpha' }).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByText('Beta panel')).toBeInTheDocument()
    await userEvent.keyboard('{End}')
    expect(screen.getByText('Gamma panel')).toBeInTheDocument()
    await userEvent.keyboard('{Home}')
    expect(screen.getByText('Alpha panel')).toBeInTheDocument()
  })
  it('wraps around from the first tab with ArrowLeft', async () => {
    render(<Harness />)
    screen.getByRole('tab', { name: 'Alpha' }).focus()
    await userEvent.keyboard('{ArrowLeft}')
    expect(screen.getByText('Gamma panel')).toBeInTheDocument()
  })
})

const user: UserProfile = {
  id: 1, name: 'Demo Farmer', email: 'demo@cropcare.app', phone: null, location: null,
  profile_photo_url: null, preferred_crops: [], created_at: '2026-01-01T00:00:00Z', last_login_at: null,
}

describe('ProtectedRoute', () => {
  const tree = (
    <MemoryRouter initialEntries={['/dashboard']}>
      <Routes>
        <Route path="/login" element={<p>Login page</p>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<p>Secret dashboard</p>} />
          <Route path="/welcome" element={<p>Welcome wizard</p>} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
  it('redirects logged-out visitors to /login', () => {
    useAuthStore.getState().logout()
    render(tree)
    expect(screen.getByText('Login page')).toBeInTheDocument()
    expect(screen.queryByText('Secret dashboard')).not.toBeInTheDocument()
  })
  it('lets a logged-in user through', () => {
    useAuthStore.getState().login(user, 'tok')
    render(tree)
    expect(screen.getByText('Secret dashboard')).toBeInTheDocument()
  })
  it('sends a not-yet-onboarded user to /welcome', () => {
    useAuthStore.getState().login({ ...user, onboarded: false }, 'tok')
    render(tree)
    expect(screen.getByText('Welcome wizard')).toBeInTheDocument()
  })
})

describe('accessibility (axe)', () => {
  it('Input with error has no violations', async () => {
    const { container } = render(<Input label="Email" value="" onChange={() => undefined} error="Enter a valid email address" />)
    expect((await axe(container)).violations).toEqual([])
  })
  it('Button + Avatar + ConfidenceBar have no violations', async () => {
    const { container } = render(
      <main>
        <Avatar name="Demo Farmer" photoUrl={null} />
        <ConfidenceBar confidence={0.82} />
        <Button>Scan now</Button>
      </main>,
    )
    expect((await axe(container)).violations).toEqual([])
  })
})

describe('regressions found by the accessibility audit', () => {
  it('RadialGauge names its image with the confidence value (label used to sit on a plain div)', () => {
    render(<RadialGauge confidence={0.88} animate={false} />)
    expect(screen.getByRole('img', { name: 'Confidence 88%' })).toBeInTheDocument()
  })
  it('a decorative Avatar is hidden from assistive tech so it cannot clash with its button label', () => {
    render(<button type="button" aria-label="Account menu"><Avatar name="Demo Farmer" decorative /></button>)
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Account menu' })).toBeInTheDocument()
  })
  it('a non-decorative Avatar still exposes the name', () => {
    render(<Avatar name="Demo Farmer" />)
    expect(screen.getByRole('img', { name: 'Demo Farmer' })).toBeInTheDocument()
  })
})
