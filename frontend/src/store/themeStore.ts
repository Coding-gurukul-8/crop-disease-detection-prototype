import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemeMode = 'light' | 'dark' | 'system'
export type DensityMode = 'comfortable' | 'compact'
export type AccentMode = 'forest' | 'emerald' | 'teal'
type Resolved = 'light' | 'dark'

interface ThemeState {
  mode: ThemeMode
  resolved: Resolved
  density: DensityMode
  accent: AccentMode
  setMode: (mode: ThemeMode) => void
  setDensity: (density: DensityMode) => void
  setAccent: (accent: AccentMode) => void
  applySettings: (settings: { theme: ThemeMode; density: DensityMode; accent: AccentMode }) => void
}

const media = window.matchMedia('(prefers-color-scheme: dark)')
const resolve = (mode: ThemeMode): Resolved =>
  mode === 'system' ? (media.matches ? 'dark' : 'light') : mode

function apply(state: Pick<ThemeState, 'resolved' | 'density' | 'accent'>) {
  const root = document.documentElement
  root.classList.toggle('dark', state.resolved === 'dark')
  root.dataset.density = state.density
  root.dataset.accent = state.accent
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', state.resolved)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', state.resolved === 'dark' ? '#0B1410' : '#F8FAF9')
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      mode: 'system', resolved: resolve('system'), density: 'comfortable', accent: 'forest',
      setMode: (mode) => set({ mode, resolved: resolve(mode) }),
      setDensity: (density) => set({ density }),
      setAccent: (accent) => set({ accent }),
      applySettings: ({ theme, density, accent }) => set({ mode: theme, resolved: resolve(theme), density, accent }),
    }),
    { name: 'cropcare-theme', partialize: ({ mode, density, accent }) => ({ mode, density, accent }) },
  ),
)

useThemeStore.subscribe((state) => apply(state))
useThemeStore.setState({ resolved: resolve(useThemeStore.getState().mode) })
apply(useThemeStore.getState())
media.addEventListener('change', () => {
  const { mode } = useThemeStore.getState()
  useThemeStore.setState({ resolved: resolve(mode) })
})
