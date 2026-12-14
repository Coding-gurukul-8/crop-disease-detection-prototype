import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Spinner from '@/components/ui/Spinner'

const MotionLink = motion.create(Link)
const press = { scale: 0.98 }

interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
  loading?: boolean
  onClick?: () => void
  children: ReactNode
  type?: 'button' | 'submit'
  className?: string
  fullWidth?: boolean
  /** Renders a router <Link> styled as a button (navigation). type/disabled/loading don't apply. */
  to?: string
  ariaLabel?: string
  ariaExpanded?: boolean
  ariaControls?: string
  ariaPressed?: boolean
  ariaSelected?: boolean
  role?: 'tab' | 'switch'
  ariaChecked?: boolean
  id?: string
  tabIndex?: number
  /** Marks the element as a product-tour target (data-tour). */
  dataTour?: string
}

const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'bg-primary-700 text-white hover:bg-primary-800 border border-transparent',
  secondary: 'border border-primary-700 dark:border-primary-400 text-primary-700 dark:text-primary-300 hover:bg-primary-50 dark:hover:bg-primary-500/15 bg-transparent',
  ghost: 'border border-transparent text-ink-muted hover:bg-surface-muted bg-transparent',
}

// "!" makes the spinner colour win over Spinner's default ring colour.
const spinnerColor: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: '!border-white !border-t-transparent',
  secondary: '!border-primary-700 dark:!border-primary-400 !border-t-transparent',
  ghost: '!border-neutral-600 !border-t-transparent',
}

const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'min-h-11 min-w-11 px-3 py-1.5 text-sm',
  md: 'min-h-11 px-4 py-2 text-sm',
  lg: 'min-h-12 px-6 py-3 text-base',
}

export default function Button({
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  onClick,
  children,
  type = 'button',
  className = '',
  fullWidth = false,
  to,
  ariaLabel,
  ariaExpanded,
  ariaControls,
  ariaPressed,
  ariaSelected,
  role,
  ariaChecked,
  id,
  tabIndex,
  dataTour,
}: ButtonProps) {
  const inactive = disabled || loading
  const classes = `relative inline-flex items-center justify-center rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 ${variants[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${disabled ? 'cursor-not-allowed opacity-50' : ''} ${loading ? 'cursor-wait' : ''} ${className}`

  if (to) {
    return (
      <MotionLink whileTap={press} to={to} onClick={onClick} aria-label={ariaLabel} data-tour={dataTour} className={classes}>
        {children}
      </MotionLink>
    )
  }

  return (
    <motion.button
      whileTap={inactive ? undefined : press}
      type={type}
      // A natively disabled button never fires onClick.
      disabled={inactive}
      aria-busy={loading}
      aria-label={ariaLabel}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      aria-pressed={ariaPressed}
      aria-selected={ariaSelected}
      role={role}
      aria-checked={ariaChecked}
      id={id}
      tabIndex={tabIndex}
      data-tour={dataTour}
      onClick={onClick}
      className={classes}
    >
      {/* Label stays in the layout (invisible) while loading so size never changes. */}
      <span className={loading ? 'invisible' : ''}>{children}</span>
      {loading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <Spinner size="sm" className={spinnerColor[variant]} />
        </span>
      )}
    </motion.button>
  )
}
