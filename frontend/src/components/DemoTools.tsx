// PROTOTYPE CONVENIENCE — delete this file (and its uses in NewScan.tsx and Profile.tsx) before a real release.
import { useState } from 'react'
import Button from '@/components/ui/Button'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import { useLogout } from '@/hooks/useLogout'
import { resetDemoData } from '@/services/api'
import { safeLocalStorage } from '@/utils/safeStorage'

// Must match the keys the mock backend reads (services/mock/mockApi.ts). Duplicated on purpose:
// pages never import mock code.
const FAIL_NEXT_KEY = 'cropcare-mock-fail-next'
const OFFLINE_KEY = 'cropcare-mock-offline'

function Toggle({ storageKey, label }: { storageKey: string; label: string }) {
  // Read on mount: the mock clears the "next scan" flag after it fires once.
  const [on, setOn] = useState(() => safeLocalStorage.getItem(storageKey) === 'true')

  const toggle = (checked: boolean) => {
    setOn(checked)
    if (checked) safeLocalStorage.setItem(storageKey, 'true')
    else safeLocalStorage.removeItem(storageKey)
  }

  return (
    <label className="flex min-h-11 items-center gap-2">
      <input type="checkbox" checked={on} onChange={(event) => toggle(event.target.checked)} className="h-4 w-4 shrink-0 accent-primary-700" />
      {label}
    </label>
  )
}

export default function DemoTools() {
  const logout = useLogout()
  const [confirming, setConfirming] = useState(false)

  const reset = async () => {
    safeLocalStorage.removeItem(FAIL_NEXT_KEY)
    safeLocalStorage.removeItem(OFFLINE_KEY)
    await resetDemoData()
    logout()
  }

  return (
    <details className="rounded-lg border border-line bg-surface px-4 text-sm text-ink-muted">
      <summary className="min-h-11 cursor-pointer select-none py-3 font-medium text-ink-muted">Demo tools</summary>
      <div className="space-y-1 pb-3">
        <Toggle storageKey={FAIL_NEXT_KEY} label="Simulate server error on next scan" />
        <Toggle storageKey={OFFLINE_KEY} label="Simulate offline (all requests fail)" />
        <p>Tip: the file name steers the demo result. Try uncertain.jpg (low confidence), soybean_healthy.jpg, orange_greening.jpg, tomato_late_blight.jpg, squash_powdery.jpg or peach_bacterial.jpg.</p>
        <Button variant="ghost" onClick={() => setConfirming(true)}>
          Reset demo data
        </Button>
        <ConfirmDialog
          open={confirming}
          onClose={() => setConfirming(false)}
          title="Reset demo data?"
          message="This restores the sample data and logs you out. Your demo changes are lost."
          tone="danger"
          confirmLabel="Reset data"
          onConfirm={reset}
        />
      </div>
    </details>
  )
}
