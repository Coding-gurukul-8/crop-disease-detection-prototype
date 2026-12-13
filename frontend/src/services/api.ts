// The single chokepoint for every API call. Pages/components only use the helpers exported here.
// VITE_USE_MOCK=true  -> requests are answered by the in-browser mock (services/mock/mockApi.ts)
// VITE_USE_MOCK=false -> requests go to the real backend at VITE_API_BASE_URL
import { useAuthStore } from '@/store/authStore'
import type {
  AppNotification,
  ContactRequest,
  OkResponse,
  Disease,
  FeedbackCreate,
  FeedbackOut,
  HistoryParams,
  LoginRequest,
  PaginatedPredictions,
  Prediction,
  RegisterRequest,
  Token,
  UserProfile,
  UserStats,
  UserUpdate,
} from '@/types'

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '')
/** True while requests are answered by the in-browser mock (prototype mode). */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

const NETWORK_ERROR_MESSAGE = 'Unable to reach the server. Please check your connection and try again.'

export class ApiError extends Error {
  status: number
  detail: string
  errorCode: string

  constructor(status: number, detail: string, errorCode: string) {
    super(detail)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
    this.errorCode = errorCode
  }
}

function parseMockBody(body: BodyInit | null | undefined): unknown {
  if (body instanceof FormData) return body
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as unknown
    } catch {
      return undefined
    }
  }
  return undefined
}

/** Turns an error response body into an ApiError, tolerating non-JSON and FastAPI-style 422 arrays. */
async function toApiError(response: Response): Promise<ApiError> {
  let detail = response.statusText || 'Request failed'
  let errorCode = 'HTTP_ERROR'
  try {
    const data: unknown = await response.json()
    if (data && typeof data === 'object') {
      const body = data as { detail?: unknown; error_code?: unknown }
      if (typeof body.detail === 'string') detail = body.detail
      else if (Array.isArray(body.detail)) {
        const first: unknown = body.detail[0]
        const msg = first && typeof first === 'object' ? (first as { msg?: unknown }).msg : undefined
        detail = typeof msg === 'string' ? msg : 'Request validation failed'
      }
      if (typeof body.error_code === 'string') errorCode = body.error_code
    }
  } catch {
    // Body was not JSON — keep the status text.
  }
  return new ApiError(response.status, detail, errorCode)
}

async function send<T>(path: string, options: RequestInit, token: string | null): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase()

  if (USE_MOCK) {
    const { mockRequest } = await import('@/services/mock/mockApi')
    return (await mockRequest(method, path, parseMockBody(options.body), token)) as T
  }

  const headers = new Headers(options.headers)
  if (token) headers.set('Authorization', `Bearer ${token}`)
  // Never force JSON on FormData: the browser must set the multipart boundary itself.
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, { ...options, method, headers })
  } catch (error) {
    if (error instanceof TypeError) throw new ApiError(0, NETWORK_ERROR_MESSAGE, 'NETWORK_ERROR')
    throw error
  }

  if (!response.ok) throw await toApiError(response)
  return (await response.json()) as T
}

/**
 * Every call goes through here. `tokenOverride` lets the auth flow call an endpoint with a
 * freshly issued token before it has been stored. A 401 NOT_AUTHENTICATED for the *stored*
 * token means the session is invalid, so we log out.
 */
export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  tokenOverride?: string,
): Promise<T> {
  const storedToken = useAuthStore.getState().token
  const token = tokenOverride ?? storedToken
  try {
    return await send<T>(path, options, token)
  } catch (error) {
    if (
      token &&
      token === storedToken &&
      error instanceof ApiError &&
      error.status === 401 &&
      error.errorCode === 'NOT_AUTHENTICATED'
    ) {
      useAuthStore.getState().logout()
    }
    throw error
  }
}

export const apiGet = <T>(path: string, tokenOverride?: string): Promise<T> =>
  apiRequest<T>(path, {}, tokenOverride)

export const apiPost = <T>(path: string, body?: unknown): Promise<T> =>
  apiRequest<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) })

export const apiPut = <T>(path: string, body?: unknown): Promise<T> =>
  apiRequest<T>(path, { method: 'PUT', body: body === undefined ? undefined : JSON.stringify(body) })

export const apiPostFormData = <T>(path: string, formData: FormData): Promise<T> =>
  apiRequest<T>(path, { method: 'POST', body: formData })

// ---------- Auth helpers (pages call these, never raw paths) ----------

export const registerUser = (body: RegisterRequest): Promise<Token> => apiPost<Token>('/auth/register', body)

export const loginUser = (body: LoginRequest): Promise<Token> => apiPost<Token>('/auth/login', body)

/** Pass `token` to fetch the profile of a just-issued token that is not in the auth store yet. */
export const fetchCurrentUser = (token?: string): Promise<UserProfile> => apiGet<UserProfile>('/users/me', token)

// ---------- Profile helpers ----------

export const updateCurrentUser = (body: UserUpdate): Promise<UserProfile> => apiPut<UserProfile>('/users/me', body)

export function uploadProfilePhoto(file: File): Promise<UserProfile> {
  const formData = new FormData()
  formData.append('file', file)
  return apiPostFormData<UserProfile>('/users/me/photo', formData)
}

// ---------- Prototype only ----------

/** Restores the seeded demo data (mock mode only). */
export async function resetDemoData(): Promise<void> {
  if (!USE_MOCK) return
  const { resetMockDb } = await import('@/services/mock/mockDb')
  resetMockDb()
}

// ---------- Data helpers ----------

export const fetchStats = (): Promise<UserStats> => apiGet<UserStats>('/users/me/stats')

export function fetchHistory(params: HistoryParams = {}): Promise<PaginatedPredictions> {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') query.set(key, String(value))
  }
  const qs = query.toString()
  return apiGet<PaginatedPredictions>(`/predictions/history${qs ? `?${qs}` : ''}`)
}

export const fetchPrediction = (id: number): Promise<Prediction> => apiGet<Prediction>(`/predictions/${id}`)

export const fetchDiseases = (): Promise<Disease[]> => apiGet<Disease[]>('/diseases')

export const submitFeedback = (predictionId: number, body: FeedbackCreate): Promise<FeedbackOut> =>
  apiPost<FeedbackOut>(`/predictions/${predictionId}/feedback`, body)

export const fetchNotifications = (): Promise<AppNotification[]> => apiGet<AppNotification[]>('/notifications')
export const markNotificationRead = (id: number): Promise<unknown> => apiPost(`/notifications/${id}/read`, {})
export const markAllNotificationsRead = (): Promise<unknown> => apiPost('/notifications/read-all', {})

// ---------- Public / support ----------

/** Mock-only for now (P30). Always resolves {ok:true}: the response never reveals whether an account exists. */
export const requestPasswordReset = (email: string): Promise<OkResponse> =>
  apiPost<OkResponse>('/auth/forgot-password', { email })

/** P32: contact form on the Help page. Public endpoint. */
export const submitContact = (body: ContactRequest): Promise<OkResponse> => apiPost<OkResponse>('/support/contact', body)
