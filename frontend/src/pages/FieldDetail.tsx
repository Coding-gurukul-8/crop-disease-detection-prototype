import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, MapPin, Sprout, Activity } from 'lucide-react'
import { fetchField, fetchHistory } from '@/services/api'
import type { CropField, Prediction } from '@/types'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import Button from '@/components/ui/Button'

const labels: Record<string, string> = {
  healthy: 'Healthy',
  attention: 'Needs attention',
  critical: 'Critical',
  unknown: 'Not scanned',
}

export default function FieldDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [field, setField] = useState<CropField | null>(null)
  const [scans, setScans] = useState<Prediction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useDocumentTitle(field ? `${field.name} — CropCare` : 'Field details — CropCare')

  useEffect(() => {
    let active = true
    const fieldId = Number(id)
    if (!Number.isInteger(fieldId) || fieldId <= 0) {
      setError('Invalid field ID')
      setLoading(false)
      return
    }

    Promise.all([
      fetchField(fieldId),
      fetchHistory({ page: 1, page_size: 100, sort_by: 'created_at', sort_order: 'desc' }),
    ]).then(([fieldData, history]) => {
      if (!active) return
      setField(fieldData)
      setScans(history.items.filter(scan => scan.field_id === fieldId))
    }).catch(() => {
      if (active) setError('Field not found or could not be loaded.')
    }).finally(() => {
      if (active) setLoading(false)
    })

    return () => { active = false }
  }, [id])

  const trend = useMemo(() => {
    const recent = [...scans].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)).slice(-7)
    return recent
  }, [scans])

  if (loading) return <main className="mx-auto max-w-6xl px-4 py-12 text-center text-ink-muted">Loading field...</main>
  if (error || !field) return <main className="mx-auto max-w-6xl px-4 py-12"><EmptyState title="Field unavailable" description={error || 'This field could not be found.'} action={<Button variant="bare" onClick={() => navigate('/fields')} className="rounded-xl bg-primary-700 px-4 py-2 text-white">Back to fields</Button>} /></main>

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <Link to="/fields" className="inline-flex items-center gap-2 text-sm font-medium text-ink-muted hover:text-ink"><ArrowLeft size={17} /> Back to My Fields</Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-primary-50 p-4 text-primary-700"><Sprout size={30} /></div>
          <div>
            <h1 className="text-3xl font-bold text-ink">{field.name}</h1>
            <p className="mt-1 flex items-center gap-2 text-sm text-ink-muted"><MapPin size={15} />{field.location} · {field.crop}</p>
          </div>
        </div>
        <Link to={`/scan?field=${field.id}`} className="rounded-xl bg-primary-700 px-4 py-2.5 font-semibold text-white hover:bg-primary-800">Scan this field</Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card><p className="text-sm text-ink-muted">Area</p><p className="mt-1 text-2xl font-bold">{field.area} acres</p></Card>
        <Card><p className="text-sm text-ink-muted">Health status</p><p className="mt-1 text-2xl font-bold">{labels[field.health_status]}</p></Card>
        <Card><p className="text-sm text-ink-muted">Linked scans</p><p className="mt-1 text-2xl font-bold">{scans.length}</p></Card>
      </div>

      <Card>
        <div className="flex items-center gap-2"><Activity size={19} className="text-primary-700" /><h2 className="font-bold text-ink">Scan trend</h2></div>
        {trend.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-muted">No linked scans yet. Start a scan to begin tracking this field.</p>
        ) : (
          <div className="mt-5 flex h-36 items-end gap-3 border-b border-line pb-1">
            {trend.map((scan, index) => (
              <div key={scan.id} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <div title={`${Math.round(scan.confidence * 100)}% confidence`} className="w-full max-w-12 rounded-t-lg bg-primary-600/80" style={{ height: `${Math.max(8, scan.confidence * 100)}%` }} />
                <span className="text-3xs text-ink-muted">{index + 1}</span>
              </div>
            ))}
          </div>
        )}
        <p className="mt-2 text-xs text-ink-muted">Bars show model confidence for the latest linked scans, in date order.</p>
      </Card>

      <Card>
        <h2 className="font-bold text-ink">Linked scan history</h2>
        {scans.length === 0 ? (
          <div className="py-6"><EmptyState title="No scans linked" description="Choose Scan this field to link your next crop scan here." /></div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-table-lg text-left text-sm">
              <thead><tr className="border-b border-line text-ink-muted"><th className="px-3 py-3">Date</th><th className="px-3 py-3">Crop</th><th className="px-3 py-3">Result</th><th className="px-3 py-3">Confidence</th><th className="px-3 py-3">Details</th></tr></thead>
              <tbody>
                {scans.map(scan => (
                  <tr key={scan.id} className="border-b border-line last:border-0">
                    <td className="px-3 py-3">{new Date(scan.created_at).toLocaleDateString()}</td>
                    <td className="px-3 py-3">{scan.crop}</td>
                    <td className="px-3 py-3">{scan.disease}</td>
                    <td className="px-3 py-3">{Math.round(scan.confidence * 100)}%</td>
                    <td className="px-3 py-3"><Link to={`/result/${scan.id}`} className="font-semibold text-primary-700 hover:underline">View scan</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </main>
  )
}