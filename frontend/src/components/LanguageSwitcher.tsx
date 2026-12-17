import { LANGUAGES, useLanguageStore } from '@/store/languageStore'
import { useAuthStore } from '@/store/authStore'
import { updateCurrentUser } from '@/services/api'
import type { LanguageCode, UserSettings } from '@/types'

export default function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const language = useLanguageStore((state) => state.language)
  const setLanguage = useLanguageStore((state) => state.setLanguage)
  const user = useAuthStore((state) => state.user)
  const setUser = useAuthStore((state) => state.setUser)

  const change = (next: LanguageCode) => {
    setLanguage(next)
    if (!user) return

    const defaults: UserSettings = {
      theme: 'system',
      language: next,
      density: 'comfortable',
      accent: 'forest',
      notifications: {
        scan_results: true,
        weather_alerts: true,
        tips: true,
      },
    }

    const settings: UserSettings = {
      ...defaults,
      ...user.settings,
      language: next,
    }

    setUser({ ...user, settings })

    void updateCurrentUser({ settings }).then(setUser).catch(() => {
      // Keep the local language selection if server persistence fails.
    })
  }

  const handleChange = (value: string) => {
    if (value === 'en' || value === 'hi' || value === 'bn') {
      change(value)
    }
  }

  return (
    <label
      className={
        compact
          ? 'inline-flex items-center gap-2 text-xs text-ink-muted'
          : 'inline-flex min-h-10 items-center gap-2 rounded-lg border border-line bg-surface px-2 text-sm'
      }
    >
      <span className={compact ? '' : 'sr-only'}>Language</span>
      <select
        aria-label="Language"
        value={language}
        onChange={(event) => handleChange(event.target.value)}
        className="min-h-9 max-w-full rounded-md bg-transparent px-1 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      >
        {LANGUAGES.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
    </label>
  )
}
