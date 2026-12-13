import Button from '@/components/ui/Button'
import { useDemoLogin } from '@/hooks/useDemoLogin'

interface TryDemoButtonProps {
  variant?: 'primary' | 'secondary' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

/** Logs in as the demo user in one click. Renders nothing unless VITE_USE_MOCK==="true". */
export default function TryDemoButton({ variant = 'secondary', size = 'lg', className }: TryDemoButtonProps) {
  const { enabled, loading, start } = useDemoLogin()
  if (!enabled) return null
  return (
    <Button variant={variant} size={size} loading={loading} className={className} onClick={() => void start()}>
      Try the demo
    </Button>
  )
}
