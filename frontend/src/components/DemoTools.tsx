// PROTOTYPE CONVENIENCE — delete this file (and its use in NewScan.tsx) before a real release.
import { useState } from 'react'

// Must match the key the mock backend reads (services/mock/mockApi.ts). Duplicated on purpose:
// pages never import mock code.
const FAIL_NEXT_KEY = 'cropcare-mock-fail-next'

export default function DemoTools() {
  // Re-read on mount: the mock clears the flag after it fires once.
  const [failNext, setFailNext] = useState(() => localStorage.getItem(FAIL_NEXT_KEY) === 'true')

  const toggle = (checked: boolean) => {
    setFailNext(checked)
    if (checked) localStorage.setItem(FAIL_NEXT_KEY, 'true')
    else localStorage.removeItem(FAIL_NEXT_KEY)
  }

  return (
    <details className="mt-8 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm text-neutral-600">
      <summary className="cursor-pointer select-none py-1 font-medium text-neutral-700">Demo tools</summary>
      <div className="space-y-2 pb-2 pt-1">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={failNext} onChange={(event) => toggle(event.target.checked)} className="h-4 w-4 accent-primary-700" />
          Simulate server error on next scan
        </label>
        <p>Tip: name your file uncertain.jpg to see the low-confidence result.</p>
      </div>
    </details>
  )
}
