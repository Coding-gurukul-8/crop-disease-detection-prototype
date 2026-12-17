import { useCallback, useId, useRef, useState, type KeyboardEvent } from 'react'
import Button from '@/components/ui/Button'
import { useDismiss } from '@/hooks/useDismiss'
import { cn } from '@/utils/cn'

export interface SelectOption {
  value: string
  label: string
  group?: string
}

interface SelectProps {
  label: string
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  placeholder?: string
  searchable?: boolean
  clearable?: boolean
  disabled?: boolean
  multiple?: boolean
  values?: string[]
  onValuesChange?: (values: string[]) => void
}

export default function Select({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select',
  searchable = false,
  clearable = false,
  disabled = false,
  multiple = false,
  values = [],
  onValuesChange,
}: SelectProps) {
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)
  const typed = useRef({ text: '', at: 0 })
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [active, setActive] = useState(0)

  const close = useCallback(() => setOpen(false), [])
  useDismiss(ref, open, close)

  const shown = options.filter((o) =>
    `${o.group ?? ''} ${o.label}`.toLowerCase().includes(search.toLowerCase()),
  )
  const selected = options.find((o) => o.value === value)
  const selectedValues = multiple ? values : []
  const selectedLabel = multiple
    ? selectedValues.length
      ? `${selectedValues.length} selected`
      : placeholder
    : selected?.label ?? (value || placeholder)

  const show = () => {
    setSearch('')
    setActive(Math.max(options.findIndex((o) => o.value === value), 0))
    setOpen(true)
  }

  const move = (index: number) => {
    setActive(index)
    document.getElementById(`${id}-${index}`)?.scrollIntoView({ block: 'nearest' })
  }

  const finish = (next: string) => {
    if (multiple) {
      const nextValues = selectedValues.includes(next)
        ? selectedValues.filter((v) => v !== next)
        : [...selectedValues, next]
      onValuesChange?.(nextValues)
      return
    }

    onChange(next)
    close()
    document.getElementById(id)?.focus()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const { key } = event

    if (!open) {
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        event.preventDefault()
        show()
      }
      return
    }

    const to: Record<string, number> = {
      ArrowDown: active + 1,
      ArrowUp: active - 1,
      Home: 0,
      End: shown.length - 1,
    }

    const target = to[key]
    if (target !== undefined) {
      event.preventDefault()
      move(Math.min(Math.max(target, 0), Math.max(shown.length - 1, 0)))
    } else if (key === 'Enter' || (key === ' ' && !searchable)) {
      event.preventDefault()
      const option = shown[active]
      if (option) finish(option.value)
    } else if (key === 'Escape') {
      close()
      document.getElementById(id)?.focus()
    } else if (key === 'Tab') {
      close()
    } else if (!searchable && key.length === 1) {
      const now = Date.now()
      typed.current = {
        text: (now - typed.current.at < 600 ? typed.current.text : '') + key.toLowerCase(),
        at: now,
      }
      const found = shown.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.text))
      if (found >= 0) move(found)
    }
  }

  const activeId = shown[active] ? `${id}-${active}` : undefined

  return (
    <div ref={ref} onKeyDown={onKeyDown} className="relative">
      <span className="mb-1 block text-sm font-medium text-ink-muted">{label}</span>
      <div className="flex gap-1">
        <Button
          id={id}
          variant="ghost"
          fullWidth
          disabled={disabled}
          ariaLabel={`${label}: ${selectedLabel}`}
          ariaExpanded={open}
          onClick={() => (open ? close() : show())}
          className="!justify-between border-line-strong bg-surface text-ink"
        >
          <span className="truncate">{selectedLabel}</span>
        </Button>

        {clearable && (multiple ? selectedValues.length > 0 : Boolean(value)) && (
          <Button
            variant="ghost"
            size="sm"
            ariaLabel={`Clear ${label}`}
            onClick={() => {
              if (multiple) onValuesChange?.([])
              else finish('')
            }}
          >
            ×
          </Button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 z-dropdown mt-1 w-full min-w-48 rounded-card border border-line bg-surface-overlay p-1 shadow-lift">
          {searchable && (
            <input
              autoFocus
              role="combobox"
              aria-expanded="true"
              aria-controls={`${id}-list`}
              aria-activedescendant={activeId}
              aria-label={`Search ${label}`}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setActive(0)
              }}
              className="mb-1 min-h-11 w-full rounded-lg border border-line px-3"
            />
          )}

          <ul
            id={`${id}-list`}
            role="listbox"
            aria-label={label}
            aria-multiselectable={multiple || undefined}
            tabIndex={-1}
            ref={(el) => {
              if (!searchable) el?.focus()
            }}
            aria-activedescendant={activeId}
            className="max-h-64 overflow-y-auto focus:outline-none"
          >
            {shown.map((o, i) => {
              const isSelected = multiple
                ? selectedValues.includes(o.value)
                : o.value === value

              return (
                <li key={o.value} role="presentation">
                  {o.group && o.group !== shown[i - 1]?.group && (
                    <p className="px-3 pt-2 text-xs font-semibold text-ink-muted">{o.group}</p>
                  )}
                  <div
                    id={`${id}-${i}`}
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => finish(o.value)}
                    className={cn(
                      'cursor-pointer rounded-lg px-3 py-2.5 text-sm text-ink',
                      i === active && 'bg-primary-500/15',
                      isSelected && 'font-semibold',
                    )}
                  >
                    {isSelected && multiple ? '✓ ' : ''}
                    {o.label}
                  </div>
                </li>
              )
            })}

            {shown.length === 0 && (
              <li className="px-3 py-2 text-sm text-ink-muted">No matches</li>
            )}
          </ul>
          {multiple && (
            <p className="border-t border-line px-3 py-2 text-xs text-ink-muted">
              Select multiple options. Click outside when finished.
            </p>
          )}
        </div>
      )}
    </div>
  )
}