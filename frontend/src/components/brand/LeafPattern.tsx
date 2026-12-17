import { useId } from 'react'
import { cn } from '@/utils/cn'

/** Decorative backdrop; the parent must be `relative`. */
export default function LeafPattern({ className }: { className?: string }) {
  const id = useId()
  return (
    <svg className={cn('pointer-events-none absolute inset-0 h-full w-full text-primary-500 opacity-5', className)} aria-hidden="true">
      <pattern id={id} width="56" height="56" patternUnits="userSpaceOnUse">
        <path d="M10 34C9 22 16 15 30 15c0 14-8 20-20 19Z" fill="currentColor" />
      </pattern>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}
