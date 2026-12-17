import { Link } from 'react-router-dom'
import Logo from '@/components/brand/Logo'
import Button from '@/components/ui/Button'
import ThemeToggle from '@/components/ui/ThemeToggle'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import { useTranslation } from 'react-i18next'

const LINKS = [
  { href: '#how-it-works', key: 'howItWorks' },
  { href: '#features', key: 'features' },
  { href: '#crops', key: 'crops' },
  { href: '#faq', key: 'faq' },
] as const

export default function LandingHeader() {
  const { t } = useTranslation('landing')
  return (
    <header className="sticky top-0 z-nav border-b border-line bg-surface/80 backdrop-blur supports-[backdrop-filter]:bg-surface/70">
      <div className="mx-auto flex min-h-16 max-w-page items-center justify-between gap-2 px-4 sm:px-6">
        <Link to="/" aria-label={t('homeLabel')} className="inline-flex min-h-11 shrink-0 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
          <Logo />
        </Link>
        <nav aria-label={t('sectionNavigation')} className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
              {t(link.key)}
            </a>
          ))}
        </nav>
        <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
          <Button to="/login" variant="ghost" className="hidden sm:inline-flex">{t('login')}</Button>
          <Button to="/signup">{t('getStarted')}</Button>
        </div>
      </div>
    </header>
  )
}
