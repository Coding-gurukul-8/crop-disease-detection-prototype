import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Leaf, Search } from 'lucide-react'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useFetch } from '@/hooks/useFetch'
import { fetchDiseases } from '@/services/api'
import type { Disease } from '@/types'

const severityTone = (severity?: string): 'neutral' | 'success' | 'warning' | 'danger' => {
  if (severity === 'High') return 'danger'
  if (severity === 'Moderate') return 'warning'
  if (severity === 'Low') return 'success'
  return 'neutral'
}

function DiseaseCard({ disease }: { disease: Disease }) {
  return (
    <Link
      to={`/library/${disease.id}`}
      className="group flex h-full flex-col rounded-2xl border border-line bg-surface p-5 transition duration-200 hover:-translate-y-1 hover:border-primary-500 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-500"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
          <Leaf size={28} aria-hidden="true" />
        </div>
        <Badge tone={disease.is_healthy ? 'success' : severityTone(disease.severity_typical)}>
          {disease.is_healthy ? 'Healthy' : `${disease.severity_typical ?? 'Unknown'} typical severity`}
        </Badge>
      </div>
      <p className="text-xs font-semibold uppercase tracking-wide text-primary-700 dark:text-primary-300">{disease.crop}</p>
      <h2 className="mt-1 text-lg font-semibold text-ink group-hover:text-primary-700 dark:group-hover:text-primary-300">{disease.disease}</h2>
      <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-ink-muted">{disease.description}</p>
      <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-sm">
        <span className="text-ink-muted">{disease.season ?? 'Season varies'}</span>
        <span className="font-semibold text-primary-700 dark:text-primary-300">Learn more →</span>
      </div>
    </Link>
  )
}

export default function Library() {
  useDocumentTitle('Disease Library — CropCare')
  const { state, reload } = useFetch(fetchDiseases)
  const [search, setSearch] = useState('')
  const [crop, setCrop] = useState('All')
  const [showHealthy, setShowHealthy] = useState(true)
  const [sort, setSort] = useState<'az' | 'crop'>('crop')

  const diseases = state.status === 'success' ? state.data : []
  const crops = useMemo(() => ['All', ...Array.from(new Set(diseases.map((d) => d.crop))).sort()], [diseases])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return diseases
      .filter((d) => crop === 'All' || d.crop === crop)
      .filter((d) => showHealthy || !d.is_healthy)
      .filter((d) => !query || `${d.crop} ${d.disease} ${d.description} ${d.symptoms.join(' ')}`.toLowerCase().includes(query))
      .sort((a, b) => sort === 'az'
        ? `${a.crop} ${a.disease}`.localeCompare(`${b.crop} ${b.disease}`)
        : `${a.crop} ${a.disease}`.localeCompare(`${b.crop} ${b.disease}`))
  }, [diseases, crop, showHealthy, search, sort])

  return (
    <main className="mx-auto w-full max-w-6xl space-y-7">
      <section className="rounded-3xl bg-gradient-to-br from-primary-900 to-primary-700 px-6 py-9 text-white sm:px-10">
        <div className="flex items-center gap-2 text-sm font-medium text-primary-100"><BookOpen size={18} /> CropCare knowledge center</div>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Crop Disease Library</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-primary-100 sm:text-base">
          Explore common crop conditions, learn their symptoms and discover practical prevention and management guidance.
        </p>
        <label className="mt-6 flex max-w-2xl items-center gap-3 rounded-xl bg-surface px-4 text-ink-muted shadow-lift">
          <Search size={20} className="shrink-0 text-ink-muted" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search diseases, crops or symptoms..."
            aria-label="Search diseases, crops or symptoms"
            className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-muted"
          />
          <kbd className="hidden rounded border border-line px-2 py-1 text-xs text-ink-muted sm:inline">Search</kbd>
        </label>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2" aria-label="Filter by crop">
            {crops.map((item) => (
              <Button variant="bare"
                key={item}
                type="button"
                onClick={() => setCrop(item)}
                ariaPressed={crop === item}
                className={`min-h-10 rounded-full border px-4 text-sm font-medium transition ${crop === item ? 'border-primary-700 bg-primary-700 text-white' : 'border-line bg-surface text-ink-muted hover:border-primary-500 hover:text-ink'}`}
              >
                {item}
              </Button>
            ))}
          </div>
          <label className="flex min-h-10 items-center gap-2 text-sm text-ink-muted">
            <input type="checkbox" checked={showHealthy} onChange={(event) => setShowHealthy(event.target.checked)} className="h-4 w-4 accent-primary-700" />
            Show healthy
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted" aria-live="polite">
            {state.status === 'success' ? `${filtered.length} ${filtered.length === 1 ? 'result' : 'results'}` : 'Disease entries'}
          </p>
          <label className="flex items-center gap-2 text-sm text-ink-muted">
            Sort by
            <select value={sort} onChange={(event) => setSort(event.target.value as 'az' | 'crop')} className="min-h-10 rounded-lg border border-line bg-surface px-3 text-ink">
              <option value="crop">Crop</option>
              <option value="az">A–Z</option>
            </select>
          </label>
        </div>

        {state.status === 'loading' && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3, 4, 5, 6].map((n) => <SkeletonCard key={n} className="h-64" />)}</div>}
        {state.status === 'error' && <ErrorState message={state.message} onRetry={reload} />}
        {state.status === 'success' && filtered.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((disease) => <DiseaseCard key={disease.id} disease={disease} />)}
          </div>
        )}
        {state.status === 'success' && filtered.length === 0 && (
          <EmptyState title="No matching diseases found" description="Try another search term or change your filters." action={<Button variant="secondary" onClick={() => { setSearch(''); setCrop('All'); setShowHealthy(true) }}>Clear filters</Button>} />
        )}
      </section>
      <p className="text-xs leading-5 text-ink-muted">
        Information is general educational guidance. Typical severity and seasonal patterns vary by region, crop variety and growing conditions. Confirm suspected disease with a qualified agricultural expert.
      </p>
    </main>
  )
}