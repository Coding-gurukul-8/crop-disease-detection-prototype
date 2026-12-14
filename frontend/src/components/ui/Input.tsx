import { useId, useState } from 'react'
import Button from '@/components/ui/Button'
import { useTranslation } from 'react-i18next'

interface InputProps {
  label: string
  type?: string
  value: string
  onChange: (value: string) => void
  error?: string
  placeholder?: string
  required?: boolean
  name?: string
  autoComplete?: string
}

export default function Input({
  label,
  type = 'text',
  value,
  onChange,
  error,
  placeholder,
  required = false,
  name,
  autoComplete,
}: InputProps) {
  const { t } = useTranslation()
  const id = useId()
  const errorId = `${id}-error`
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'
  const inputType = isPassword && visible ? 'text' : type

  return (
    <div className="w-full">
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-ink-muted">
        {label}
        {required && <span className="text-danger-700 dark:text-danger-500"> *</span>}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={inputType}
          value={value}
          placeholder={placeholder}
          required={required}
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(e) => onChange(e.target.value)}
          className={`min-h-11 w-full rounded-lg border bg-surface px-3 py-2 text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 ${isPassword ? 'pr-16' : ''} ${error ? 'border-danger-500 focus:ring-danger-500' : 'border-line-strong focus:border-primary-600 focus:ring-primary-500'}`}
        />
        {isPassword && (
          <div className="absolute inset-y-0 right-1 flex items-center">
            <Button variant="ghost" size="sm" onClick={() => setVisible((v) => !v)}>
              {visible ? t('common.hide', { defaultValue: 'Hide' }) : t('common.show', { defaultValue: 'Show' })}
            </Button>
          </div>
        )}
      </div>
      {error && (
        <p id={errorId} className="mt-1 text-sm text-danger-700 dark:text-danger-500">
          {error.startsWith('validation.') ? t(error, { defaultValue: error }) : error}
        </p>
      )}
    </div>
  )
}
