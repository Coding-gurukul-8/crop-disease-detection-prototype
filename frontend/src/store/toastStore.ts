import { create } from 'zustand'

export type ToastType = 'success' | 'error' | 'info' | 'loading'

export interface ToastInput {
  type: ToastType
  message: string
  action?: { label: string; onClick: () => void }
}

export interface Toast extends ToastInput {
  id: number
  /** Milliseconds before auto-dismiss; 0 stays until replaced or closed. */
  duration: number
}

interface ToastState {
  toasts: Toast[]
  /** THE toast pattern for the whole app. */
  showToast: (toast: ToastInput) => number
  dismissToast: (id: number) => void
  pauseToast: (id: number) => void
  resumeToast: (id: number) => void
}

const MAX_VISIBLE = 3
let nextId = 1
const timers = new Map<number, { handle?: number; left: number; since: number }>()

// Deliberately not persisted: toasts are transient UI state.
export const useToastStore = create<ToastState>()((set, get) => ({
  toasts: [],
  showToast: (input) => {
    const id = nextId++
    const duration = input.type === 'loading' ? 0 : input.action ? 6000 : 4000
    const all = [...get().toasts, { ...input, id, duration }]
    const oldest = all.length > MAX_VISIBLE ? (all.find((t) => t.type !== 'loading') ?? all[0]) : undefined
    set({ toasts: all })
    if (oldest) get().dismissToast(oldest.id)
    if (duration) {
      timers.set(id, { left: duration, since: 0 })
      get().resumeToast(id)
    }
    return id
  },
  dismissToast: (id) => {
    window.clearTimeout(timers.get(id)?.handle)
    timers.delete(id)
    set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) }))
  },
  pauseToast: (id) => {
    const timer = timers.get(id)
    if (timer?.handle === undefined) return
    window.clearTimeout(timer.handle)
    timer.handle = undefined
    timer.left -= Date.now() - timer.since
  },
  resumeToast: (id) => {
    const timer = timers.get(id)
    if (!timer || timer.handle !== undefined) return
    timer.since = Date.now()
    timer.handle = window.setTimeout(() => get().dismissToast(id), timer.left)
  },
}))

export const toast = {
  async promise<T>(fn: () => Promise<T>, messages: { loading: string; success: string; error: (caught: unknown) => string }): Promise<T> {
    const { showToast, dismissToast } = useToastStore.getState()
    const id = showToast({ type: 'loading', message: messages.loading })
    try {
      const result = await fn()
      showToast({ type: 'success', message: messages.success })
      return result
    } catch (caught) {
      showToast({ type: 'error', message: messages.error(caught) })
      throw caught
    } finally {
      dismissToast(id)
    }
  },
}
