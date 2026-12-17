import { useRegisterSW } from 'virtual:pwa-register/react'
import Button from '@/components/ui/Button'

export default function UpdatePrompt() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  if (!needRefresh) return null

  return (
    <div
      role="status"
      className="fixed bottom-5 right-5 z-toast flex max-w-sm items-center gap-3 rounded-xl border border-line bg-surface-raised p-4 shadow-lift"
    >
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink dark:text-white">
          Update available
        </p>
        <p className="text-sm text-ink-muted">
          A new version of CropCare is ready.
        </p>
      </div>
      <Button variant="bare"
        type="button"
        onClick={() => void updateServiceWorker(true)}
        className="shrink-0 rounded-lg bg-primary-800 px-3 py-2 text-sm font-semibold text-white hover:opacity-90"
      >
        Reload
      </Button>
    </div>
  )
}
