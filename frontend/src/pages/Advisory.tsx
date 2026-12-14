import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import AdvisoryCard from '@/components/AdvisoryCard'
import CropCalendarCard from '@/components/CropCalendarCard'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import { USE_MOCK } from '@/services/api'

export default function Advisory() {
  const { user } = useAuth()
  const profileLocation = user?.location?.trim() ?? ''
  const [override, setOverride] = useState('')
  const [applied, setApplied] = useState('')

  const location = applied || profileLocation || null

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <Link to="/dashboard" className="text-sm text-primary-700 underline dark:text-primary-300">← Dashboard</Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-ink">Field advisory</h1>
          {USE_MOCK && <span className="rounded-full bg-warning-500/10 px-2.5 py-1 text-xs font-medium text-warning-700 dark:text-warning-300">Sample data</span>}
        </div>
        <p className="mt-1 text-sm text-ink-muted">Weather overview and general crop-risk information.</p>
      </div>

      <section className="rounded-2xl border border-line bg-surface p-4">
        <h2 className="font-semibold text-ink">Location for this session</h2>
        <p className="mt-1 text-sm text-ink-muted">Your profile location is used by default. An override applies only while this page remains open.</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <Input label="Location override" value={override} onChange={setOverride} placeholder={profileLocation || 'Enter a city or region'} />
          </div>
          <Button disabled={!override.trim()} onClick={() => setApplied(override.trim())}>Apply for session</Button>
          <Button variant="secondary" onClick={() => { setOverride(''); setApplied('') }}>Use profile location</Button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AdvisoryCard location={location} />
        <CropCalendarCard crops={user?.preferred_crops ?? []} />
      </div>

      <p className="text-xs text-ink-muted">This prototype uses deterministic sample weather, not a live weather provider. Risk levels are illustrative and must not be treated as a diagnosis or a substitute for local agricultural guidance.</p>
    </main>
  )
}