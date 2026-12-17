import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchFields, updatePrediction } from '@/services/api'
import type { CropField, Prediction } from '@/types'
import Select from '@/components/ui/Select'

export default function PredictionFieldLink({ prediction }: { prediction: Prediction }) {
  const [fields, setFields] = useState<CropField[]>([])
  const [selectedId, setSelectedId] = useState(
    prediction.field_id == null ? '' : String(prediction.field_id),
  )
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    fetchFields()
      .then((data) => {
        if (active) setFields(data)
      })
      .catch(() => {
        if (active) setFields([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [])

  const saveField = async (nextId: string) => {
    const previousId = selectedId
    setSelectedId(nextId)
    setSaving(true)
    setMessage('')

    try {
      await updatePrediction(prediction.id, {
        field_id: nextId ? Number(nextId) : null,
      })
      setMessage('Field link saved.')
    } catch {
      setSelectedId(previousId)
      setMessage('Could not update the field link. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="my-4 rounded-2xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold text-ink">Field tracking</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Link this scan to a field or change its field.
          </p>
        </div>
        <Link to="/fields" className="text-sm font-semibold text-primary-700 hover:underline dark:text-primary-300">
          Manage fields
        </Link>
      </div>

      <div className="mt-3">
        {loading ? (
          <p className="text-sm text-ink-muted">Loading fields...</p>
        ) : fields.length === 0 ? (
          <p className="text-sm text-ink-muted">
            No fields available. <Link to="/fields" className="font-semibold text-primary-600 hover:underline">Add a field</Link> first.
          </p>
        ) : (
          <Select
            label="Linked field"
            value={selectedId}
            onChange={saveField}
            placeholder="No field selected"
            clearable
            disabled={saving}
            options={fields.map((field) => ({
              value: String(field.id),
              label: `${field.name} · ${field.crop}`,
            }))}
          />
        )}
      </div>

      {saving && <p className="mt-2 text-xs text-ink-muted">Saving...</p>}
      {message && <p role="status" className="mt-2 text-xs text-ink-muted">{message}</p>}

      {selectedId && fields.some((field) => String(field.id) === selectedId) && (
        <Link
          to={`/fields/${selectedId}`}
          className="mt-3 inline-block text-sm font-semibold text-primary-700 hover:underline"
        >
          View linked field
        </Link>
      )}
    </section>
  )
}