import { useTranslation } from 'react-i18next'
import { EmptyScans, NoResults } from '@/components/illustrations'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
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
import { deletePrediction, fetchDiseases, fetchHistory } from '@/services/api'
import type { PaginatedPredictions, SortBy } from '@/types'
import { toFormError } from '@/utils/errors'
import { formatDate } from '@/utils/format'

interface HistoryData {
  result: PaginatedPredictions
  hasAnyScans: boolean
  tagOptions: string[]
}

async function loadHistory(query: HistoryQuery): Promise<HistoryData> {
  const {
    page,
    pageSize,
    crop,
    disease,
    sortBy,
    sortOrder,
    bookmarked,
    tags,
  } = query

  const [result, allScans] = await Promise.all([
    fetchHistory({
      page,
      page_size: pageSize,
      crop,
      disease,
      sort_by: sortBy,
      sort_order: sortOrder,
      bookmarked: bookmarked ? true : undefined,
      tag: tags,
    }),
    fetchHistory({ page: 1, page_size: 100 }),
  ])

  const tagOptions = [
    ...new Set(
      allScans.items.flatMap((scan) =>
        (scan.tags ?? []).map((tag) => tag.trim().toLowerCase()).filter(Boolean),
      ),
    ),
  ].sort()

  const hasFilters = Boolean(crop || disease || bookmarked || tags.length)
  const hasAnyScans = result.total > 0 || (hasFilters && allScans.total > 0)

  return { result, hasAnyScans, tagOptions }
}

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
        if (!cancelled) {
          setEntry({
            key,
            state: { status: 'error', message: toFormError(error).message },
          })
        }
      })

    return () => {
      cancelled = true
    }
  }, [query, key])

  const state: FetchState<HistoryData> =
    entry?.key === key ? entry.state : { status: 'loading' }

  return { state, reload: () => setAttempt((n) => n + 1) }
}

export default function History() {
  const { t } = useTranslation('history')
  useDocumentTitle(`${t('title')} - CropCare`)

  const navigate = useNavigate()
  const { query, update } = useHistoryQuery()
  const { state, reload } = useHistoryData(query)
  const { state: diseases, reload: reloadDiseases } = useFetch(fetchDiseases)

  const list = diseases.status === 'success' ? diseases.data : []
  const crops = [...new Set(list.map((d) => d.crop))]
  const diseaseNames = [
    ...new Set(
      list
        .filter((d) => !query.crop || d.crop === query.crop)
        .map((d) => d.disease),
    ),
  ]

  const filtering = Boolean(
    query.crop || query.disease || query.bookmarked || query.tags.length,
  )

  const clearFilters = () =>
    update({
      crop: '',
      disease: '',
      bookmarked: false,
      tags: [],
    })

  const lastPage = state.status === 'success' ? state.data.result.total_pages : 0
  const pageOutOfRange = lastPage > 0 && query.page > lastPage

  useEffect(() => {
    if (pageOutOfRange) update({ page: lastPage })
  }, [pageOutOfRange, lastPage, update])

  const onSort = (key: string) => {
    const field: SortBy = key === 'confidence' ? 'confidence' : 'created_at'

    update({
      sortBy: field,
      sortOrder:
        query.sortBy === field && query.sortOrder === 'desc' ? 'asc' : 'desc',
    })
  }

  const queryKey = JSON.stringify(query)
  const [selection, setSelection] = useState({ key: '', ids: [] as number[] })
  const selected = selection.key === queryKey ? selection.ids : []
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const deleteSelected = async () => {
    if (!selected.length || deleting) return

    if (
      !window.confirm(
        t("confirmDeleteSelected", { count: selected.length }),
      )
    ) {
      return
    }

    setDeleting(true)
    setDeleteError(null)

    try {
      for (const id of selected) {
        await deletePrediction(id)
      }

      setSelection({ key: '', ids: [] })
      reload()
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : t('deleteFailed'),
      )
      reload()
    } finally {
      setDeleting(false)
    }
  }

  const renderResults = () => {
    if (state.status === 'loading' || pageOutOfRange) {
      return (
        <Card className="p-0">
          <div role="status" aria-label="Loading scan history">
            {Array.from({ length: query.pageSize }, (_, i) => (
              <SkeletonTableRow key={i} />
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
          {!hasAnyScans ? (
            <EmptyState
              illustration={<EmptyScans />}
              title={t("empty.title")}
              description={t("empty.description")}
              action={<Button to="/scan">{t("empty.startScan")}</Button>}
            />
          ) : query.bookmarked && !query.crop && !query.disease && !query.tags.length ? (
            <EmptyState
              illustration={<NoResults />}
              title={t("empty.noBookmarks")}
              description={t("empty.bookmarkHint")}
              action={<Button onClick={clearFilters}>{t("showAll")}</Button>}
            />
          ) : (
            <EmptyState
              illustration={<NoResults />}
              title={t("empty.noMatches")}
              action={<Button onClick={clearFilters}>{t("clearFilters")}</Button>}
            />
          )}
        </Card>
      )
    }

    return (
      <>
        {deleteError && <ErrorState message={deleteError} />}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p role="status" className="text-sm text-ink-muted">
              {t("selected", { count: selected.length })}
            </p>
            {selected.length > 2 && (
              <p className="text-xs text-warning-700">
                {t("selectExactlyTwo")}
              </p>
            )}
            {selected.length < 2 && (
              <p className="text-xs text-ink-muted">
                {t("selectTwo")}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              disabled={selected.length !== 2}
              onClick={() =>
                navigate(`/compare?a=${selected[0]}&b=${selected[1]}`)
              }
            >
              Compare scans
            </Button>

            <Button
              variant="secondary"
              disabled={!selected.length || deleting}
              onClick={() => void deleteSelected()}
            >
              {deleting ? t('deleting') : t('deleteSelected', { count: selected.length })}
            </Button>
          </div>
        </div>

        <Card className="p-0">
          <ScanTable
            key={queryKey}
            scans={result.items}
            formatWhen={formatDate}
            sort={{ key: query.sortBy, order: query.sortOrder }}
            onSort={onSort}
            selectable
            onSelectionChange={(ids) =>
              setSelection({ key: queryKey, ids })
            }
          />
        </Card>

        <Pagination
          page={result.page}
          totalPages={result.total_pages}
          pageSize={query.pageSize}
          summary={t("scanCount", { count: result.total })}
          onPage={(page) => update({ page })}
          onPageSize={(pageSize) => update({ pageSize })}
        />
      </>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="pt-4 text-2xl font-bold">{t("title")}</h1>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="w-full sm:w-52">
          <Select
            label={t("filters.crop")}
            placeholder={t("filters.all")}
            searchable
            clearable
            value={query.crop}
            options={crops.map((v) => ({ value: v, label: v }))}
            onChange={(crop) => update({ crop, disease: '' })}
          />
        </div>

        <div className="w-full sm:w-52">
          <Select
            label={t("filters.disease")}
            placeholder={t("filters.all")}
            searchable
            clearable
            value={query.disease}
            options={diseaseNames.map((v) => ({ value: v, label: v }))}
            onChange={(disease) => update({ disease })}
          />
        </div>

        <div className="w-full sm:w-52">
          <Select
            label={t("filters.tags")}
            placeholder={t("filters.allTags")}
            searchable
            clearable
            multiple
            value=""
            values={query.tags}
            onChange={() => undefined}
            onValuesChange={(tags) => update({ tags })}
            options={
              state.status === 'success'
                ? state.data.tagOptions.map((tag) => ({
                    value: tag,
                    label: tag,
                  }))
                : []
            }
          />
        </div>

        <label className="flex min-h-11 items-center gap-2 text-sm font-medium text-ink">
          <input
            type="checkbox"
            checked={query.bookmarked}
            onChange={(event) =>
              update({ bookmarked: event.target.checked })
            }
            className="h-4 w-4 accent-primary-600"
          />
          {t("filters.bookmarkedOnly")}
        </label>

        <Button variant="ghost" disabled={!filtering} onClick={clearFilters}>
          Clear filters
        </Button>
      </div>

      {diseases.status === 'error' && (
        <ErrorState
          message={`${t("filterLoadError")} ${diseases.message}`}
          onRetry={reloadDiseases}
        />
      )}

      {renderResults()}
    </div>
  )
}

