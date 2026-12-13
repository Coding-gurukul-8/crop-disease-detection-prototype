import { Link } from 'react-router-dom'
import Logo from '@/components/brand/Logo'
import ThemeToggle from '@/components/ui/ThemeToggle'
import Button from '@/components/ui/Button'

/** Simplified bar for logged-out visitors on public pages (/about, /help, legal): logo + links + Log in / Sign up. */
export default function PublicNavbar() {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" aria-label="CropCare home" className="inline-flex min-h-11 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
          <Logo />
        </Link>
        <div className="flex items-center gap-1 sm:gap-2">
          <nav aria-label="Public" className="hidden items-center gap-1 md:flex">
            <Button to="/about" variant="ghost">
              About
            </Button>
            <Button to="/help" variant="ghost">
              Help
            </Button>
          </nav>
          <ThemeToggle />
          <Button to="/login" variant="ghost">
            Log in
          </Button>
          <Button to="/signup">Sign up</Button>
        </div>
      </div>
    </header>
  )
}
