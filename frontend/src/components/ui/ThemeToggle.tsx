import { Monitor, Moon, Sun } from 'lucide-react'
import Button from '@/components/ui/Button'
import Icon from '@/components/ui/Icon'
import { useThemeStore } from '@/store/themeStore'
import { cn } from '@/utils/cn'

const OPTIONS = [
  { mode: 'light', label: 'Light', icon: Sun },
  { mode: 'dark', label: 'Dark', icon: Moon },
  { mode: 'system', label: 'System', icon: Monitor },
] as const

export default function ThemeToggle({ variant = 'icon' }: { variant?: 'icon' | 'segmented' }) {
  const mode = useThemeStore((s) => s.mode)
  const setMode = useThemeStore((s) => s.setMode)

  if (variant === 'segmented') {
    return (
      <div role="group" aria-label="Theme" className="inline-flex gap-1 rounded-pill border border-line p-1">
        {OPTIONS.map((o) => (
          <Button
            key={o.mode}
            variant="ghost"
            size="sm"
            ariaLabel={`${o.label} theme`}
            ariaPressed={mode === o.mode}
            className={cn('!rounded-pill', mode === o.mode && 'bg-surface-muted text-ink')}
            onClick={() => setMode(o.mode)}
          >
            <Icon icon={o.icon} size="sm" />
          </Button>
        ))}
      </div>
    )
  }

  const index = OPTIONS.findIndex((o) => o.mode === mode)
  const current = OPTIONS[index]
  const next = OPTIONS[(index + 1) % OPTIONS.length]
  return (
    <Button
      variant="ghost"
      size="sm"
      ariaLabel={`Theme: ${current.label}. Switch to ${next.label}`}
      onClick={() => setMode(next.mode)}
    >
      <span key={mode} className="flex motion-safe:animate-fade-up">
        <Icon icon={current.icon} />
      </span>
    </Button>
  )
}
