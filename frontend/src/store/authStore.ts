import { safeLocalStorage } from '@/utils/safeStorage'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { UserProfile } from '@/types'

interface AuthState {
  user: UserProfile | null
  token: string | null
  isAuthenticated: boolean
  /** Sets user, token and isAuthenticated together in one update. */
  login: (user: UserProfile, token: string) => void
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
      login: (user, token) => set({ user, token, isAuthenticated: true }),
      logout: () => {
        set({ user: null, token: null, isAuthenticated: false })
        // set() re-persists the logged-out state; remove the stored entry entirely.
        useAuthStore.persist.clearStorage()
      },
      setUser: (user) => set({ user }),
    }),
    {
      name: 'crop-disease-auth',
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
)
