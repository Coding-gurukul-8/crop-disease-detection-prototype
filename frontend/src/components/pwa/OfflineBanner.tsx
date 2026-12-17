import { OfflineCloud } from '@/components/illustrations'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'

export default function OfflineBanner() {
  const isOnline = useOnlineStatus()

  if (isOnline) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-warning-300/60 bg-warning-50 px-4 py-3 text-warning-800 dark:border-warning-800 dark:bg-warning-800/30 dark:text-warning-50"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-3">
        <OfflineCloud className="h-14 w-16 shrink-0" />
        <div>
          <p className="font-semibold">
            You're offline — some features are unavailable
          </p>
          <p className="text-sm opacity-80">
            Check your internet connection. Your available saved information may still be accessible.
          </p>
        </div>
      </div>
    </div>
  )
}
