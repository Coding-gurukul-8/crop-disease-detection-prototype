import type { LucideIcon } from 'lucide-react'
import { cn } from '@/utils/cn'

const sizes = { sm: 'h-4 w-4', md: 'h-5 w-5', lg: 'h-6 w-6' } as const

interface IconProps {
  icon: LucideIcon
  size?: keyof typeof sizes
  /** Provide only when the icon carries meaning on its own. */
  label?: string
  className?: string
}

export default function Icon({ icon: Glyph, size = 'md', label, className }: IconProps) {
  return (
    <Glyph
      className={cn('shrink-0', sizes[size], className)}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  )
}
