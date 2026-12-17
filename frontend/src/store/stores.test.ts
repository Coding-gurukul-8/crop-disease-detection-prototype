import { beforeEach, describe, expect, it } from 'vitest'
import { useAuthStore } from '@/store/authStore'
import { useThemeStore } from '@/store/themeStore'
import { useToastStore } from '@/store/toastStore'
import type { UserProfile } from '@/types'

const user: UserProfile = {
  id: 1, name: 'Demo Farmer', email: 'demo@cropcare.app', phone: null, location: null,
  profile_photo_url: null, preferred_crops: [], created_at: '2026-01-01T00:00:00Z', last_login_at: null,
}

describe('authStore', () => {
  beforeEach(() => useAuthStore.getState().logout())

  it('login sets user, token and isAuthenticated together', () => {
    useAuthStore.getState().login(user, 'tok')
    const s = useAuthStore.getState()
    expect([s.user?.id, s.token, s.isAuthenticated]).toEqual([1, 'tok', true])
  })
  it('logout resets everything and clears persisted storage', () => {
    useAuthStore.getState().login(user, 'tok')
    useAuthStore.getState().logout()
    const s = useAuthStore.getState()
    expect([s.user, s.token, s.isAuthenticated]).toEqual([null, null, false])
    expect(localStorage.getItem('crop-disease-auth')).toBeNull()
  })
  it('setUser changes only the user', () => {
    useAuthStore.getState().login(user, 'tok')
    useAuthStore.getState().setUser({ ...user, name: 'New Name' })
    const s = useAuthStore.getState()
    expect(s.user?.name).toBe('New Name')
    expect(s.token).toBe('tok')
    expect(s.isAuthenticated).toBe(true)
  })
  it('login with remember=false keeps the session out of localStorage', () => {
    useAuthStore.getState().login(user, 'tok', false)
    expect(localStorage.getItem('crop-disease-auth')).toBeNull()
    expect(sessionStorage.getItem('crop-disease-auth')).not.toBeNull()
  })
})

describe('toastStore', () => {
  beforeEach(() => useToastStore.setState({ toasts: [] }))

  it('showToast adds a toast with the old {type, message} API', () => {
    const id = useToastStore.getState().showToast({ type: 'success', message: 'Saved' })
    expect(useToastStore.getState().toasts.find((t) => t.id === id)?.message).toBe('Saved')
  })
  it('dismissToast removes it', () => {
    const id = useToastStore.getState().showToast({ type: 'info', message: 'Hi' })
    useToastStore.getState().dismissToast(id)
    expect(useToastStore.getState().toasts).toHaveLength(0)
  })
  it('keeps at most 3 toasts visible', () => {
    for (let i = 0; i < 5; i++) useToastStore.getState().showToast({ type: 'info', message: `m${i}` })
    expect(useToastStore.getState().toasts.length).toBeLessThanOrEqual(3)
  })
  it('loading toasts do not auto-dismiss (duration 0)', () => {
    const id = useToastStore.getState().showToast({ type: 'loading', message: 'Working' })
    expect(useToastStore.getState().toasts.find((t) => t.id === id)?.duration).toBe(0)
  })
})

describe('themeStore', () => {
  it('dark mode adds the dark class on <html>, light removes it', () => {
    useThemeStore.getState().setMode('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    useThemeStore.getState().setMode('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })
  it('system mode resolves from the OS preference (light in this test env)', () => {
    useThemeStore.getState().setMode('system')
    expect(useThemeStore.getState().resolved).toBe('light')
  })
  it('accent and density are applied as data attributes', () => {
    useThemeStore.getState().setAccent('teal')
    useThemeStore.getState().setDensity('compact')
    expect(document.documentElement.dataset.accent).toBe('teal')
    expect(document.documentElement.dataset.density).toBe('compact')
  })
})
