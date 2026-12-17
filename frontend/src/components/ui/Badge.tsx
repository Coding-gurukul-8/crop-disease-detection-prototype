import type { ReactNode } from 'react'
import { cn } from '@/utils/cn'

const tones = {
  neutral: ['bg-line text-ink', 'bg-ink text-ink-inverse'],
  success: ['bg-primary-500/15 text-primary-800 dark:text-primary-200', 'bg-primary-700 text-white'],
  warning: ['bg-warning-500/15 text-warning-800 dark:text-warning-500', 'bg-warning-700 text-white'],
  danger: ['bg-danger-500/15 text-danger-700 dark:text-danger-500', 'bg-danger-700 text-white'],
  info: ['bg-info/15 text-info-700 dark:text-ink', 'bg-info text-white'],
} as const

interface BadgeProps {
  children: ReactNode
  tone?: keyof typeof tones
  variant?: 'soft' | 'solid'
  dot?: boolean
}

export default function Badge({ children, tone = 'neutral', variant = 'soft', dot = false }: BadgeProps) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-pill px-2.5 py-0.5 text-xs font-medium', tones[tone][variant === 'soft' ? 0 : 1])}>
      {dot && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}
