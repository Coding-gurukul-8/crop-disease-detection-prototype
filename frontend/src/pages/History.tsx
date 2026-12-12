import { EmptyScans, NoResults } from '@/components/illustrations'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useEffect, useState } from 'react'
import ScanTable from '@/components/ScanTable'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import Pagination from '@/components/ui/Pagination'
import Select from '@/components/ui/Select'
import { SkeletonTableRow } from '@/components/ui/Skeleton'
import { useFetch, type FetchState } from '@/hooks/useFetch'
import { useHistoryQuery, type HistoryQuery } from '@/hooks/useHistoryQuery'
import { fetchDiseases, fetchHistory } from '@/services/api'
import type { PaginatedPredictions, SortBy } from '@/types'
import { toFormError } from '@/utils/errors'
import { formatDate } from '@/utils/format'

interface HistoryData {
  result: PaginatedPredictions
  /** False only when the user has no predictions at all (checked without filters). */
  hasAnyScans: boolean
}

async function loadHistory({ page, pageSize, crop, disease, sortBy, sortOrder }: HistoryQuery): Promise<HistoryData> {
  const result = await fetchHistory({ page, page_size: pageSize, crop, disease, sort_by: sortBy, sort_order: sortOrder })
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

export default function History() {
  useDocumentTitle('History — CropCare')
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

  const onSort = (key: string) => {
    const field: SortBy = key === 'confidence' ? 'confidence' : 'created_at'
    update({ sortBy: field, sortOrder: query.sortBy === field && query.sortOrder === 'desc' ? 'asc' : 'desc' })
  }
  const queryKey = JSON.stringify(query)
  const [selection, setSelection] = useState({ key: '', ids: [] as number[] })
  const selected = selection.key === queryKey ? selection.ids : []

  const renderResults = () => {
    if (state.status === 'loading' || pageOutOfRange) {
      return (
        <Card className="p-0">
          <div role="status" aria-label="Loading scan history">
            {Array.from({ length: query.pageSize }, (_, i) => <SkeletonTableRow key={i} />)}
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
              illustration={<NoResults />}
              title="No scans match your current filters"
              action={<Button onClick={clearFilters}>Clear filters</Button>}
            />
          ) : (
            <EmptyState
              illustration={<EmptyScans />}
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
        {selected.length > 0 && <p role="status" className="text-sm text-ink-muted">{selected.length} selected</p>}
        <Card className="p-0">
          <ScanTable
            key={queryKey}
            scans={result.items}
            formatWhen={formatDate}
            sort={{ key: query.sortBy, order: query.sortOrder }}
            onSort={onSort}
            selectable
            onSelectionChange={(ids) => setSelection({ key: queryKey, ids })}
          />
        </Card>
        <Pagination
          page={result.page}
          totalPages={result.total_pages}
          pageSize={query.pageSize}
          summary={`${result.total} ${result.total === 1 ? 'scan' : 'scans'}`}
          onPage={(page) => update({ page })}
          onPageSize={(pageSize) => update({ pageSize })}
        />
      </>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">History</h1>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="w-full sm:w-52"><Select label="Crop" placeholder="All" searchable clearable value={query.crop} options={crops.map((v) => ({ value: v, label: v }))} onChange={(crop) => update({ crop, disease: '' })} /></div>
        <div className="w-full sm:w-52"><Select label="Disease" placeholder="All" searchable clearable value={query.disease} options={diseaseNames.map((v) => ({ value: v, label: v }))} onChange={(disease) => update({ disease })} /></div>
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
