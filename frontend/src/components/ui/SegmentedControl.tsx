import Button from '@/components/ui/Button'
import { cn } from '@/utils/cn'

interface Props<T extends string> {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}

export default function SegmentedControl<T extends string>({ label, value, options, onChange }: Props<T>) {
  return (
    <div role="group" aria-label={label} className="inline-flex gap-1 rounded-lg border border-line p-1">
      {options.map((o) => (
        <Button key={o.value} variant="ghost" size="sm" ariaPressed={o.value === value} className={cn(o.value === value && 'bg-surface-muted text-ink')} onClick={() => onChange(o.value)}>
          {o.label}
        </Button>
      ))}
    </div>
  )
}
