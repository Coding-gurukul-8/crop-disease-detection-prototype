import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, Minus, Printer } from 'lucide-react'
import ImageCompareSlider from '@/components/result/ImageCompareSlider'
import ErrorState from '@/components/ui/ErrorState'
import Button from '@/components/ui/Button'
import { fetchPrediction } from '@/services/api'
import type { Prediction } from '@/types'

function dateLabel(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Unknown date'
    : date.toLocaleString()
}

function severityLabel(value?: Prediction['severity']) {
  if (!value) return 'Not available'
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export default function Compare() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const a = Number(params.get('a'))
  const b = Number(params.get('b'))
  const validIds =
    Number.isInteger(a) && a > 0 &&
    Number.isInteger(b) && b > 0 &&
    a !== b

  const [records, setRecords] = useState<[Prediction, Prediction] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    if (!validIds) {
      setError('Invalid comparison links. Please select two different scans from History.')
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')
    setRecords(null)

    Promise.all([fetchPrediction(a), fetchPrediction(b)])
      .then(([first, second]) => {
        if (active) setRecords([first, second])
      })
      .catch(() => {
        if (active) {
          setError('One or both scans could not be found or are not available to your account.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [a, b, validIds])

  if (loading) {
    return <div className="py-16 text-center text-sm text-ink-muted" role="status">Loading both scans...</div>
  }

  if (error || !records) {
    return (
      <div className="mx-auto max-w-2xl py-8">
        <ErrorState message={error || 'The selected scans could not be loaded.'}>
          <Button variant="secondary" onClick={() => navigate('/history')}>Back to History</Button>
        </ErrorState>
      </div>
    )
  }

  const [first, second] = records
  const delta = (second.confidence - first.confidence) * 100
  const difference = Math.abs(delta)
  const DeltaIcon = delta > 0.001 ? ArrowUp : delta < -0.001 ? ArrowDown : Minus
  const deltaText = difference < 0.01
    ? 'No meaningful change'
    : `${difference.toFixed(1)} percentage points ${delta > 0 ? 'higher' : 'lower'}`

  const summary = first.disease !== second.disease
    ? `The detected condition changed from ${first.disease} to ${second.disease}.`
    : difference < 0.01
      ? `Both scans detected ${second.disease} with nearly the same confidence.`
      : `The latest scan has ${deltaText} confidence for ${second.disease}.`

  const rows = [
    ['Crop', first.crop, second.crop],
    ['Detected disease', first.disease, second.disease],
    ['Confidence', `${(first.confidence * 100).toFixed(1)}%`, `${(second.confidence * 100).toFixed(1)}%`],
    ['Severity', severityLabel(first.severity), severityLabel(second.severity)],
    ['Scan date', dateLabel(first.created_at), dateLabel(second.created_at)],
    ['Treatment steps completed', String(first.treatment_completed?.length ?? 0), String(second.treatment_completed?.length ?? 0)],
  ]

  return (
    <main className="compare-print space-y-6 pb-10">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Compare scans</h1>
          <p className="mt-1 text-sm text-ink-muted">Review changes between two crop scans.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => navigate('/history')}>Back to History</Button>
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer size={16} className="mr-2 inline" /> Print
          </Button>
        </div>
      </div>

      <section className="rounded-xl border border-border bg-surface p-4 sm:p-6">
        <h2 className="mb-4 text-lg font-semibold text-ink">Image comparison</h2>
        <ImageCompareSlider
          imageA={first.image_url}
          imageB={second.image_url}
          dateA={dateLabel(first.created_at)}
          dateB={dateLabel(second.created_at)}
        />
      </section>

      <section className="rounded-xl border border-border bg-surface p-4 sm:p-6">
        <h2 className="mb-4 text-lg font-semibold text-ink">Scan differences</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-ink-muted">
                <th className="p-3 font-medium">Metric</th>
                <th className="p-3 font-medium">Scan A</th>
                <th className="p-3 font-medium">Scan B</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, valueA, valueB]) => (
                <tr key={label} className="border-b border-border last:border-0">
                  <th className="p-3 font-medium text-ink">{label}</th>
                  <td className="p-3 text-ink-muted">{valueA}</td>
                  <td className="p-3 font-medium text-ink">{valueB}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 rounded-lg bg-surface-muted p-4">
          <p className="text-sm font-semibold text-ink">Confidence change</p>
          <p className="mt-1 flex items-center gap-2 text-sm text-ink-muted">
            <DeltaIcon size={17} />
            {deltaText}
          </p>
          <p className="mt-3 text-sm text-ink">{summary}</p>
        </div>
      </section>
    </main>
  )
}