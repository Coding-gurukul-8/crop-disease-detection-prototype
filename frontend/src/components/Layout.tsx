
import { lazy, Suspense, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import type { ReactNode } from 'react'

import OfflineBanner from '@/components/pwa/OfflineBanner'
import UpdatePrompt from '@/components/pwa/UpdatePrompt'
import OfflineQueueManager from '@/components/pwa/OfflineQueueManager'
import LastUpdatedIndicator from '@/components/pwa/LastUpdatedIndicator'
import Footer from '@/components/Footer'
import PageTransition from '@/components/motion/PageTransition'
import Navbar from '@/components/Navbar'

import { useAuthStore } from '@/store/authStore'
import { useThemeStore } from '@/store/themeStore'
import { useAssistantStore } from '@/store/assistantStore'
import { useScanUiStore } from '@/store/scanUiStore'
import { useTourStore } from '@/store/tourStore'
import Button from '@/components/ui/Button'

const AssistantWidget = lazy(() => import('@/components/assistant/AssistantWidget'))
const ProductTour = lazy(() => import('@/components/tour/ProductTour'))
const CommandPalette = lazy(() => import('@/components/CommandPalette'))

interface LayoutProps {
  header?: ReactNode
  footer?: ReactNode
}

const DEFAULT_USER_SETTINGS = {
  theme: 'system' as const,
  density: 'comfortable' as const,
  accent: 'forest' as const,
}

function UserSettingsSync() {
  const user = useAuthStore((state) => state.user)
  const applySettings = useThemeStore((state) => state.applySettings)

  useEffect(() => {
    if (user) applySettings(user.settings ?? DEFAULT_USER_SETTINGS)
  }, [user?.id, user?.settings, applySettings])

  return null
}

type PaletteAction = 'palette' | 'shortcuts' | null

function LazyGlobalFeatures() {
  const [paletteAction, setPaletteAction] = useState<PaletteAction>(null)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target

      if (target instanceof HTMLElement) {
        const typing =
          target.isContentEditable ||
          target.closest(
            'input, textarea, select, [role="textbox"], [contenteditable="true"]',
          )

        if (typing || target.closest('[role="dialog"]')) return
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteAction('palette')
        return
      }

      if (event.ctrlKey || event.metaKey || event.altKey) return

      if (event.key === '/') {
        event.preventDefault()
        setPaletteAction('palette')
      } else if (event.key === '?') {
        event.preventDefault()
        setPaletteAction('shortcuts')
      }
    }

    const onPaletteEvent = () => setPaletteAction('palette')

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('cropcare:open-command-palette', onPaletteEvent)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('cropcare:open-command-palette', onPaletteEvent)
    }
  }, [])

  useEffect(() => {
    if (!paletteAction) return

    const eventName =
      paletteAction === 'palette'
        ? 'cropcare:open-command-palette'
        : 'cropcare:open-shortcuts'

    // Allow the lazy component to mount before sending its open event.
    const timer = window.setTimeout(() => {
      window.dispatchEvent(new Event(eventName))
    }, 0)

    return () => window.clearTimeout(timer)
  }, [paletteAction])

  return paletteAction ? (
    <Suspense fallback={null}>
      <CommandPalette />
    </Suspense>
  ) : null
}

export default function Layout({
  header = <Navbar />,
  footer = <Footer variant="compact" />,
}: LayoutProps) {
  const location = useLocation()

  const user = useAuthStore((state) => state.user)
  const userId = user ? String(user.id) : ''

  const assistantOpen = useAssistantStore((state) => state.isOpen)
  const openAssistant = useAssistantStore((state) => state.openAssistant)
  const isAnalyzing = useScanUiStore((state) => state.isAnalyzing)
  const tourRunning = useTourStore((state) => state.running)

  const hideLauncher =
    location.pathname.startsWith('/scan') && isAnalyzing

  return (
    <div className="flex flex-1 flex-col bg-surface-muted">
      <UserSettingsSync />

      {header}

      <div data-slot="status-bar">
        <OfflineBanner />
        <UpdatePrompt />
        <LastUpdatedIndicator />
      </div>

      <OfflineQueueManager />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        <PageTransition />
      </main>

      {footer}

      {tourRunning && (
        <Suspense fallback={null}>
          <ProductTour />
        </Suspense>
      )}

      {userId && !hideLauncher && (
        <Button variant="bare"
          type="button"
          onClick={() => openAssistant(userId)}
          ariaLabel="Ask AgriBot"
          className={`fixed right-5 z-bar flex h-14 items-center gap-2 rounded-full bg-primary-700 px-4 text-white shadow-xl transition hover:bg-primary-800 focus:outline-none focus:ring-4 focus:ring-primary-500/30 ${
            // The scan wizard pins its Back/Next bar to the bottom on phones; sit above it instead of covering Next.
            location.pathname === '/scan' ? 'bottom-24 lg:bottom-5' : 'bottom-5'
          }`}
        >
          <MessageCircle size={21} />
          <span className="text-sm font-semibold">Ask AgriBot</span>
        </Button>
      )}

      {assistantOpen && userId && (
        <Suspense fallback={null}>
          <AssistantWidget showLauncher={false} />
        </Suspense>
      )}

      <LazyGlobalFeatures />
    </div>
  )
}
