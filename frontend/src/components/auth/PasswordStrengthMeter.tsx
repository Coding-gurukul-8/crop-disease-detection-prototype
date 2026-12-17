import { Check, Circle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Icon from '@/components/ui/Icon'
import { cn } from '@/utils/cn'

const RULES = [
  { id: 'length', key: 'length', test: (p: string) => p.length >= 8 },
  { id: 'letter', key: 'letter', test: (p: string) => /[A-Za-z]/.test(p) },
  { id: 'number', key: 'number', test: (p: string) => /\d/.test(p) },
  { id: 'symbol', key: 'symbol', test: (p: string) => /[^A-Za-z0-9]/.test(p) },
] as const

const LEVELS = [
  { key: 'weak', fill: 'bg-danger-500' },
  { key: 'fair', fill: 'bg-warning-500' },
  { key: 'good', fill: 'bg-primary-400' },
  { key: 'strong', fill: 'bg-primary-600' },
] as const

/**
 * Visual guide only. Actual signup requirements remain in validatePassword():
 * 8+ characters, at least one letter and one number.
 * A symbol is encouraged, never required.
 */
export default function PasswordStrengthMeter({ password }: { password: string }) {
  const { t } = useTranslation('auth')
  const passed = RULES.map((rule) => rule.test(password))
  const score = passed.filter(Boolean).length
  const level = password ? LEVELS[Math.max(score, 1) - 1] : undefined

  return (
    <div className="mt-2 space-y-2">
      <div className="flex items-center gap-3">
        <div aria-hidden="true" className="grid flex-1 grid-cols-4 gap-1">
          {LEVELS.map((segment, i) => (
            <span
              key={segment.key}
              className={cn(
                'h-1.5 rounded-pill transition-colors',
                level && i < Math.max(score, 1) ? level.fill : 'bg-line',
              )}
            />
          ))}
        </div>

        <p aria-live="polite" className="min-w-20 text-right text-sm font-medium text-ink-muted">
          {level ? (
            <>
              <span className="sr-only">{t('shared.passwordStrength')}: </span>
              {t(`shared.${level.key}`)}
            </>
          ) : (
            <span className="text-ink-subtle">{t('shared.strength')}</span>
          )}
        </p>
      </div>

      <ul className="grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
        {RULES.map((rule, i) => (
          <li
            key={rule.id}
            className={cn(
              'flex items-center gap-2',
              passed[i] ? 'text-primary-700 dark:text-primary-300' : 'text-ink-muted',
            )}
          >
            <Icon icon={passed[i] ? Check : Circle} size="sm" />
            {t(`shared.${rule.key}`)}
            <span className="sr-only">
              {passed[i] ? t('shared.met') : t('shared.notMet')}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
