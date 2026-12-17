import { cn } from '@/utils/cn'

/** Omit `value` (0 to 1) for an indeterminate bar. */
export default function Progress({ label, value }: { label: string; value?: number }) {
  const percent = value === undefined ? undefined : Math.round(Math.min(Math.max(value, 0), 1) * 100)
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-2 w-full overflow-hidden rounded-pill bg-line">
      <div className={cn('h-full rounded-pill bg-primary-600 transition-[width]', percent === undefined && 'w-1/3 animate-shimmer')} style={percent === undefined ? undefined : { width: `${percent}%` }} />
    </div>
  )
}
