import { useTranslation } from 'react-i18next'
import Button from '@/components/ui/Button'
import { DEMO_EMAIL, DEMO_PASSWORD } from '@/utils/demoAccount'

interface DemoAccountHintProps {
  onUse: (email: string, password: string) => void
}

export default function DemoAccountHint({ onUse }: DemoAccountHintProps) {
  const { t } = useTranslation('auth')

  return (
    <div className="mt-5 rounded-lg border border-line bg-surface-muted p-3">
      <p className="text-sm text-ink-muted">
        {t('shared.demoAccount')}{' '}
        <span className="font-medium">{DEMO_EMAIL}</span>
        {' / '}
        <span className="font-medium">{DEMO_PASSWORD}</span>
      </p>

      <div className="mt-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onUse(DEMO_EMAIL, DEMO_PASSWORD)}
        >
          {t('shared.useDemo')}
        </Button>
      </div>
    </div>
  )
}
