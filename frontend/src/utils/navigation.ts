import type { Location } from 'react-router-dom'
import type { Prediction } from '@/types'

/** Shape of the router state ProtectedRoute attaches when it bounces a visitor to /login. */
export interface RedirectState {
  from?: Location
}

/** Where to send a user after auth: the page they originally asked for, else the dashboard. */
export function getPostLoginTarget(state: unknown): string {
  const from = (state as RedirectState | null)?.from
  return from?.pathname ? `${from.pathname}${from.search}${from.hash}` : '/dashboard'
}

/** Router state attached when a fresh scan navigates to its result page. */
export interface ResultState {
  prediction?: Prediction
}

/** Returns the prediction carried in router state, if it looks like one (state is untyped input). */
export function getRouterPrediction(state: unknown): Prediction | undefined {
  const candidate = (state as ResultState | null)?.prediction
  if (
    candidate &&
    typeof candidate.id === 'number' &&
    typeof candidate.crop === 'string' &&
    typeof candidate.disease === 'string' &&
    typeof candidate.confidence === 'number' &&
    typeof candidate.is_confident === 'boolean' &&
    typeof candidate.disease_info === 'object'
  ) {
    return candidate
  }
  return undefined
}
