import { cn } from '@/utils/cn'

/** Decorative loading placeholders; pair with a labelled `role="status"` wrapper. */
export default function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('animate-shimmer rounded bg-line', className)} />
}

export const SkeletonText = ({ lines = 3 }: { lines?: number }) => (
  <div className="space-y-2">
    {Array.from({ length: lines }, (_, i) => (
      <Skeleton key={i} className={cn('h-4', i === lines - 1 ? 'w-2/3' : 'w-full')} />
    ))}
  </div>
)
export const SkeletonAvatar = () => <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
export const SkeletonCard = ({ className }: { className?: string }) => (
  <div className={cn('rounded-card border border-line bg-surface p-5', className)}>
    <SkeletonText />
  </div>
)
export const SkeletonTableRow = () => (
  <div className="flex h-16 items-center gap-4 border-b border-line px-4">
    <SkeletonAvatar />
    <Skeleton className="h-4 w-full" />
  </div>
)
