import { Link } from 'react-router-dom'
import Logo from '@/components/brand/Logo'
import Button from '@/components/ui/Button'
import ThemeToggle from '@/components/ui/ThemeToggle'

const LINKS = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#features', label: 'Features' },
  { href: '#crops', label: 'Crops' },
  { href: '#faq', label: 'FAQ' },
]

/** Sticky, translucent top bar for the marketing page. */
export default function LandingHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/80 backdrop-blur supports-[backdrop-filter]:bg-surface/70">
      <div className="mx-auto flex h-16 max-w-page items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" aria-label="CropCare home" className="inline-flex min-h-11 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
          <Logo />
        </Link>
        <nav aria-label="Page sections" className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
              {link.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          <Button to="/login" variant="ghost" className="hidden sm:inline-flex">
            Log in
          </Button>
          <Button to="/signup">Get started</Button>
        </div>
      </div>
    </header>
  )
}
