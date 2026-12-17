import { Link } from 'react-router-dom'
import Logo from '@/components/brand/Logo'
import ThemeToggle from '@/components/ui/ThemeToggle'
import Button from '@/components/ui/Button'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import { useTranslation } from 'react-i18next'

export default function PublicNavbar() {
  const { t } = useTranslation()
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link to="/" aria-label={t('nav.home', { defaultValue: 'CropCare home' })} className="inline-flex min-h-11 shrink-0 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
          <Logo />
        </Link>
        <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-2">
          <nav aria-label={t('nav.public', { defaultValue: 'Public navigation' })} className="hidden items-center gap-1 md:flex">
            <Button to="/about" variant="ghost">{t('nav.about')}</Button>
            <Button to="/help" variant="ghost">{t('nav.help')}</Button>
          </nav>
          <LanguageSwitcher />
          <ThemeToggle />
          <Button to="/login" variant="ghost">{t('login.title', { ns: 'auth' })}</Button>
          <Button to="/signup">{t('signup.title', { ns: 'auth' })}</Button>
        </div>
      </div>
    </header>
  )
}
