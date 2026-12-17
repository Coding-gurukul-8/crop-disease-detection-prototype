import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Plus, Sprout, Pencil, Trash2, Search } from 'lucide-react'
import { fetchFields, fetchDiseases, createField, updateField, deleteField } from '@/services/api'
import type { CropField, Disease, FieldCreate } from '@/types'
import Modal from '@/components/ui/Modal'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import Select from '@/components/ui/Select'
import EmptyState from '@/components/ui/EmptyState'
import Card from '@/components/ui/Card'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import Button from '@/components/ui/Button'

const statusStyles: Record<string, string> = {
  healthy: 'bg-primary-100 text-primary-700',
  attention: 'bg-warning-50 text-warning-700',
  critical: 'bg-danger-50 text-danger-700',
  unknown: 'bg-surface-muted text-ink-muted',
}

const statusLabels: Record<string, string> = {
  healthy: 'Healthy',
  attention: 'Needs attention',
  critical: 'Critical',
  unknown: 'Not scanned',
}

const emptyForm: FieldCreate = { name: '', crop: '', area: 1, location: '' }

function relativeDate(value: string | null): string {
  if (!value) return 'No scans yet'
  const days = Math.floor((Date.now() - new Date(value).getTime()) / 86400000)
  if (days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 30) return `${days} days ago`
  if (days < 365) return `${Math.floor(days / 30)} months ago`
  return `${Math.floor(days / 365)} years ago`
}

export default function Fields() {
  useDocumentTitle('My Fields — CropCare')
  const [fields, setFields] = useState<CropField[]>([])
  const [diseases, setDiseases] = useState<Disease[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [health, setHealth] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<CropField | null>(null)
  const [form, setForm] = useState<FieldCreate>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<CropField | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const result = await fetchFields()
      setFields(result)
      setError('')
    } catch {
      setError('Could not load your fields. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
    fetchDiseases().then(setDiseases).catch(() => setDiseases([]))
  }, [refresh])

  const crops = [...new Set(diseases.map((d) => d.crop))]
  const filtered = fields.filter((field) => {
    const matchesSearch = `${field.name} ${field.crop} ${field.location}`.toLowerCase().includes(search.toLowerCase())
    return matchesSearch && (health === 'all' || field.health_status === health)
  })

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setModalOpen(true)
  }

  const openEdit = (field: CropField) => {
    setEditing(field)
    setForm({ name: field.name, crop: field.crop, area: field.area, location: field.location })
    setModalOpen(true)
  }

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!form.name.trim() || !form.crop || !form.location.trim() || !Number.isFinite(Number(form.area)) || Number(form.area) <= 0) return
    setSaving(true)
    try {
      const payload = { ...form, name: form.name.trim(), location: form.location.trim(), area: Number(form.area) }
      if (editing) await updateField(editing.id, payload)
      else await createField(payload)
      setModalOpen(false)
      await refresh()
    } catch {
      setError('Could not save the field. Check the details and try again.')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!deleteTarget) return
    await deleteField(deleteTarget.id)
    setDeleteTarget(null)
    await refresh()
  }

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-primary-700">Farm management</p>
          <h1 className="text-3xl font-bold text-ink">My Fields</h1>
          <p className="mt-1 text-sm text-ink-muted">Manage your plots and track crop health through linked scans.</p>
        </div>
        <Button variant="bare" onClick={openCreate} className="inline-flex items-center gap-2 rounded-xl bg-primary-700 px-4 py-2.5 font-semibold text-white hover:bg-primary-800">
          <Plus size={18} /> Add field
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card><p className="text-sm text-ink-muted">Total fields</p><p className="mt-1 text-2xl font-bold">{fields.length}</p></Card>
        <Card><p className="text-sm text-ink-muted">Healthy</p><p className="mt-1 text-2xl font-bold text-primary-700">{fields.filter(f => f.health_status === 'healthy').length}</p></Card>
        <Card><p className="text-sm text-ink-muted">Needs attention</p><p className="mt-1 text-2xl font-bold text-warning-700">{fields.filter(f => f.health_status === 'attention').length}</p></Card>
        <Card><p className="text-sm text-ink-muted">Critical</p><p className="mt-1 text-2xl font-bold text-danger-700">{fields.filter(f => f.health_status === 'critical').length}</p></Card>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <Search size={17} className="absolute left-3 top-3 text-ink-muted" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search fields, crops or locations..." className="w-full rounded-xl border border-line bg-surface py-2.5 pl-10 pr-3 text-sm text-ink" />
        </label>
        <select value={health} onChange={e => setHealth(e.target.value)} className="rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-ink">
          <option value="all">All health statuses</option>
          <option value="healthy">Healthy</option>
          <option value="attention">Needs attention</option>
          <option value="critical">Critical</option>
          <option value="unknown">Not scanned</option>
        </select>
      </div>

      {error && <p role="alert" className="rounded-xl bg-danger-50 p-3 text-sm text-danger-700">{error}</p>}

      {loading ? (
        <p className="py-12 text-center text-ink-muted">Loading fields...</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          title={fields.length === 0 ? 'No fields added yet' : 'No matching fields'}
          description={fields.length === 0 ? 'Add your first field to organize crop scans and monitor its health.' : 'Try changing your search or health filter.'}
          icon={<Sprout size={36} />}
          action={fields.length === 0 ? <Button variant="bare" onClick={openCreate} className="rounded-xl bg-primary-700 px-4 py-2 text-white">Add your first field</Button> : undefined}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map(field => (
            <Card key={field.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="rounded-xl bg-primary-50 p-3 text-primary-700"><Sprout size={23} /></div>
                  <div className="min-w-0">
                    <h2 className="truncate font-bold text-ink">{field.name}</h2>
                    <p className="text-sm text-ink-muted">{field.crop}</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button variant="bare" ariaLabel={`Edit ${field.name}`} onClick={() => openEdit(field)} className="rounded-lg p-2 text-ink-muted hover:bg-surface-hover"><Pencil size={16} /></Button>
                  <Button variant="bare" ariaLabel={`Delete ${field.name}`} onClick={() => setDeleteTarget(field)} className="rounded-lg p-2 text-danger-600 hover:bg-danger-50"><Trash2 size={16} /></Button>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 text-sm text-ink-muted">
                <span>{field.area} acres</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1"><MapPin size={14} />{field.location}</span>
              </div>
              <div className="mt-4 flex items-center justify-between gap-2">
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[field.health_status]}`}>{statusLabels[field.health_status]}</span>
                <span className="text-xs text-ink-muted">Last scan: {relativeDate(field.last_scan_at)}</span>
              </div>
              <div className="mt-5 flex gap-2">
                <Link to={`/fields/${field.id}`} className="flex-1 rounded-xl border border-line px-3 py-2 text-center text-sm font-semibold text-ink hover:bg-surface-hover">View field</Link>
                <Link to={`/scan?field=${field.id}`} className="flex-1 rounded-xl bg-primary-700 px-3 py-2 text-center text-sm font-semibold text-white hover:bg-primary-800">Scan this field</Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit field' : 'Add a field'} size="md">
        <form onSubmit={save} className="space-y-4">
          <label className="block text-sm font-medium text-ink">Field name
            <input required maxLength={80} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2.5" placeholder="e.g. North Tomato Field" />
          </label>
          <div>
            <Select label="Crop" value={form.crop} onChange={crop => setForm({ ...form, crop })} options={crops.map(crop => ({ value: crop, label: crop }))} placeholder="Choose crop" />
          </div>
          <label className="block text-sm font-medium text-ink">Area (acres)
            <input required type="number" min="0.01" step="0.01" value={form.area} onChange={e => setForm({ ...form, area: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2.5" />
          </label>
          <label className="block text-sm font-medium text-ink">Location
            <input required maxLength={120} value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} className="mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2.5" placeholder="Village, area or farm location" />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="bare" type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-line px-4 py-2">Cancel</Button>
            <Button variant="bare" disabled={saving || !form.crop} className="rounded-xl bg-primary-700 px-4 py-2 font-semibold text-white disabled:opacity-50">{saving ? 'Saving...' : editing ? 'Save changes' : 'Add field'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete this field?"
        message="The field will be deleted, but its scan records will remain in your history. Those scans will be unlinked from this field."
        tone="danger"
        confirmLabel="Delete field"
        onConfirm={remove}
      />
    </main>
  )
}
