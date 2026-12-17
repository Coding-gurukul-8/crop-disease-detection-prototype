
// The single chokepoint for every API call. Pages/components only use the helpers exported here.
// VITE_USE_MOCK=true  -> requests are answered by the in-browser mock (services/mock/mockApi.ts)
// VITE_USE_MOCK=false -> requests go to the real backend at VITE_API_BASE_URL
import type { AssistantChatRequest, AssistantChatResponse } from '@/types/assistant'
import { useAuthStore } from '@/store/authStore'
import { isOfflineCacheablePath, readOfflineApiCache, writeOfflineApiCache } from '@/services/offlineApiCache'
import type {
  AnalyticsRange,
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
  UserAnalytics,
  UserProfile,
  UserStats,
  UserUpdate,
  CropField,
FieldCreate,
FieldUpdate,
} from '@/types'
import type { WeatherAdvisory } from '@/types/advisory'

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '')
/** True while requests are answered by the in-browser mock (prototype mode). */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

const NETWORK_ERROR_MESSAGE = 'Unable to reach the server. Please check your connection and try again.'

export type ScanStage = 'uploading' | 'preprocessing' | 'running-model' | 'preparing-recommendations'

export interface ApiPostFormDataOptions {
  signal?: AbortSignal
  onProgress?: (stage: ScanStage) => void
}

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

async function send<T>(path: string, options: RequestInit, token: string | null, onProgress?: (stage: ScanStage) => void): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase()

  if (USE_MOCK) {
    const { mockRequest } = await import('@/services/mock/mockApi')
    return (await mockRequest(method, path, parseMockBody(options.body), token, { signal: options.signal ?? undefined, onProgress })) as T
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
  onProgress?: (stage: ScanStage) => void,
): Promise<T> {
    const auth = useAuthStore.getState()
  const storedToken = auth.token
  const token = tokenOverride ?? storedToken
  const method = (options.method ?? 'GET').toUpperCase()

  const cacheUserId =
    method === 'GET' &&
    tokenOverride === undefined &&
    token !== null &&
    token === storedToken &&
    auth.isAuthenticated &&
    auth.user?.id !== undefined &&
    auth.user?.id !== null &&
    isOfflineCacheablePath(path)
      ? String(auth.user.id)
      : null

  try {
    const data = await send<T>(path, options, token, onProgress)

    if (cacheUserId) {
      writeOfflineApiCache(cacheUserId, path, data)
    }

    return data
  } catch (error) {
    if (
      token &&
      token === storedToken &&
      error instanceof ApiError &&
      error.status === 401 &&
      error.errorCode === 'NOT_AUTHENTICATED'
    ) {
      useAuthStore.getState().logout()
      throw error
    }

    const networkFailure =
      (error instanceof ApiError && error.status === 0) ||
      (typeof navigator !== 'undefined' && navigator.onLine === false)

    if (cacheUserId && networkFailure) {
      const cached = readOfflineApiCache<T>(cacheUserId, path)
      if (cached) return cached.data
    }

    throw error
  }
}

export const apiGet = <T>(path: string, tokenOverride?: string): Promise<T> =>
  apiRequest<T>(path, {}, tokenOverride)

export const apiPost = <T>(path: string, body?: unknown): Promise<T> =>
  apiRequest<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) })

export const apiPatch = <T>(path: string, body?: unknown): Promise<T> =>
  apiRequest<T>(path, { method: 'PATCH', body: body === undefined ? undefined : JSON.stringify(body) })

export const apiPut = <T>(path: string, body?: unknown): Promise<T> =>
  apiRequest<T>(path, { method: 'PUT', body: body === undefined ? undefined : JSON.stringify(body) })

export const apiDelete = <T>(path: string): Promise<T> =>
  apiRequest<T>(path, { method: 'DELETE' })

export const apiPostFormData = <T>(
  path: string,
  formData: FormData,
  requestOptions: ApiPostFormDataOptions = {},
): Promise<T> =>
  apiRequest<T>(
    path,
    { method: 'POST', body: formData, signal: requestOptions.signal },
    undefined,
    requestOptions.onProgress,
  )

// ---------- Auth helpers (pages call these, never raw paths) ----------

export const registerUser = (body: RegisterRequest): Promise<Token> => apiPost<Token>('/auth/register', body)

export const loginUser = (body: LoginRequest): Promise<Token> => apiPost<Token>('/auth/login', body)

/** Pass `token` to fetch the profile of a just-issued token that is not in the auth store yet. */
export const fetchCurrentUser = (token?: string): Promise<UserProfile> => apiGet<UserProfile>('/users/me', token)

// ---------- Profile helpers ----------

export const updateCurrentUser = (body: UserUpdate): Promise<UserProfile> => apiPut<UserProfile>('/users/me', body)

export const changeCurrentUserPassword = (current_password: string, new_password: string): Promise<{ ok: true }> =>
  apiPost<{ ok: true }>('/users/me/password', { current_password, new_password })

export const exportCurrentUserData = (): Promise<Record<string, unknown>> =>
  apiGet<Record<string, unknown>>('/users/me/export')

export const deleteCurrentUser = (): Promise<{ ok: true }> =>
  apiDelete<{ ok: true }>('/users/me')


export function uploadProfilePhoto(file: File): Promise<UserProfile> {
  const formData = new FormData()
  formData.append('file', file)
  return apiPostFormData<UserProfile>('/users/me/photo', formData)
}

// ---------- Prototype only ----------

/** Restores the seeded demo data (mock mode only). */
export async function resetDemoData(scenario?: 'fresh' | 'active' | 'power'): Promise<void> {
  if (!USE_MOCK) return
  const { resetMockDb } = await import('@/services/mock/mockDb')
  resetMockDb(scenario)
}

/** The demo scenario currently loaded (mock mode only; 'active' otherwise). */
export async function getDemoScenario(): Promise<'fresh' | 'active' | 'power'> {
  if (!USE_MOCK) return 'active'
  const { getMockScenario } = await import('@/services/mock/mockDb')
  return getMockScenario()
}

// ---------- Data helpers ----------

export const fetchStats = (): Promise<UserStats> => apiGet<UserStats>('/users/me/stats')

export const fetchAnalytics = (range: AnalyticsRange): Promise<UserAnalytics> =>
  apiGet<UserAnalytics>(`/users/me/analytics?range=${range}`)

export function fetchHistory(params: HistoryParams = {}): Promise<PaginatedPredictions> {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue
    if (Array.isArray(value)) {
      value.forEach((item) => query.append(key, String(item)))
    } else {
      query.set(key, String(value))
    }
  }
  const qs = query.toString()
  return apiGet<PaginatedPredictions>(`/predictions/history${qs ? `?${qs}` : ''}`)
}

export const fetchPrediction = (id: number): Promise<Prediction> => apiGet<Prediction>(`/predictions/${id}`)


export const updatePrediction = (
  id: number,
  body: Partial<
    Pick<
      Prediction,
      'is_bookmarked' | 'note' | 'tags' | 'treatment_completed' | 'field_id'
    >
  >,
): Promise<Prediction> => apiPatch<Prediction>(`/predictions/${id}`, body)

export const deletePrediction = (id: number): Promise<{ ok: true }> =>
  apiDelete<{ ok: true }>(`/predictions/${id}`)

export const fetchDiseases = (): Promise<Disease[]> => apiGet<Disease[]>('/diseases')

export const fetchDisease = (id: number): Promise<Disease> => apiGet<Disease>(`/diseases/${id}`)
// ---------- Field helpers ----------

export const fetchFields = (): Promise<CropField[]> =>
  apiGet<CropField[]>('/fields')

export const fetchField = (id: number): Promise<CropField> =>
  apiGet<CropField>(`/fields/${id}`)

export const createField = (body: FieldCreate): Promise<CropField> =>
  apiPost<CropField>('/fields', body)

export const updateField = (
  id: number,
  body: FieldUpdate,
): Promise<CropField> =>
  apiPatch<CropField>(`/fields/${id}`, body)

export const deleteField = (id: number): Promise<{ ok: true }> =>
  apiDelete<{ ok: true }>(`/fields/${id}`)



// ---------- Feedback helpers ----------

export const submitFeedback = (predictionId: number, body: FeedbackCreate): Promise<FeedbackOut> =>
  apiPost<FeedbackOut>(`/predictions/${predictionId}/feedback`, body)

// ---------- Notification helpers ----------

export const fetchNotifications = (): Promise<AppNotification[]> =>
  apiGet<AppNotification[]>('/notifications')

export const markNotificationRead = (id: number): Promise<unknown> =>
  apiPost(`/notifications/${id}/read`, {})

export const markAllNotificationsRead = (): Promise<unknown> =>
  apiPost('/notifications/read-all', {})

// ---------- Public / support ----------

export const requestPasswordReset = (email: string): Promise<OkResponse> =>
  apiPost<OkResponse>('/auth/forgot-password', { email })

export const submitContact = (body: ContactRequest): Promise<OkResponse> =>
  apiPost<OkResponse>('/support/contact', body)

// ---------- Advisory ----------

export const fetchAdvisory = (location: string): Promise<WeatherAdvisory> =>
  apiGet<WeatherAdvisory>(`/advisory?location=${encodeURIComponent(location)}`)
/** Send a message to AgriBot. Uses the shared API transport in mock and live modes. */
export const sendAssistantChat = (
  body: AssistantChatRequest,
): Promise<AssistantChatResponse> =>
  apiPost<AssistantChatResponse>('/assistant/chat', body)

