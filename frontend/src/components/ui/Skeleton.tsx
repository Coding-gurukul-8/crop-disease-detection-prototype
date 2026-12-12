interface SkeletonProps {
  className?: string
}

/** Decorative loading placeholder; pair it with a labelled `role="status"` wrapper. */
export default function Skeleton({ className = '' }: SkeletonProps) {
  return <div aria-hidden="true" className={`animate-pulse rounded bg-neutral-200 ${className}`} />
}
