import { useTranslation } from 'react-i18next'
import Button from '@/components/ui/Button'
import { useDemoLogin } from '@/hooks/useDemoLogin'

interface TryDemoButtonProps {
  variant?: 'primary' | 'secondary' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export default function TryDemoButton({ variant = 'secondary', size = 'lg', className }: TryDemoButtonProps) {
  const { t } = useTranslation('landing')
  const { enabled, loading, start } = useDemoLogin()
  if (!enabled) return null
  return (
    <Button variant={variant} size={size} loading={loading} className={className} onClick={() => void start()}>
      {t('tryDemo')}
    </Button>
  )
}
