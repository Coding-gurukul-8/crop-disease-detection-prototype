import { create } from 'zustand'

export type ToastType = 'success' | 'error' | 'info'

export interface Toast {
  id: number
  type: ToastType
  message: string
}

interface ToastState {
  toasts: Toast[]
  /** THE toast pattern for the whole app. Auto-dismisses after 4 s. */
  showToast: (toast: { type: ToastType; message: string }) => void
  dismissToast: (id: number) => void
}

const AUTO_DISMISS_MS = 4000

let nextId = 1
const timers = new Map<number, number>()

// Deliberately not persisted: toasts are transient UI state.
export const useToastStore = create<ToastState>()((set, get) => ({
  toasts: [],
  showToast: ({ type, message }) => {
    const id = nextId++
    set((state) => ({ toasts: [...state.toasts, { id, type, message }] }))
    timers.set(
      id,
      window.setTimeout(() => get().dismissToast(id), AUTO_DISMISS_MS),
    )
  },
  dismissToast: (id) => {
    const timer = timers.get(id)
    if (timer !== undefined) {
      window.clearTimeout(timer)
      timers.delete(id)
    }
    set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) }))
  },
}))
