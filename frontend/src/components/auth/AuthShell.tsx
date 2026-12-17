import { Leaf, ScanSearch, ClipboardList } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import SuccessCelebration from '@/components/auth/SuccessCelebration'
import LeafPattern from '@/components/brand/LeafPattern'
import Logo from '@/components/brand/Logo'
import Icon from '@/components/ui/Icon'
import ThemeToggle from '@/components/ui/ThemeToggle'

interface AuthShellProps {
  title: string
  subtitle?: string
  celebrating?: boolean
  celebrationMessage?: string
  children: ReactNode
}

const BENEFITS = [
  { icon: ScanSearch, key: 'benefit1', delay: '0s' },
  { icon: ClipboardList, key: 'benefit2', delay: '1s' },
  { icon: Leaf, key: 'benefit3', delay: '2s' },
] as const

export default function AuthShell({
  title,
  subtitle,
  celebrating = false,
  celebrationMessage,
  children,
}: AuthShellProps) {
  const { t } = useTranslation('auth')

  return (
    <main className="flex flex-1 bg-surface">
      <aside className="relative hidden w-aside max-w-2xl shrink-0 flex-col justify-between overflow-hidden bg-hero-gradient p-12 text-white lg:flex">
        <LeafPattern className="text-primary-50 opacity-10" />

        <span className="relative inline-flex items-center gap-2">
          <Leaf className="h-8 w-8" aria-hidden="true" />
          <span className="text-2xl font-bold tracking-tight">CropCare</span>
        </span>

        <div className="relative space-y-8">
          <p className="max-w-sm text-4xl font-bold leading-tight">
            {t('shared.brandHeadline')}
          </p>

          <ul className="space-y-4">
            {BENEFITS.map(({ icon, key, delay }, i) => (
              <li
                key={key}
                style={{ animationDelay: delay }}
                className={`flex max-w-sm items-center gap-3 rounded-xl2 border border-primary-50/20 bg-primary-50/10 p-4 backdrop-blur motion-safe:animate-float motion-reduce:animate-none ${i === 1 ? 'ml-8' : ''}`}
              >
                <Icon icon={icon} size="lg" />
                <span className="text-sm font-medium">{t(`shared.${key}`)}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-sm text-primary-100">
          {t('shared.prototypeNotice')}
        </p>
      </aside>

      <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-8">
        <div className="absolute right-3 top-3">
          <ThemeToggle />
        </div>

        <div className="w-full max-w-md">
          <div className="mb-6 flex flex-col items-center text-center lg:hidden">
            <Link
              to="/"
              aria-label={t('shared.homeLabel')}
              className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              <Logo size="lg" />
            </Link>
            <p className="mt-2 text-sm text-ink-muted">
              {t('shared.mobileSubtitle')}
            </p>
          </div>

          <h1 className="text-2xl font-bold">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>}
          <div className="mt-5">{children}</div>
        </div>

        {celebrating && (
          <SuccessCelebration
            message={celebrationMessage ?? t('shared.accountCreated')}
          />
        )}
      </div>
    </main>
  )
}
