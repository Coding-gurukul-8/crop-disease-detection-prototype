import { Link } from 'react-router-dom'
import Logo from '@/components/brand/Logo'
import ThemeToggle from '@/components/ui/ThemeToggle'
import { useAuth } from '@/hooks/useAuth'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import { useTranslation } from 'react-i18next'

interface FooterLink {
  to: string
  key: string
}

const RESOURCES: FooterLink[] = [
  { to: '/about', key: 'about' },
  { to: '/help', key: 'help' },
]
const LEGAL: FooterLink[] = [
  { to: '/privacy', key: 'privacy' },
  { to: '/terms', key: 'terms' },
]
const PRODUCT_LOGGED_OUT: FooterLink[] = [
  { to: '/#features', key: 'features' },
  { to: '/#how-it-works', key: 'how' },
  { to: '/signup', key: 'getStarted' },
]
const PRODUCT_LOGGED_IN: FooterLink[] = [
  { to: '/dashboard', key: 'dashboard' },
  { to: '/scan', key: 'newScan' },
  { to: '/history', key: 'history' },
]

const linkClass =
  'inline-flex min-h-11 items-center rounded text-sm text-ink-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500'

function Column({ title, links, translate }: { title: string; links: FooterLink[]; translate: (key: string) => string }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <ul className="mt-1">
        {links.map((link) => (
          <li key={link.to}>
            <Link to={link.to} className={linkClass}>{translate(link.key)}</Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

const year = new Date().getFullYear()

export default function Footer({ variant = 'full' }: { variant?: 'full' | 'compact' }) {
  const { isAuthenticated } = useAuth()
  const { t } = useTranslation()

  const translateFooterLink = (key: string) => {
    if (key === 'about' || key === 'help' || key === 'privacy' || key === 'terms' || key === 'dashboard' || key === 'history') {
      return t(`nav.${key}`)
    }
    return t(`footer.${key}`)
  }

  if (variant === 'compact') {
    return (
      <footer className="no-print border-t border-line bg-surface">
        <h2 className="sr-only">{t('footer.siteFooter', { defaultValue: 'Site footer' })}</h2>
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-1 px-4 py-3 text-center sm:flex-row sm:px-6 sm:text-left">
          <p className="text-sm text-ink-muted">© {year} CropCare · {t('footer.prototype', { defaultValue: 'Prototype' })}</p>
          <LanguageSwitcher compact />
          <nav aria-label={t('footer.footerNavigation', { defaultValue: 'Footer navigation' })} className="flex flex-wrap justify-center gap-x-4">
            {[...RESOURCES, ...LEGAL].map((link) => (
              <Link key={link.to} to={link.to} className={linkClass}>{translateFooterLink(link.key)}</Link>
            ))}
          </nav>
        </div>
      </footer>
    )
  }

  return (
    <footer className="no-print border-t border-line bg-surface">
      <h2 className="sr-only">{t('footer.siteFooter', { defaultValue: 'Site footer' })}</h2>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="space-y-3">
            <Logo />
            <p className="max-w-xs text-sm text-ink-muted">{t('footer.tagline')}</p>
          </div>
          <Column title={t('footer.product')} links={isAuthenticated ? PRODUCT_LOGGED_IN : PRODUCT_LOGGED_OUT} translate={translateFooterLink} />
          <Column title={t('footer.resources')} links={RESOURCES} translate={translateFooterLink} />
          <Column title={t('footer.legal')} links={LEGAL} translate={translateFooterLink} />
        </div>
        <div className="mt-8 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-muted">© {year} CropCare. {t('footer.copyright')}</p>
          <div className="flex flex-wrap items-center gap-3">
            <LanguageSwitcher compact />
            <ThemeToggle variant="segmented" />
          </div>
        </div>
      </div>
    </footer>
  )
}
