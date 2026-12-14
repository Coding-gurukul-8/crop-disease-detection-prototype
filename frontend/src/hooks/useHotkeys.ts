import { useEffect } from 'react'

interface HotkeyOptions {
  onOpenPalette: () => void
  onOpenShortcuts: () => void
  onNavigate: (path: string) => void
  onNewScan: () => void
  onToggleTheme: () => void
  modalOpen: boolean
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return Boolean(
    target.isContentEditable ||
    target.closest('input, textarea, select, [role="textbox"], [contenteditable="true"]'),
  )
}

/** Global authenticated-app shortcuts. Inputs and open dialogs are left alone. */
export function useHotkeys({
  onOpenPalette,
  onOpenShortcuts,
  onNavigate,
  onNewScan,
  onToggleTheme,
  modalOpen,
}: HotkeyOptions) {
  useEffect(() => {
    let waitingForG = false
    let sequenceTimer: ReturnType<typeof window.setTimeout> | undefined

    const clearSequence = () => {
      waitingForG = false
      if (sequenceTimer) window.clearTimeout(sequenceTimer)
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        clearSequence()
        return
      }

      if (modalOpen || isTypingTarget(event.target)) return

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        onOpenPalette()
        clearSequence()
        return
      }

      if (event.ctrlKey || event.metaKey || event.altKey) return

      if (event.key === '/') {
        event.preventDefault()
        onOpenPalette()
        clearSequence()
        return
      }

      if (event.key === '?') {
        event.preventDefault()
        onOpenShortcuts()
        clearSequence()
        return
      }

      const key = event.key.toLowerCase()

      if (waitingForG) {
        clearSequence()
        const destinations: Record<string, string> = {
          d: '/dashboard',
          s: '/scan',
          h: '/history',
        }
        if (destinations[key]) {
          event.preventDefault()
          onNavigate(destinations[key])
        }
        return
      }

      if (key === 'g') {
        waitingForG = true
        sequenceTimer = window.setTimeout(clearSequence, 1200)
        return
      }

      if (key === 'n') {
        event.preventDefault()
        onNewScan()
      } else if (key === 't') {
        event.preventDefault()
        onToggleTheme()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      clearSequence()
    }
  }, [modalOpen, onOpenPalette, onOpenShortcuts, onNavigate, onNewScan, onToggleTheme])
}