import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { SortBy, SortOrder } from '@/types'

export interface HistoryQuery {
  page: number
  pageSize: number
  crop: string
  disease: string
  sortBy: SortBy
  sortOrder: SortOrder
}

/**
 * History's page, filters and sort live in the URL (?page&crop&disease&sort_by&sort_order), so
 * Back from /history/:id restores the same view. Defaults are omitted; invalid values are ignored.
 * Updates use `replace`, so Back leaves History instead of undoing filter clicks one by one.
 */
export function useHistoryQuery() {
  const [params, setParams] = useSearchParams()

  const query = useMemo<HistoryQuery>(() => {
    const page = Number(params.get('page') ?? 1)
    return {
      page: Number.isInteger(page) && page >= 1 && page <= 1_000_000 ? page : 1,
      pageSize: [20, 50].find((n) => String(n) === params.get('page_size')) ?? 10,
      crop: params.get('crop') ?? '',
      disease: params.get('disease') ?? '',
      sortBy: params.get('sort_by') === 'confidence' ? 'confidence' : 'created_at',
      sortOrder: params.get('sort_order') === 'asc' ? 'asc' : 'desc',
    }
  }, [params])

  /** Any change other than the page itself goes back to page 1. */
  const update = useCallback(
    (changes: Partial<HistoryQuery>) => {
      const next = { ...query, page: 1, ...changes }
      const search = new URLSearchParams()
      if (next.page > 1) search.set('page', String(next.page))
      if (next.pageSize !== 10) search.set('page_size', String(next.pageSize))
      if (next.crop) search.set('crop', next.crop)
      if (next.disease) search.set('disease', next.disease)
      if (next.sortBy !== 'created_at') search.set('sort_by', next.sortBy)
      if (next.sortOrder !== 'desc') search.set('sort_order', next.sortOrder)
      setParams(search, { replace: true })
    },
    [query, setParams],
  )

  return { query, update }
}
