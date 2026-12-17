import { useState } from 'react'
import Button from '@/components/ui/Button'
import { USE_MOCK } from '@/services/api'
import { safeSessionStorage } from '@/utils/safeStorage'

const DISMISSED_KEY = 'cropcare-demo-banner-dismissed'

export default function DemoBanner() {
  const [dismissed, setDismissed] = useState(() => safeSessionStorage.getItem(DISMISSED_KEY) === 'true')
  if (!USE_MOCK || dismissed) return null

  return (
    <div role="note" data-demo-chrome className="no-print flex items-center justify-center gap-2 bg-primary-800 px-4 text-sm text-white">
      <p className="py-2">Prototype demo — running on sample data</p>
      <Button
        variant="ghost"
        size="sm"
        ariaLabel="Dismiss demo banner"
        className="shrink-0 !text-white hover:!text-ink"
        onClick={() => {
          safeSessionStorage.setItem(DISMISSED_KEY, 'true')
          setDismissed(true)
        }}
      >
        ×
      </Button>
    </div>
  )
}
