import type { ReactNode } from 'react'
import { NoResults } from '@/components/illustrations'

interface EmptyStateProps {
  title: string
  description?: string
  icon?: ReactNode
  /** Takes precedence over icon. */
  illustration?: ReactNode
  /** Typically a <Button> call to action. */
  action?: ReactNode
}

/** The app-wide "nothing here yet" pattern. */
export default function EmptyState({ title, description, icon, illustration, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      {illustration || !icon ? <div className="mb-3">{illustration ?? <NoResults />}</div> : <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300">{icon}</div>}
      <p className="text-base font-semibold text-ink">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-ink-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
