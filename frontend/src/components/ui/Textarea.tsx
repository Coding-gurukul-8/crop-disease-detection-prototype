import { useId } from 'react'

interface TextareaProps {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  placeholder?: string
  required?: boolean
  name?: string
  rows?: number
}

/** Multi-line twin of Input (same label/error pattern). */
export default function Textarea({ label, value, onChange, error, placeholder, required = false, name, rows = 5 }: TextareaProps) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <div className="w-full">
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-ink-muted">
        {label}
        {required && <span className="text-danger-700 dark:text-danger-500"> *</span>}
      </label>
      <textarea
        id={id}
        name={name}
        rows={rows}
        value={value}
        placeholder={placeholder}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full resize-y rounded-lg border bg-surface px-3 py-2 text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 ${error ? 'border-danger-500 focus:ring-danger-500' : 'border-line-strong focus:border-primary-600 focus:ring-primary-500'}`}
      />
      {error && (
        <p id={errorId} className="mt-1 text-sm text-danger-700 dark:text-danger-500">
          {error}
        </p>
      )}
    </div>
  )
}
