import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchPrediction } from '@/services/api'
import type { Prediction } from '@/types'
import { toFormError, type FormError } from '@/utils/errors'

type Result = { status: 'loading' } | { status: 'success'; data: Prediction } | { status: 'error'; error: FormError }

/**
 * Loads one prediction. When `initial` (router state from a fresh scan) matches `id` it is used
 * immediately with no request; otherwise GET /predictions/{id}. Reload-safe: with no router
 * state the same call is simply made.
 */
export function usePrediction(id: number, initial?: Prediction) {
  const seed = initial && initial.id === id ? initial : undefined
  // Remember which id the seed was for, so a changed id (or refetch) always hits the network.
  const seededId = useRef<number | null>(seed ? id : null)

  const [entry, setEntry] = useState<{ forId: number; result: Result }>(() => ({
    forId: id,
    result: seed ? { status: 'success', data: seed } : { status: 'loading' },
  }))
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (attempt === 0 && seededId.current === id) return
    let cancelled = false
    fetchPrediction(id)
      .then((data) => {
        if (!cancelled) setEntry({ forId: id, result: { status: 'success', data } })
      })
      .catch((error: unknown) => {
        if (!cancelled) setEntry({ forId: id, result: { status: 'error', error: toFormError(error) } })
      })
    return () => {
      cancelled = true
    }
  }, [id, attempt])

  const refetch = useCallback(() => {
    setEntry((current) => ({ ...current, result: { status: 'loading' } }))
    setAttempt((n) => n + 1)
  }, [])

  // A result for a different id is stale: show loading until the new request lands.
  const result: Result = entry.forId === id ? entry.result : { status: 'loading' }

  return {
    prediction: result.status === 'success' ? result.data : null,
    loading: result.status === 'loading',
    error: result.status === 'error' ? result.error : null,
    refetch,
  }
}
