import { Link } from 'react-router-dom'
import Logo from '@/components/brand/Logo'
import SegmentedControl from '@/components/ui/SegmentedControl'
import ThemeToggle from '@/components/ui/ThemeToggle'
import { useAuth } from '@/hooks/useAuth'
import { LANGUAGES, useLanguageStore } from '@/store/languageStore'

interface FooterLink {
  to: string
  label: string
}

const RESOURCES: FooterLink[] = [
  { to: '/about', label: 'About' },
  { to: '/help', label: 'Help Center' },
]
const LEGAL: FooterLink[] = [
  { to: '/privacy', label: 'Privacy Policy' },
  { to: '/terms', label: 'Terms of Service' },
]
const PRODUCT_LOGGED_OUT: FooterLink[] = [
  { to: '/#features', label: 'Features' },
  { to: '/#how-it-works', label: 'How it works' },
  { to: '/signup', label: 'Get started' },
]
const PRODUCT_LOGGED_IN: FooterLink[] = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/scan', label: 'New scan' },
  { to: '/history', label: 'History' },
]

const linkClass =
  'inline-flex min-h-11 items-center rounded text-sm text-ink-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500'

function Column({ title, links }: { title: string; links: FooterLink[] }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <ul className="mt-1">
        {links.map((link) => (
          <li key={link.to}>
            <Link to={link.to} className={linkClass}>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

const year = new Date().getFullYear()

/** `full` for public/marketing pages, `compact` at the bottom of the authenticated layout. */
export default function Footer({ variant = 'full' }: { variant?: 'full' | 'compact' }) {
  const { isAuthenticated } = useAuth()
  const language = useLanguageStore((state) => state.language)
  const setLanguage = useLanguageStore((state) => state.setLanguage)

  if (variant === 'compact') {
    return (
      <footer className="no-print border-t border-line bg-surface">
        <h2 className="sr-only">Site footer</h2>
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-1 px-4 py-3 text-center sm:flex-row sm:px-6 sm:text-left">
          <p className="text-sm text-ink-muted">© {year} CropCare · Prototype</p>
          <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-4">
            {[...RESOURCES, ...LEGAL].map((link) => (
              <Link key={link.to} to={link.to} className={linkClass}>
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </footer>
    )
  }

  return (
    <footer className="no-print border-t border-line bg-surface">
      <h2 className="sr-only">Site footer</h2>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="space-y-3">
            <Logo />
            <p className="max-w-xs text-sm text-ink-muted">Spot crop diseases early and protect your harvest.</p>
          </div>
          <Column title="Product" links={isAuthenticated ? PRODUCT_LOGGED_IN : PRODUCT_LOGGED_OUT} />
          <Column title="Resources" links={RESOURCES} />
          <Column title="Legal" links={LEGAL} />
        </div>
        <div className="mt-8 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-muted">© {year} CropCare. Prototype built for a college project.</p>
          <div className="flex flex-wrap items-center gap-3">
            <SegmentedControl label="Language" value={language} options={LANGUAGES} onChange={setLanguage} />
            <ThemeToggle variant="segmented" />
          </div>
        </div>
      </div>
    </footer>
  )
}
