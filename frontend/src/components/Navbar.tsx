import NotificationBell from '@/components/NotificationBell'
import { AnimatePresence, motion } from 'framer-motion'
import { scaleIn } from '@/utils/motion'
import { useCallback, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { ChevronDownIcon } from '@/components/icons'
import { Search } from 'lucide-react'
import Kbd from '@/components/ui/Kbd'
import Logo from '@/components/brand/Logo'
import Avatar from '@/components/ui/Avatar'
import ThemeToggle from '@/components/ui/ThemeToggle'
import Button from '@/components/ui/Button'
import { useAuth } from '@/hooks/useAuth'
import { useDismiss } from '@/hooks/useDismiss'
import { useLogout } from '@/hooks/useLogout'
import { useTranslation } from 'react-i18next'
import LanguageSwitcher from '@/components/LanguageSwitcher'

const NAV_ITEMS = [
  { to: '/dashboard', key: 'dashboard' },
  { to: '/insights', key: 'insights' },
  { to: '/advisory', key: 'advisory' },
  { to: '/scan', key: 'scan' },
  { to: '/history', key: 'history' },
  { to: '/profile', key: 'profile' },
] as const

// Overflow ("More") menu: secondary pages, kept out of the main bar so it never gets crowded.
const MORE_ITEMS = [
  { to: '/library', key: 'diseaseLibrary' },
  { to: '/about', key: 'about' },
  { to: '/help', key: 'help' },
  { to: '/settings', key: 'settings' },
  { to: '/privacy', key: 'privacy' },
  { to: '/terms', key: 'terms' },
] as const

// min-h-11 = 44px touch target.
const navLinkClass =
  (block: boolean) =>
  ({ isActive }: { isActive: boolean }) =>
    `flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${block ? 'w-full' : ''} ${isActive ? 'bg-primary-50 dark:bg-primary-500/15 text-primary-800 dark:text-primary-200' : 'text-ink-muted hover:bg-surface-muted hover:text-ink'}`

/** The one navbar for every authenticated page. Rendered only by Layout. */
export default function Navbar() {
  const { user } = useAuth()
  const { t } = useTranslation()
  const handleLogout = useLogout()
  const [menuOpen, setMenuOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const moreRef = useRef<HTMLDivElement>(null)
  const headerRef = useRef<HTMLElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const closeMobile = useCallback(() => setMobileOpen(false), [])
  const closeMore = useCallback(() => setMoreOpen(false), [])

  // Outside click or Escape closes the avatar dropdown; the mobile panel closes the same way.
  useDismiss(menuRef, menuOpen, closeMenu)
  useDismiss(moreRef, moreOpen, closeMore)
  useDismiss(headerRef, mobileOpen, closeMobile)

  const name = user?.name ?? ''

  return (
    <header ref={headerRef} className="sticky top-0 z-nav border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link to="/dashboard" aria-label="CropCare home" className="inline-flex min-h-11 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
            <span className="inline-flex sm:hidden"><Logo variant="mark" /></span>
            <span className="hidden sm:inline-flex"><Logo /></span>
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.to} to={item.to} className={navLinkClass(false)}>
                {t(`nav.${item.key}`)}
              </NavLink>
            ))}
            <div ref={moreRef} className="relative">
              <Button variant="ghost" ariaExpanded={moreOpen} ariaControls="more-menu" onClick={() => setMoreOpen((open) => !open)}>
                {t('nav.more')}
                <ChevronDownIcon className={`ml-1 h-4 w-4 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
              </Button>
              <AnimatePresence>
                {moreOpen && (
                  <motion.div key="more" variants={scaleIn} initial="hidden" animate="visible" exit="exit" id="more-menu" className="absolute left-0 z-dropdown mt-2 w-52 origin-top-left rounded-card border border-line bg-surface p-2 shadow-card">
                    <div className="flex flex-col gap-1">
                      {MORE_ITEMS.map((item) => (
                        <Button key={item.to} variant="ghost" fullWidth to={item.to} className="!justify-start" onClick={closeMore}>
                          {t(`nav.${item.key}`)}
                        </Button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            className="gap-2"
            onClick={() => window.dispatchEvent(new Event('cropcare:open-command-palette'))}
          >
            <Search size={18} />
            <span className="sr-only text-sm sm:not-sr-only">{t("nav.search")}</span>
            <span className="hidden sm:inline" aria-hidden="true"><Kbd>Ctrl K</Kbd></span>
          </Button>
          <span data-tour="notifications" className="inline-flex">
            <NotificationBell />
          </span>
          {/* Hidden on phones: the 375px navbar overflowed. The Footer still offers the language switcher. */}
          <span className="hidden sm:inline-flex">
            <LanguageSwitcher />
          </span>
          <span data-tour="theme" className="inline-flex">
            <ThemeToggle />
          </span>
          <div ref={menuRef} className="relative">
            <Button
              variant="ghost"
              ariaLabel={t("nav.account")}
              ariaExpanded={menuOpen}
              ariaControls="account-menu"
              className="min-w-11 !rounded-full !px-1"
              onClick={() => {
                setMobileOpen(false)
                setMenuOpen((open) => !open)
              }}
            >
              <Avatar photoUrl={user?.profile_photo_url} name={name} size="sm" decorative />
            </Button>
            <AnimatePresence>
            {menuOpen && (
              <motion.div key="menu" variants={scaleIn} initial="hidden" animate="visible" exit="exit" id="account-menu" className="absolute right-0 z-dropdown origin-top-right mt-2 w-56 rounded-card border border-line bg-surface p-2 shadow-card">
                <div className="border-b border-line px-3 pb-2 pt-1">
                  <p className="truncate text-sm font-semibold text-ink">{name}</p>
                  <p className="truncate text-xs text-ink-muted">{user?.email}</p>
                </div>
                <div className="mt-2 flex flex-col gap-1">
                  <Button variant="ghost" fullWidth to="/profile" className="!justify-start" onClick={closeMenu}>
                    {t("nav.profile")}
                  </Button>
                  <Button variant="ghost" fullWidth to="/settings" className="!justify-start" onClick={closeMenu}>
                    {t("nav.settings")}
                  </Button>
                  <Button
                    variant="ghost"
                    fullWidth
                    className="!justify-start"
                    onClick={() => {
                      closeMenu()
                      handleLogout()
                    }}
                  >
                    {t("nav.logout")}
                  </Button>
                </div>
              </motion.div>
            )}
            </AnimatePresence>
          </div>

          <div className="md:hidden">
            <Button
              variant="ghost"
              ariaLabel={mobileOpen ? 'Close menu' : 'Open menu'}
              ariaExpanded={mobileOpen}
              ariaControls="mobile-menu"
              className="min-w-11 !px-2"
              onClick={() => {
                setMenuOpen(false)
                setMobileOpen((open) => !open)
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-6 w-6" aria-hidden="true">
                {mobileOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
              </svg>
            </Button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <nav id="mobile-menu" aria-label="Mobile" className="border-t border-line bg-surface px-4 py-2 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.to} to={item.to} className={navLinkClass(true)} onClick={closeMobile}>
                {t(`nav.${item.key}`)}
              </NavLink>
            ))}
            {MORE_ITEMS.map((item) => (
              <NavLink key={item.to} to={item.to} className={navLinkClass(true)} onClick={closeMobile}>
                {t(`nav.${item.key}`)}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </header>
  )
}
