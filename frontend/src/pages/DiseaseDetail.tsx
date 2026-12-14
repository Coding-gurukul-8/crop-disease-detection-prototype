import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, BookOpen, Leaf, ScanLine } from 'lucide-react'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import ErrorState from '@/components/ui/ErrorState'
import Skeleton, { SkeletonCard } from '@/components/ui/Skeleton'
import Tabs from '@/components/ui/Tabs'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { fetchDisease, fetchDiseases } from '@/services/api'
import type { Disease } from '@/types'

function BulletList({ items }: { items: string[] }) {
  return <ul className="list-disc space-y-2 pl-5 leading-7 text-ink-muted">{items.map((item) => <li key={item}>{item}</li>)}</ul>
}

export default function DiseaseDetail() {
  const { id } = useParams<{ id: string }>()
  const numericId = Number(id)
  const [disease, setDisease] = useState<Disease | null>(null)
  const [related, setRelated] = useState<Disease[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    if (!Number.isInteger(numericId) || numericId < 1) {
      setError('Disease not found')
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    Promise.all([fetchDisease(numericId), fetchDiseases()])
      .then(([item, all]) => {
        if (!active) return
        setDisease(item)
        setRelated(all.filter((other) => other.crop === item.crop && other.id !== item.id))
      })
      .catch((caught: unknown) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Could not load this disease.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [numericId])

  useDocumentTitle(disease ? `${disease.disease} in ${disease.crop} — CropCare` : 'Disease Details — CropCare')

  useEffect(() => {
    if (!disease) return
    const description = `${disease.disease} in ${disease.crop}: ${disease.description}`
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    const created = !meta
    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'description'
      document.head.appendChild(meta)
    }
    const previous = meta.content
    meta.content = description
    return () => {
      if (created) meta?.remove()
      else if (meta) meta.content = previous
    }
  }, [disease])

  if (loading) return <div className="mx-auto grid max-w-5xl gap-5"><Skeleton className="h-10 w-48" /><SkeletonCard className="h-44" /><SkeletonCard className="h-64" /></div>
  if (error || !disease) return <div className="mx-auto max-w-4xl"><ErrorState message={error || 'Disease not found'}><Button to="/library" variant="secondary">Back to library</Button></ErrorState></div>

  const tabs = [
    { id: 'overview', label: 'Overview', content: <div className="space-y-4"><p className="leading-7 text-ink-muted">{disease.description}</p><div className="grid gap-3 sm:grid-cols-2"><Card><p className="text-xs font-semibold uppercase text-ink-muted">Typical season</p><p className="mt-2 font-medium">{disease.season ?? 'Varies by region'}</p></Card><Card><p className="text-xs font-semibold uppercase text-ink-muted">Typical severity</p><p className="mt-2 font-medium">{disease.is_healthy ? 'None — healthy condition' : disease.severity_typical ?? 'Varies'}</p></Card></div><p className="text-xs text-ink-muted">Severity is a general reference, not a prediction of the condition of an individual plant.</p></div> },
    { id: 'symptoms', label: 'Symptoms', content: <BulletList items={disease.symptoms} /> },
    { id: 'prevention', label: 'Prevention', content: <BulletList items={disease.prevention} /> },
    { id: 'management', label: 'Management', content: <BulletList items={disease.management} /> },
    { id: 'related', label: 'Related', content: <div className="space-y-3">{related.length ? related.map((item) => <Link key={item.id} to={`/library/${item.id}`} className="block rounded-xl border border-line p-4 transition hover:border-primary-500 hover:bg-surface-muted"><span className="font-semibold">{item.disease}</span><span className="ml-2 text-sm text-ink-muted">{item.crop}</span></Link>) : <p className="text-ink-muted">No other entries for this crop yet.</p>}</div> },
  ]

  return (
    <main className="mx-auto max-w-5xl space-y-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
        <Link to="/library" className="hover:text-primary-700">Disease Library</Link><span aria-hidden="true">/</span><span>{disease.crop}</span><span aria-hidden="true">/</span><span className="font-medium text-ink">{disease.disease}</span>
      </nav>
      <section className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300"><Leaf size={42} /></div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><Badge tone="info">{disease.crop}</Badge><Badge tone={disease.is_healthy ? 'success' : disease.severity_typical === 'High' ? 'danger' : 'warning'}>{disease.is_healthy ? 'Healthy' : `${disease.severity_typical ?? 'Typical'} severity`}</Badge></div>
            <h1 className="mt-2 text-3xl font-bold text-ink">{disease.disease}</h1>
            <p className="mt-2 text-sm text-ink-muted">{disease.season ?? 'Season varies by region'}</p>
          </div>
          <Button to="/scan"><ScanLine size={17} /> Scan a leaf</Button>
        </div>
      </section>

      <Card>
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink"><BookOpen size={18} /> Disease information</div>
        <Tabs label="Disease information" urlKey="tab" defaultValue="overview" tabs={tabs} />
      </Card>

      {!disease.is_healthy && disease.spreads_by && (
        <Card>
          <h2 className="font-semibold text-ink">How it can spread</h2>
          <div className="mt-3"><BulletList items={disease.spreads_by} /></div>
        </Card>
      )}

      <section className="rounded-2xl bg-primary-50 p-6 dark:bg-primary-500/10">
        <h2 className="text-lg font-semibold text-ink">Not sure what is affecting your plant?</h2>
        <p className="mt-2 text-sm text-ink-muted">Take a clear photo of a leaf and use CropCare's scan prototype for an AI-assisted suggestion.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button to="/scan"><ScanLine size={17} /> Scan a leaf for this</Button>
          <Button to="/library" variant="secondary"><ArrowLeft size={16} /> Back to library</Button>
        </div>
      </section>
      <p className="text-xs leading-5 text-ink-muted">Educational prototype information only. This content is not a substitute for professional agronomic advice. Follow local agricultural guidance before applying any treatment.</p>
    </main>
  )
}