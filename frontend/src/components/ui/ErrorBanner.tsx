import type { ReactNode } from 'react'

interface ErrorBannerProps {
  message: string
  /** Optional extra content, e.g. a recovery link. */
  children?: ReactNode
}

/** The app's inline error pattern (forms). Transient feedback uses the toast system instead. */
export default function ErrorBanner({ message, children }: ErrorBannerProps) {
  return (
    <div role="alert" className="rounded-lg border border-danger-500 bg-danger-50 dark:bg-danger-500/15 px-3 py-2 text-sm text-danger-700 dark:text-danger-500">
      <p>{message}</p>
      {children}
    </div>
  )
}
