import type { UserSettings } from '@/types'

/** Defaults used until the user changes something (onboarding, later Settings). */
export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'system',
  language: 'en',
  density: 'comfortable',
  accent: 'forest',
  notifications: { scan_results: true, weather_alerts: true, tips: true },
}
