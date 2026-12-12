import { useEffect, useState } from 'react'
import { LeafIcon } from '@/components/icons'
import ScanTable, { type ScanColumn } from '@/components/ScanTable'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import Skeleton from '@/components/ui/Skeleton'
import { useFetch, type FetchState } from '@/hooks/useFetch'
import { useHistoryQuery, type HistoryQuery } from '@/hooks/useHistoryQuery'
import { fetchDiseases, fetchHistory } from '@/services/api'
import type { PaginatedPredictions, SortBy } from '@/types'
import { toFormError } from '@/utils/errors'
import { formatDate } from '@/utils/format'

const PAGE_SIZE = 10

interface HistoryData {
  result: PaginatedPredictions
  /** False only when the user has no predictions at all (checked without filters). */
  hasAnyScans: boolean
}

async function loadHistory({ page, crop, disease, sortBy, sortOrder }: HistoryQuery): Promise<HistoryData> {
  const result = await fetchHistory({ page, page_size: PAGE_SIZE, crop, disease, sort_by: sortBy, sort_order: sortOrder })
  let hasAnyScans = result.total > 0
  if (!hasAnyScans && (crop || disease)) hasAnyScans = (await fetchHistory({ page: 1, page_size: 1 })).total > 0
  return { result, hasAnyScans }
}

/** A result only counts for the query it was requested with; anything else reads as loading. */
function useHistoryData(query: HistoryQuery) {
  const [attempt, setAttempt] = useState(0)
  const key = JSON.stringify([query, attempt])
  const [entry, setEntry] = useState<{ key: string; state: FetchState<HistoryData> }>()

  useEffect(() => {
    let cancelled = false
    loadHistory(query)
      .then((data) => {
        if (!cancelled) setEntry({ key, state: { status: 'success', data } })
      })
      .catch((error: unknown) => {
        if (!cancelled) setEntry({ key, state: { status: 'error', message: toFormError(error).message } })
      })
    return () => {
      cancelled = true
    }
  }, [query, key])

  const state: FetchState<HistoryData> = entry?.key === key ? entry.state : { status: 'loading' }
  return { state, reload: () => setAttempt((n) => n + 1) }
}

interface FilterSelectProps {
  id: string
  label: string
  value: string
  options: string[]
  onChange: (value: string) => void
}

function FilterSelect({ id, label, value, options, onChange }: FilterSelectProps) {
  // Keep a value from the URL visible even before the option list has loaded.
  const all = value && !options.includes(value) ? [value, ...options] : options
  return (
    <div className="w-full sm:w-52">
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-neutral-700">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-neutral-900 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500"
      >
        <option value="">All</option>
        {all.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  )
}

export default function History() {
  const { query, update } = useHistoryQuery()
  const { state, reload } = useHistoryData(query)
  const { state: diseases, reload: reloadDiseases } = useFetch(fetchDiseases)

  const list = diseases.status === 'success' ? diseases.data : []
  const crops = [...new Set(list.map((d) => d.crop))]
  const diseaseNames = [...new Set(list.filter((d) => !query.crop || d.crop === query.crop).map((d) => d.disease))]
  const filtering = Boolean(query.crop || query.disease)
  const clearFilters = () => update({ crop: '', disease: '' })

  // A page past the end (stale or hand-edited URL) moves to the last real page.
  const lastPage = state.status === 'success' ? state.data.result.total_pages : 0
  const pageOutOfRange = lastPage > 0 && query.page > lastPage
  useEffect(() => {
    if (pageOutOfRange) update({ page: lastPage })
  }, [pageOutOfRange, lastPage, update])

  const sortColumn = (label: string, field: SortBy): ScanColumn => {
    const active = query.sortBy === field
    return {
      sort: active ? (query.sortOrder === 'asc' ? 'ascending' : 'descending') : 'none',
      header: (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-3"
          onClick={() => update({ sortBy: field, sortOrder: active && query.sortOrder === 'desc' ? 'asc' : 'desc' })}
        >
          {label} <span aria-hidden="true" className="ml-1">{active ? (query.sortOrder === 'asc' ? '↑' : '↓') : '↕'}</span>
        </Button>
      ),
    }
  }

  const renderResults = () => {
    if (state.status === 'loading' || pageOutOfRange) {
      return (
        <Card>
          <div role="status" aria-label="Loading scan history" className="space-y-3">
            {Array.from({ length: PAGE_SIZE }, (_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 shrink-0" />
                <Skeleton className="h-4 w-full" />
              </div>
            ))}
          </div>
        </Card>
      )
    }
    if (state.status === 'error') {
      return (
        <Card>
          <ErrorState message={state.message} onRetry={reload} />
        </Card>
      )
    }

    const { result, hasAnyScans } = state.data
    if (result.total === 0) {
      return (
        <Card>
          {hasAnyScans ? (
            <EmptyState
              icon={<LeafIcon />}
              title="No scans match your current filters"
              action={<Button onClick={clearFilters}>Clear filters</Button>}
            />
          ) : (
            <EmptyState
              icon={<LeafIcon />}
              title="No scans yet"
              description="Upload a photo of a leaf to get your first diagnosis."
              action={<Button to="/scan">Start your first scan</Button>}
            />
          )}
        </Card>
      )
    }

    return (
      <>
        <Card className="p-0">
          <ScanTable
            scans={result.items}
            confidence={sortColumn('Confidence', 'confidence')}
            date={sortColumn('Date', 'created_at')}
            formatWhen={formatDate}
          />
        </Card>
        <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-neutral-600">
            {result.total} {result.total === 1 ? 'scan' : 'scans'}
          </p>
          <div className="flex items-center gap-3">
            <Button variant="secondary" disabled={result.page <= 1} onClick={() => update({ page: result.page - 1 })}>
              Previous
            </Button>
            <span className="text-sm text-neutral-700">
              Page {result.page} of {result.total_pages}
            </span>
            <Button variant="secondary" disabled={result.page >= result.total_pages} onClick={() => update({ page: result.page + 1 })}>
              Next
            </Button>
          </div>
        </nav>
      </>
    )
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">History</h1>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <FilterSelect id="crop-filter" label="Crop" value={query.crop} options={crops} onChange={(crop) => update({ crop, disease: '' })} />
        <FilterSelect id="disease-filter" label="Disease" value={query.disease} options={diseaseNames} onChange={(disease) => update({ disease })} />
        <Button variant="ghost" disabled={!filtering} onClick={clearFilters}>
          Clear filters
        </Button>
      </div>
      {diseases.status === 'error' && (
        <ErrorState message={`Couldn’t load the filter options. ${diseases.message}`} onRetry={reloadDiseases} />
      )}
      {renderResults()}
    </div>
  )
}
