// PROTOTYPE CONVENIENCE — delete this file (and its use in Login.tsx) before a real release.
import Button from '@/components/ui/Button'

const DEMO_EMAIL = 'demo@cropcare.app'
const DEMO_PASSWORD = 'Demo@1234'

interface DemoAccountHintProps {
  onUse: (email: string, password: string) => void
}

export default function DemoAccountHint({ onUse }: DemoAccountHintProps) {
  return (
    <div className="mt-5 rounded-lg border border-neutral-200 bg-neutral-50 p-3">
      <p className="text-sm text-neutral-700">
        Demo account: <span className="font-medium">{DEMO_EMAIL}</span> / <span className="font-medium">{DEMO_PASSWORD}</span>
      </p>
      <div className="mt-2">
        <Button variant="secondary" size="sm" onClick={() => onUse(DEMO_EMAIL, DEMO_PASSWORD)}>
          Use demo account
        </Button>
      </div>
    </div>
  )
}
