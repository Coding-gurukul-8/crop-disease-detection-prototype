import { cn } from '@/utils/cn'

const sizes = { sm: ['h-6 w-6', 'text-lg'], md: ['h-8 w-8', 'text-xl'], lg: ['h-12 w-12', 'text-3xl'] } as const

interface LogoProps {
  size?: keyof typeof sizes
  variant?: 'full' | 'mark'
}

export default function Logo({ size = 'md', variant = 'full' }: LogoProps) {
  const [mark, text] = sizes[size]
  return (
    <span className="group inline-flex items-center gap-2 text-primary-700 dark:text-primary-300">
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={mark} role={variant === 'mark' ? 'img' : undefined} aria-label={variant === 'mark' ? 'CropCare' : undefined} aria-hidden={variant === 'full' || undefined}>
        <path d="M3 9V5a2 2 0 0 1 2-2h4M23 3h4a2 2 0 0 1 2 2v4M29 23v4a2 2 0 0 1-2 2h-4M9 29H5a2 2 0 0 1-2-2v-4" />
        <g className="origin-center transition-transform duration-200 motion-safe:group-hover:rotate-12">
          <path d="M9 23C8 14 14 8 24 8c0 10-6 16-15 15Z" />
          <path d="M9 23l8-8" />
        </g>
      </svg>
      {variant === 'full' && <span className={cn('font-bold tracking-tight text-ink', text)}>CropCare</span>}
    </span>
  )
}
