import { ApiError } from '@/services/api'

export interface FormError {
  message: string
  /** Backend error_code, or null for errors that did not come from the API. */
  code: string | null
  /** HTTP status, or null for errors that did not come from the API. */
  status: number | null
}

/** Normalises anything thrown by an API call into what a form banner needs. */
export function toFormError(error: unknown): FormError {
  if (error instanceof ApiError) return { message: error.detail, code: error.errorCode, status: error.status }
  return { message: 'Something went wrong. Please try again.', code: null, status: null }
}
