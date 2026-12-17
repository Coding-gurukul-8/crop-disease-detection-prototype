import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { axe } from 'vitest-axe'
import { beforeEach, describe, expect, it } from 'vitest'
import Login from '@/pages/Login'
import Signup from '@/pages/Signup'
import { useAuthStore } from '@/store/authStore'

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/dashboard" element={<p>Dashboard reached</p>} />
        <Route path="/welcome" element={<p>Welcome reached</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Login page (integration, mock API)', () => {
  beforeEach(() => useAuthStore.getState().logout())

  it('shows field errors and makes no API call for empty input', async () => {
    renderLogin()
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByText('Email is required')).toBeInTheDocument()
    expect(screen.getByText('Password is required')).toBeInTheDocument()
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
  })

  it('shows the generic message for a wrong password', async () => {
    renderLogin()
    await userEvent.type(screen.getByLabelText(/email/i), 'demo@cropcare.app')
    await userEvent.type(screen.getByLabelText(/^password/i), 'Wrong@9999')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByText('Incorrect email or password', {}, { timeout: 6000 })).toBeInTheDocument()
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
  })

  it('logs the demo user in and stores token + profile', async () => {
    renderLogin()
    await userEvent.type(screen.getByLabelText(/email/i), 'demo@cropcare.app')
    await userEvent.type(screen.getByLabelText(/^password/i), 'Demo@1234')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    await waitFor(() => expect(useAuthStore.getState().isAuthenticated).toBe(true), { timeout: 8000 })
    const state = useAuthStore.getState()
    expect(state.token).toMatch(/^mock\./)
    expect(state.user?.email).toBe('demo@cropcare.app')
  })

  it('clears the server error as soon as the user edits a field', async () => {
    renderLogin()
    await userEvent.type(screen.getByLabelText(/email/i), 'demo@cropcare.app')
    await userEvent.type(screen.getByLabelText(/^password/i), 'Wrong@9999')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    await screen.findByText('Incorrect email or password', {}, { timeout: 6000 })
    await userEvent.type(screen.getByLabelText(/^password/i), 'x')
    expect(screen.queryByText('Incorrect email or password')).not.toBeInTheDocument()
  })

  it('has no serious axe violations', async () => {
    const { container } = renderLogin()
    await screen.findByRole('button', { name: 'Log in' })
    const results = await axe(container, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } })
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
  })
})

describe('Signup page (integration, mock API)', () => {
  it('shows "Email is already registered" for the demo email', async () => {
    render(<MemoryRouter initialEntries={['/signup']}><Routes><Route path="/signup" element={<Signup />} /></Routes></MemoryRouter>)
    await userEvent.type(screen.getByLabelText(/full name|^name/i), 'Dup User')
    await userEvent.type(screen.getByLabelText(/email/i), 'demo@cropcare.app')
    const passwords = screen.getAllByLabelText(/password/i, { selector: 'input' })
    await userEvent.type(passwords[0] as HTMLElement, 'Passw0rd!')
    await userEvent.type(passwords[1] as HTMLElement, 'Passw0rd!')
    await userEvent.click(screen.getByRole('button', { name: 'Create your account' }))
    expect(await screen.findByText('Email is already registered', {}, { timeout: 6000 })).toBeInTheDocument()
  })
})
