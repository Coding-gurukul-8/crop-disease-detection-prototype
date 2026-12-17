import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface TourState {
  /** Persisted: once true the tour never starts by itself again (refresh-safe). */
  seen: boolean
  /** Not persisted: whether the spotlight is showing right now. */
  running: boolean
  /** Starts the tour. Without `force` it does nothing if the tour was already seen. */
  start: (force?: boolean) => void
  /** Closes the tour (finish, skip or Escape) and remembers that it was seen. */
  finish: () => void
}

export const useTourStore = create<TourState>()(
  persist(
    (set, get) => ({
      seen: false,
      running: false,
      start: (force = false) => {
        if (force || !get().seen) set({ running: true })
      },
      finish: () => set({ running: false, seen: true }),
    }),
    { name: 'cropcare-tour', partialize: ({ seen }) => ({ seen }) },
  ),
)
