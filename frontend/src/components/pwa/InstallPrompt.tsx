import { useEffect, useState } from 'react'
import Button from '@/components/ui/Button'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

export default function InstallPrompt() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone)

    setIsInstalled(standalone)
    setIsIOS(/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone)

    const handleInstall = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as BeforeInstallPromptEvent)
    }

    const handleInstalled = () => {
      setIsInstalled(true)
      setInstallEvent(null)
    }

    window.addEventListener('beforeinstallprompt', handleInstall)
    window.addEventListener('appinstalled', handleInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstall)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [])

  const install = async () => {
    if (!installEvent) return

    await installEvent.prompt()
    const choice = await installEvent.userChoice

    if (choice.outcome === 'accepted') {
      setInstallEvent(null)
      setIsInstalled(true)
    }
  }

  if (dismissed || isInstalled || (!installEvent && !isIOS)) return null

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-primary-200 bg-primary-50 p-4 dark:border-primary-800 dark:bg-primary-950/30 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="font-semibold text-ink dark:text-white">
          Install CropCare
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Add CropCare to your device for a convenient app-like experience.
        </p>
        {isIOS && !installEvent && (
          <p className="mt-2 text-sm font-medium text-primary-800 dark:text-primary-200">
            On your iPhone or iPad: tap Share → Add to Home Screen.
          </p>
        )}
      </div>

      <div className="flex shrink-0 gap-2">
        {installEvent && (
          <Button variant="bare"
            type="button"
            onClick={() => void install()}
            className="rounded-lg bg-primary-800 px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            Install
          </Button>
        )}
        <Button variant="bare"
          type="button"
          onClick={() => setDismissed(true)}
          className="rounded-lg border border-line-strong px-4 py-2 text-sm font-medium text-ink-muted hover:bg-surface"
        >
          Dismiss
        </Button>
      </div>
    </section>
  )
}
