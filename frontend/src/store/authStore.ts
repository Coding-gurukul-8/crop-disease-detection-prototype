import { safeLocalStorage, safeSessionStorage } from '@/utils/safeStorage'
import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import type { UserProfile } from '@/types'
import { clearOfflineScans } from '@/services/offlineScanQueue'
import { clearUserOfflineApiCache } from '@/services/offlineApiCache'

type Target = 'local' | 'session'

// "Remember me" decides where the session lives: localStorage survives closing the tab,
// sessionStorage does not. The adapter finds a stored session in either place on load.
let target: Target = 'local'

const rememberAdapter: StateStorage = {
  getItem: (name) => {
    const remembered = safeLocalStorage.getItem(name)
    if (remembered !== null) {
      target = 'local'
      return remembered
    }
    const sessionOnly = safeSessionStorage.getItem(name)
    if (sessionOnly !== null) target = 'session'
    return sessionOnly
  },
  setItem: (name, value) => {
    const [keep, drop] = target === 'local' ? [safeLocalStorage, safeSessionStorage] : [safeSessionStorage, safeLocalStorage]
    keep.setItem(name, value)
    drop.removeItem(name)
  },
  removeItem: (name) => {
    safeLocalStorage.removeItem(name)
    safeSessionStorage.removeItem(name)
  },
}

interface AuthState {
  user: UserProfile | null
  token: string | null
  isAuthenticated: boolean
  /** Sets user, token and isAuthenticated together. `remember` false keeps the session in sessionStorage only. */
  login: (user: UserProfile, token: string, remember?: boolean) => void
  /** Resets all auth state and wipes the persisted copy. */
  logout: () => void
  /** Updates only the user (e.g. after a profile edit); token and isAuthenticated are untouched. */
  setUser: (user: UserProfile) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      login: (user, token, remember = true) => {
        target = remember ? 'local' : 'session' // must be set before set() persists
        set({ user, token, isAuthenticated: true })
      },
      logout: () => {
        const currentUserId = useAuthStore.getState().user?.id
        if (currentUserId !== undefined && currentUserId !== null) {
          clearUserOfflineApiCache(String(currentUserId))
          void clearOfflineScans(String(currentUserId)).catch((error) => {
            console.error('Could not clear offline scans on logout:', error)
          })
        }
        set({ user: null, token: null, isAuthenticated: false })
        // set() re-persists the logged-out state; remove the stored entry entirely.
        useAuthStore.persist.clearStorage()
        target = 'local'
      },
      setUser: (user) => set({ user }),
    }),
    {
      name: 'crop-disease-auth',
      storage: createJSONStorage(() => rememberAdapter),
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
)

