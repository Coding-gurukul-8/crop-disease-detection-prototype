import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemeMode = 'light' | 'dark' | 'system'
type Resolved = 'light' | 'dark'

interface ThemeState {
  mode: ThemeMode
  resolved: Resolved
  setMode: (mode: ThemeMode) => void
}

const media = window.matchMedia('(prefers-color-scheme: dark)')
const resolve = (mode: ThemeMode): Resolved =>
  mode === 'system' ? (media.matches ? 'dark' : 'light') : mode

function apply(resolved: Resolved) {
  document.documentElement.classList.toggle('dark', resolved === 'dark')
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', resolved)
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', resolved === 'dark' ? '#0B1410' : '#F8FAF9')
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      mode: 'system',
      resolved: resolve('system'),
      setMode: (mode) => set({ mode, resolved: resolve(mode) }),
    }),
    { name: 'cropcare-theme', partialize: ({ mode }) => ({ mode }) },
  ),
)

// localStorage hydrates synchronously, so the stored mode is already available here.
useThemeStore.subscribe((state) => apply(state.resolved))
useThemeStore.setState({ resolved: resolve(useThemeStore.getState().mode) })
media.addEventListener('change', () => {
  const { mode } = useThemeStore.getState()
  useThemeStore.setState({ resolved: resolve(mode) })
})
