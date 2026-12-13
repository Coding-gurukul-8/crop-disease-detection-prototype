import { Check, Circle } from 'lucide-react'
import Icon from '@/components/ui/Icon'
import { cn } from '@/utils/cn'

const RULES = [
  { id: 'length', label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { id: 'letter', label: 'A letter', test: (p: string) => /[A-Za-z]/.test(p) },
  { id: 'number', label: 'A number', test: (p: string) => /\d/.test(p) },
  { id: 'symbol', label: 'A symbol (e.g. ! @ #)', test: (p: string) => /[^A-Za-z0-9]/.test(p) },
] as const

const LEVELS = [
  { label: 'Weak', fill: 'bg-danger-500' },
  { label: 'Fair', fill: 'bg-warning-500' },
  { label: 'Good', fill: 'bg-primary-400' },
  { label: 'Strong', fill: 'bg-primary-600' },
] as const

/**
 * PURELY VISUAL guide. The rule that actually blocks signup is validatePassword() in
 * utils/validation.ts (8+ characters, a letter and a number); a symbol is encouraged, never required.
 */
export default function PasswordStrengthMeter({ password }: { password: string }) {
  const passed = RULES.map((rule) => rule.test(password))
  const score = passed.filter(Boolean).length
  const level = password ? LEVELS[Math.max(score, 1) - 1] : undefined

  return (
    <div className="mt-2 space-y-2">
      <div className="flex items-center gap-3">
        <div aria-hidden="true" className="grid flex-1 grid-cols-4 gap-1">
          {LEVELS.map((segment, i) => (
            <span key={segment.label} className={cn('h-1.5 rounded-pill transition-colors', level && i < Math.max(score, 1) ? level.fill : 'bg-line')} />
          ))}
        </div>
        <p aria-live="polite" className="min-w-20 text-right text-sm font-medium text-ink-muted">
          {level ? <><span className="sr-only">Password strength: </span>{level.label}</> : <span className="text-ink-subtle">Strength</span>}
        </p>
      </div>
      <ul className="grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
        {RULES.map((rule, i) => (
          <li key={rule.id} className={cn('flex items-center gap-2', passed[i] ? 'text-primary-700 dark:text-primary-300' : 'text-ink-muted')}>
            <Icon icon={passed[i] ? Check : Circle} size="sm" />
            {rule.label}
            <span className="sr-only">{passed[i] ? ' (met)' : ' (not met)'}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
