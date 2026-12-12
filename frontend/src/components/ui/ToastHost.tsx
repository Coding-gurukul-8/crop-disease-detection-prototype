import Button from '@/components/ui/Button'
import { useToastStore, type ToastType } from '@/store/toastStore'

const toneClasses: Record<ToastType, string> = {
  success: 'border-primary-300 bg-primary-50 text-primary-800',
  error: 'border-danger-500 bg-danger-50 text-danger-700',
  info: 'border-info bg-white text-neutral-800',
}

/**
 * Renders every active toast. Mounted exactly once in App.tsx.
 * The live region stays in the DOM even when empty so screen readers announce new toasts.
 */
export default function ToastHost() {
  const toasts = useToastStore((state) => state.toasts)
  const dismissToast = useToastStore((state) => state.dismissToast)

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print pointer-events-none fixed inset-x-4 top-4 z-50 mx-auto flex max-w-sm flex-col gap-2 sm:inset-x-auto sm:right-4 sm:mx-0 sm:w-96"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-start justify-between gap-2 rounded-card border py-1 pl-4 pr-1 shadow-card ${toneClasses[toast.type]}`}
        >
          <p className="py-2.5 text-sm font-medium">{toast.message}</p>
          <Button
            variant="ghost"
            size="sm"
            ariaLabel="Dismiss notification"
            className="min-h-11 min-w-11 shrink-0 !text-lg !leading-none"
            onClick={() => dismissToast(toast.id)}
          >
            ×
          </Button>
        </div>
      ))}
    </div>
  )
}
