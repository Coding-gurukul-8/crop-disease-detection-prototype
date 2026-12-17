import { useCallback, useEffect, useState } from 'react'
import { toFormError } from '@/utils/errors'

export type FetchState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; message: string }

/**
 * Runs `fetcher` on mount and whenever `reload()` is called. `fetcher` must be referentially
 * stable (a module-level function), otherwise it would refetch on every render.
 * Results arriving after unmount or after a newer request are ignored.
 */
export function useFetch<T>(fetcher: () => Promise<T>): { state: FetchState<T>; reload: () => void } {
  const [state, setState] = useState<FetchState<T>>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    fetcher()
      .then((data) => {
        if (!cancelled) setState({ status: 'success', data })
      })
      .catch((error: unknown) => {
        if (!cancelled) setState({ status: 'error', message: toFormError(error).message })
      })
    return () => {
      cancelled = true
    }
  }, [fetcher, attempt])

  const reload = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((n) => n + 1)
  }, [])

  return { state, reload }
}
