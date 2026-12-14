import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '@/components/ui/Button'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import SegmentedControl from '@/components/ui/SegmentedControl'
import Switch from '@/components/ui/Switch'
import { useAuthStore } from '@/store/authStore'
import { useThemeStore, type AccentMode, type DensityMode, type ThemeMode } from '@/store/themeStore'
import { toast } from '@/store/toastStore'
import { changeCurrentUserPassword, deleteCurrentUser, exportCurrentUserData, resetDemoData, updateCurrentUser } from '@/services/api'
import { USE_MOCK } from '@/services/api'
import { useReplayTour } from '@/hooks/useReplayTour'
import type { UserSettings } from '@/types'
import { useTranslation } from 'react-i18next'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import { useLanguageStore } from '@/store/languageStore'
import InstallPrompt from '@/components/pwa/InstallPrompt'

type Section = 'Profile' | 'Appearance' | 'Language' | 'Notifications' | 'Security' | 'Data'
const sections: Section[] = ['Profile', 'Appearance', 'Language', 'Notifications', 'Security', 'Data']
const defaults: UserSettings = {
  theme: 'system', language: 'en', density: 'comfortable', accent: 'forest',
  notifications: { scan_results: true, weather_alerts: true, tips: true },
}

export default function Settings() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const logout = useAuthStore((s) => s.logout)
  const theme = useThemeStore((s) => s.mode)
  const density = useThemeStore((s) => s.density)
  const accent = useThemeStore((s) => s.accent)
  const applySettings = useThemeStore((s) => s.applySettings)
  const replayTour = useReplayTour()
  const [section, setSection] = useState<Section>('Appearance')
  const [settings, setSettings] = useState<UserSettings>(user?.settings ?? { ...defaults, language: useLanguageStore.getState().language })
  const [password, setPassword] = useState({ current: '', next: '', confirm: '' })
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)

  useEffect(() => {
    const current = user?.settings ?? { ...defaults, language: useLanguageStore.getState().language }
    setSettings(current)
    applySettings(current)
    if (user?.settings?.language) useLanguageStore.getState().setLanguage(user.settings.language)
    // Apply per-user preferences after auth hydration/login; absent settings retain defaults.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.settings])

  const passwordDirty = Boolean(password.current || password.next || password.confirm)
  useEffect(() => {
    const guard = (event: BeforeUnloadEvent) => {
      if (!passwordDirty) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', guard)
    return () => window.removeEventListener('beforeunload', guard)
  }, [passwordDirty])

  useEffect(() => {
    if (!passwordDirty) return
    const guardNavigation = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return
      const link = target.closest('a[href]')
      if (!(link instanceof HTMLAnchorElement)) return
      const destination = new URL(link.href, window.location.href)
      if (destination.origin === window.location.origin && destination.pathname + destination.search !== window.location.pathname + window.location.search) {
        if (!window.confirm('You have unsaved password changes. Leave this page and discard them?')) {
          event.preventDefault()
          event.stopPropagation()
        }
      }
    }
    document.addEventListener('click', guardNavigation, true)
    return () => document.removeEventListener('click', guardNavigation, true)
  }, [passwordDirty])

  const updateSetting = async (next: UserSettings) => {
    const previous = settings
    const previousUser = user
    setSettings(next)
    applySettings(next)
    if (next.language !== settings.language) useLanguageStore.getState().setLanguage(next.language)
    if (user) setUser({ ...user, settings: next })
    try {
      const saved = await toast.promise(
        () => updateCurrentUser({ settings: next }),
        { loading: t('settings.saving'), success: t('settings.saved'), error: (e) => e instanceof Error ? e.message : t('settings.saveError') },
      )
      setUser(saved)
    } catch {
      setSettings(previous)
      applySettings(previous)
      if (previousUser) setUser(previousUser)
    }
  }

  const patch = <K extends keyof UserSettings>(key: K, value: UserSettings[K]) =>
    updateSetting({ ...settings, [key]: value })

  const changePassword = async (event: FormEvent) => {
    event.preventDefault()
    if (password.next !== password.confirm) {
      toast.promise(() => Promise.reject(new Error(t('settings.passwordMismatch', { defaultValue: 'New passwords do not match' }))), {
        loading: 'Checking passwordâ€¦', success: 'Password updated', error: (e) => e instanceof Error ? e.message : 'Password update failed',
      }).catch(() => undefined)
      return
    }
    if (password.next.length < 8 || !/[A-Za-z]/.test(password.next) || !/\d/.test(password.next)) {
      toast.promise(() => Promise.reject(new Error('Use at least 8 characters, including a letter and a number')), {
        loading: 'Checking passwordâ€¦', success: 'Password updated', error: (e) => e instanceof Error ? e.message : 'Password update failed',
      }).catch(() => undefined)
      return
    }
    try {
      await toast.promise(
        () => changeCurrentUserPassword(password.current, password.next),
        { loading: t('settings.saving'), success: t('settings.passwordUpdated'), error: (e) => e instanceof Error ? e.message : t('settings.passwordError') },
      )
      setPassword({ current: '', next: '', confirm: '' })
    } catch { /* toast reports the API error */ }
  }

  const exportData = async () => {
    const data = await toast.promise(
      () => exportCurrentUserData(),
      { loading: t('settings.exportPreparing'), success: t('settings.exportReady'), error: (e) => e instanceof Error ? e.message : t('settings.exportError') },
    )
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `cropcare-data-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  }

  const activeSession = useMemo(() => ({
    device: /Windows/i.test(navigator.userAgent) ? 'Windows computer' : 'Current device',
    browser: /Edg/i.test(navigator.userAgent) ? 'Microsoft Edge' : /Chrome/i.test(navigator.userAgent) ? 'Google Chrome' : /Firefox/i.test(navigator.userAgent) ? 'Firefox' : 'Web browser',
  }), [])

  const panelClass = 'rounded-xl border border-line bg-surface p-5 shadow-card sm:p-6'
  const labelClass = 'mb-1 block text-sm font-medium text-ink'
  const inputClass = 'min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20'

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <InstallPrompt />
      <div>
        <p className="text-sm font-semibold text-primary-700 dark:text-primary-300">{t("settings.eyebrow")}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">{t("settings.title")}</h1>
        <p className="mt-2 text-sm text-ink-muted">{t("settings.subtitle")}</p>
      </div>

      <div className="grid gap-5 md:grid-cols-[210px_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="flex gap-2 overflow-x-auto rounded-xl border border-line bg-surface p-2 md:flex-col md:overflow-visible md:self-start">
          {sections.map((item) => (
            <button key={item} type="button" onClick={() => setSection(item)} aria-current={section === item ? 'page' : undefined}
              className={`min-h-10 shrink-0 rounded-lg px-3 text-left text-sm font-medium transition-colors ${section === item ? 'bg-primary-50 text-primary-800 dark:bg-primary-500/15 dark:text-primary-200' : 'text-ink-muted hover:bg-surface-muted hover:text-ink'}`}>
              {t(`settings.sections.${item}`)}
            </button>
          ))}
        </nav>

        <section className="min-w-0 space-y-5">
          {section === 'Profile' && <div className={panelClass}>
            <h2 className="text-lg font-semibold">{t("settings.profileTitle")}</h2>
            <p className="mt-2 text-sm text-ink-muted">{t("settings.profileText")}</p>
            <Button className="mt-5" to="/profile">{t("settings.openProfile")}</Button>
          </div>}

          {section === 'Appearance' && <div className={panelClass}>
            <h2 className="text-lg font-semibold">{t("settings.sections.Appearance")}</h2>
            <div className="mt-5 space-y-6">
              <div><p className={labelClass}>{t("settings.theme")}</p><SegmentedControl label={t("settings.theme")} value={settings.theme} options={[{ value: 'light', label: t('settings.light') }, { value: 'dark', label: t('settings.dark') }, { value: 'system', label: t('settings.system') }]} onChange={(v) => void patch('theme', v as ThemeMode)} /></div>
              <div><p className={labelClass}>{t("settings.density")}</p><SegmentedControl label={t("settings.density")} value={settings.density} options={[{ value: 'comfortable', label: t('settings.comfortable') }, { value: 'compact', label: t('settings.compact') }]} onChange={(v) => void patch('density', v as DensityMode)} /></div>
              <div><p className={labelClass}>{t("settings.accent")}</p><div className="flex flex-wrap gap-2"><SegmentedControl label={t("settings.accent")} value={settings.accent} options={[{ value: 'forest', label: t('settings.forest') }, { value: 'emerald', label: t('settings.emerald') }, { value: 'teal', label: t('settings.teal') }]} onChange={(v) => void patch('accent', v as AccentMode)} /></div><p className="mt-2 text-xs text-ink-muted">{t("settings.forestNote")}</p></div>
              <p className="text-xs text-ink-subtle">{t("settings.currentDisplay", { theme: t(`settings.${theme}`), density: t(`settings.${density}`), accent: t(`settings.${accent}`) })}</p>
            </div>
          </div>}

          {section === 'Language' && <div className={panelClass}>
            <h2 className="text-lg font-semibold">{t("settings.sections.Language")}</h2>
            <p className="mt-2 text-sm text-ink-muted">{t("settings.languageText")}</p>
            <div className="mt-4 rounded-lg border border-dashed border-line p-4 text-sm text-ink-muted">{t("settings.languageNote")}</div>
            <p className="text-sm font-medium text-ink"><LanguageSwitcher /></p>
          </div>}

          {section === 'Notifications' && <div className={panelClass}>
            <h2 className="text-lg font-semibold">{t("settings.sections.Notifications")}</h2>
            <p className="mt-2 text-sm text-ink-muted">{t("settings.notificationsText")}</p>
            <div className="mt-5 divide-y divide-line">
              <div className="flex items-center justify-between gap-4 py-4"><div><p className="text-sm font-medium">{t("settings.scanResults")}</p><p className="text-xs text-ink-muted">{t("settings.scanResultsText")}</p></div><Switch label={t("settings.scanResults")} checked={settings.notifications.scan_results} onChange={(v) => void updateSetting({ ...settings, notifications: { ...settings.notifications, scan_results: v } })} /></div>
              <div className="flex items-center justify-between gap-4 py-4"><div><p className="text-sm font-medium">{t("settings.weatherAlerts")}</p><p className="text-xs text-ink-muted">{t("settings.weatherAlertsText")}</p></div><Switch label={t("settings.weatherAlerts")} checked={settings.notifications.weather_alerts} onChange={(v) => void updateSetting({ ...settings, notifications: { ...settings.notifications, weather_alerts: v } })} /></div>
              <div className="flex items-center justify-between gap-4 py-4"><div><p className="text-sm font-medium">{t("settings.tips")}</p><p className="text-xs text-ink-muted">{t("settings.tipsText")}</p></div><Switch label={t("settings.tips")} checked={settings.notifications.tips} onChange={(v) => void updateSetting({ ...settings, notifications: { ...settings.notifications, tips: v } })} /></div>
            </div>
          </div>}

          {section === 'Security' && <div className="space-y-5">
            <form className={panelClass} onSubmit={(e) => void changePassword(e)}>
              <h2 className="text-lg font-semibold">{t("settings.changePassword")}</h2>
              <p className="mt-2 text-sm text-ink-muted">{t("settings.passwordRule")}</p>
              <div className="mt-5 grid gap-4">
                <div><label className={labelClass} htmlFor="current-password">{t("settings.currentPassword")}</label><input id="current-password" className={inputClass} type="password" autoComplete="current-password" required value={password.current} onChange={(e) => setPassword({ ...password, current: e.target.value })} /></div>
                <div><label className={labelClass} htmlFor="new-password">{t("settings.newPassword")}</label><input id="new-password" className={inputClass} type="password" autoComplete="new-password" required value={password.next} onChange={(e) => setPassword({ ...password, next: e.target.value })} /></div>
                <div><label className={labelClass} htmlFor="confirm-password">{t("settings.confirmPassword")}</label><input id="confirm-password" className={inputClass} type="password" autoComplete="new-password" required value={password.confirm} onChange={(e) => setPassword({ ...password, confirm: e.target.value })} /></div>
              </div>
              <Button type="submit" className="mt-5" disabled={!password.current || !password.next || !password.confirm}>{t("settings.updatePassword")}</Button>
            </form>
            <div className={panelClass}><h2 className="text-lg font-semibold">{t("settings.activeSession")}</h2><p className="mt-2 text-sm text-ink-muted">{activeSession.device} Â· {activeSession.browser}</p><p className="mt-1 text-xs text-ink-subtle">{t("settings.sessionNote")}</p><Button variant="secondary" className="mt-4" onClick={() => { logout(); navigate('/login', { replace: true }) }}>{t("settings.logout")}</Button></div>
          </div>}

          {section === 'Data' && <div className={panelClass}>
            <h2 className="text-lg font-semibold">{t("settings.sections.Data")}</h2>
            <p className="mt-2 text-sm text-ink-muted">{t("settings.dataDescription")}</p>
            <div className="mt-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-medium">{t("settings.export")}</p><p className="text-xs text-ink-muted">{t("settings.exportDescription")}</p></div><Button variant="secondary" onClick={() => void exportData().catch(() => undefined)}>{t("settings.exportJson")}</Button></div>
              <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-medium">{t("settings.replayTour")}</p><p className="text-xs text-ink-muted">{t("settings.replayTourDescription")}</p></div><Button variant="secondary" onClick={replayTour}>{t("settings.replayTour")}</Button></div>
              {USE_MOCK && <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-medium">{t("settings.resetDemo")}</p><p className="text-xs text-ink-muted">{t("settings.resetDemoDescription")}</p></div><Button variant="secondary" onClick={() => setResetOpen(true)}>{t("settings.resetDemo")}</Button></div>}
              <div className="border-t border-line pt-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold text-danger-700">{t("settings.deleteAccount")}</p><p className="text-xs text-ink-muted">{t("settings.deleteDescription")}</p></div><Button variant="secondary" className="!border-danger-700 !text-danger-700" onClick={() => setDeleteOpen(true)}>{t("settings.deleteAccount")}</Button></div></div>
            </div>
          </div>}
        </section>
      </div>

      <ConfirmDialog open={deleteOpen} onClose={() => setDeleteOpen(false)} title={t("settings.deleteTitle")} message={t("settings.deleteMessage")} tone="danger" confirmLabel={t("settings.deleteAccount")} requiredConfirmationText="DELETE" onConfirm={async () => {
        await toast.promise(() => deleteCurrentUser(), { loading: t("settings.deletingAccount"), success: t("settings.accountDeleted"), error: (e) => e instanceof Error ? e.message : t("settings.deleteFailed") })
        logout()
        navigate('/signup', { replace: true })
      }} />
      <ConfirmDialog open={resetOpen} onClose={() => setResetOpen(false)} title={t("settings.resetDemo")} message={t("settings.resetMessage")} tone="danger" confirmLabel={t("settings.resetDemo")} onConfirm={async () => {
        await toast.promise(() => resetDemoData(), { loading: t("settings.resettingDemo"), success: t("settings.demoReset"), error: (e) => e instanceof Error ? e.message : t("settings.resetFailed") })
        logout()
        navigate('/login', { replace: true })
      }} />
    </div>
  )
}

