import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Spinner from '@/components/ui/Spinner'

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
}

const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'bg-primary-700 text-white hover:bg-primary-800 border border-transparent',
  secondary: 'border border-primary-700 text-primary-700 hover:bg-primary-50 bg-transparent',
  ghost: 'border border-transparent text-neutral-600 hover:bg-neutral-100 bg-transparent',
}

// "!" makes the spinner colour win over Spinner's default ring colour.
const spinnerColor: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: '!border-white !border-t-transparent',
  secondary: '!border-primary-700 !border-t-transparent',
  ghost: '!border-neutral-600 !border-t-transparent',
}

const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'px-3 py-1.5 text-sm',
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
}: ButtonProps) {
  const inactive = disabled || loading
  const classes = `relative inline-flex items-center justify-center rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 ${variants[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${disabled ? 'cursor-not-allowed opacity-50' : ''} ${loading ? 'cursor-wait' : ''} ${className}`

  if (to) {
    return (
      <Link to={to} onClick={onClick} aria-label={ariaLabel} className={classes}>
        {children}
      </Link>
    )
  }

  return (
    <button
      type={type}
      // A natively disabled button never fires onClick.
      disabled={inactive}
      aria-busy={loading}
      aria-label={ariaLabel}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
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
    </button>
  )
}
