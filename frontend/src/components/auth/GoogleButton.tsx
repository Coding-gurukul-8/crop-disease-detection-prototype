import { useTranslation } from 'react-i18next'
import Button from '@/components/ui/Button'
import Tooltip from '@/components/ui/Tooltip'

/** PLACEHOLDER: social login is not built. Disabled on purpose. */
export default function GoogleButton() {
  const { t } = useTranslation('auth')

  return (
    <div className="mt-5">
      <div
        className="relative mb-4 flex items-center"
        role="separator"
        aria-label={t('shared.or')}
      >
        <span className="h-px flex-1 bg-line" />
        <span className="px-3 text-xs uppercase tracking-wide text-ink-subtle">
          {t('shared.or')}
        </span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <div className="[&>span]:w-full">
        <Tooltip content={t('shared.comingSoon')} focusable>
          <Button variant="secondary" fullWidth disabled>
            {t('shared.google')}
          </Button>
        </Tooltip>
      </div>
    </div>
  )
}
