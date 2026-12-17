import type { ReactNode } from 'react'
import { ErrorLeaf } from '@/components/illustrations'
import Button from '@/components/ui/Button'

interface ErrorStateProps {
  message: string
  /** Shows a "Try again" button. Omit when retrying cannot help (e.g. a 404). */
  onRetry?: () => void
  /** Extra actions rendered after "Try again" (e.g. "Start over", "Back to dashboard"). */
  children?: ReactNode
  illustration?: ReactNode
}

/** The app-wide "this section failed to load" pattern (form errors use ErrorBanner instead). */
export default function ErrorState({ message, onRetry, children, illustration = <ErrorLeaf /> }: ErrorStateProps) {
  return (
    <div role="alert" className="flex flex-col items-center px-4 py-8 text-center">
      <div className="mb-3">{illustration}</div>
      <p className="text-sm font-medium text-danger-700 dark:text-danger-500">{message}</p>
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        {onRetry && (
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        )}
        {children}
      </div>
    </div>
  )
}
