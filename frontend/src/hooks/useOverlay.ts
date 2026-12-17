import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE = 'a[href],button:not(:disabled),input:not(:disabled),select,textarea,[tabindex]:not([tabindex="-1"])'

/** Focus trap, Escape, scroll lock and focus return, shared by Modal and Drawer. */
export function useOverlay(open: boolean, ref: RefObject<HTMLDivElement | null>, onClose: () => void, closeOnEscape = true) {
  const latest = useRef({ onClose, closeOnEscape })
  useEffect(() => {
    latest.current = { onClose, closeOnEscape }
  })

  useEffect(() => {
    if (!open) return
    const trigger = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    ref.current?.focus()

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && latest.current.closeOnEscape) latest.current.onClose()
      if (event.key !== 'Tab' || !ref.current) return
      const items = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      const inside = active !== ref.current && ref.current.contains(active)
      if (!first || !last) event.preventDefault()
      else if (event.shiftKey && (!inside || active === first)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (active === last || !ref.current.contains(active))) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      if (trigger instanceof HTMLElement) trigger.focus()
    }
  }, [open, ref])
}
