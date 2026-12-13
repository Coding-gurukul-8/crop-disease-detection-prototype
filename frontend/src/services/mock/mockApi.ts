import { addScanNotification, listNotifications, markRead } from '@/services/mock/notifications'
// In-browser stand-in for the FastAPI backend. Behaves like the real thing: latency, auth,
// validation, pagination and the standard {detail, error_code} error shape.
// Only services/api.ts may import this file — pages and components must never.
import { safeLocalStorage } from '@/utils/safeStorage'
import { ApiError } from '@/services/api'
import { resizeToDataUrl } from '@/services/mock/imageUtils'
import {
  ensureSeeded,
  loadFeedback,
  loadPredictions,
  loadUsers,
  nextId,
  saveFeedback,
  savePredictions,
  saveUsers,
  type StoredPrediction,
  type StoredUser,
} from '@/services/mock/mockDb'
import { CONFIDENCE_THRESHOLD, DISEASES, findDisease, toDiseaseInfo } from '@/services/mock/seed'
import type {
  Disease,
  FeedbackOut,
  PaginatedPredictions,
  Prediction,
  SortBy,
  SortOrder,
  Token,
  UserProfile,
  UserSettings,
  UserStats,
} from '@/types'

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_UPLOAD_BYTES = (Number(import.meta.env.VITE_MAX_UPLOAD_SIZE_MB) || 10) * 1024 * 1024
const FAIL_NEXT_KEY = 'cropcare-mock-fail-next'
const OFFLINE_KEY = 'cropcare-mock-offline'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// ---------- helpers ----------

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))
const randBetween = (min: number, max: number) => min + Math.random() * (max - min)
const round4 = (n: number) => Math.round(n * 10_000) / 10_000
const pickRandom = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)] as T

function asRecord(body: unknown): Record<string, unknown> {
  return body !== null && typeof body === 'object' && !(body instanceof FormData)
    ? (body as Record<string, unknown>)
    : {}
}

function optionalString(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

const THEMES = ['light', 'dark', 'system']
const LANGUAGES = ['en', 'hi', 'bn']
const DENSITIES = ['comfortable', 'compact']
const ACCENTS = ['forest', 'emerald', 'teal']
const FARM_SIZES = ['small', 'medium', 'large', 'commercial']

const validation = (detail: string) => new ApiError(422, detail, 'VALIDATION_ERROR')

function parseSettings(value: unknown): UserSettings {
  const s = asRecord(value)
  const n = asRecord(s.notifications)
  const oneOf = (v: unknown, allowed: string[]) => typeof v === 'string' && allowed.includes(v)
  if (
    !oneOf(s.theme, THEMES) ||
    !oneOf(s.language, LANGUAGES) ||
    !oneOf(s.density, DENSITIES) ||
    !oneOf(s.accent, ACCENTS) ||
    typeof n.scan_results !== 'boolean' ||
    typeof n.weather_alerts !== 'boolean' ||
    typeof n.tips !== 'boolean'
  ) {
    throw validation('settings is not valid')
  }
  return {
    theme: s.theme as UserSettings['theme'],
    language: s.language as UserSettings['language'],
    density: s.density as UserSettings['density'],
    accent: s.accent as UserSettings['accent'],
    notifications: { scan_results: n.scan_results, weather_alerts: n.weather_alerts, tips: n.tips },
  }
}

function publicUser(user: StoredUser): UserProfile {
  // Never leak the password field.
  const { password: _password, ...profile } = user
  return profile
}

function authenticate(token: string | null): StoredUser {
  const unauthenticated = new ApiError(401, 'Not authenticated', 'NOT_AUTHENTICATED')
  // Mock tokens look like: mock.<userId>.<timestamp>
  const match = token ? /^mock\.(\d+)\.\d+$/.exec(token) : null
  if (!match) throw unauthenticated
  const user = loadUsers().find((u) => u.id === Number(match[1]))
  if (!user) throw unauthenticated
  return user
}

function makeToken(userId: number): Token {
  return { access_token: `mock.${userId}.${Date.now()}`, token_type: 'bearer' }
}

function isHealthy(prediction: Prediction): boolean {
  return findDisease(prediction.crop, prediction.disease)?.is_healthy ?? false
}

function stripOwner(p: StoredPrediction): Prediction {
  const { user_id: _userId, ...prediction } = p
  return prediction
}

function getFile(body: unknown): File {
  const file = body instanceof FormData ? body.get('file') : null
  if (!(file instanceof File)) {
    throw new ApiError(422, 'A file is required in the "file" field', 'FILE_REQUIRED')
  }
  return file
}

function intParam(raw: string | null, name: string, fallback: number, min: number, max: number): number {
  if (raw === null) return fallback
  const n = Number(raw)
  if (!Number.isInteger(n) || n < min || n > max) {
    throw validation(`${name} must be an integer between ${min} and ${max}`)
  }
  return n
}

// ---------- auth ----------

function register(body: unknown): Token {
  const b = asRecord(body)
  const name = optionalString(b.name)
  const email = optionalString(b.email)?.toLowerCase() ?? null
  const password = typeof b.password === 'string' ? b.password : ''

  if (!name) throw validation('Name is required')
  if (!email || !EMAIL_RE.test(email)) throw validation('A valid email is required')
  // Server-side password rule (authoritative); utils/validation.ts mirrors it for UX only.
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw validation('Password must be at least 8 characters with at least one letter and one number')
  }

  const users = loadUsers()
  if (users.some((u) => u.email === email)) {
    throw new ApiError(409, 'Email is already registered', 'EMAIL_ALREADY_EXISTS')
  }

  const user: StoredUser = {
    id: nextId(users),
    name,
    email,
    password, // MOCK ONLY — the real backend hashes passwords.
    phone: optionalString(b.phone),
    location: optionalString(b.location),
    profile_photo_url: null,
    preferred_crops: [],
    created_at: new Date().toISOString(),
    last_login_at: null,
    onboarded: false, // new accounts go through the /welcome wizard
  }
  saveUsers([...users, user])
  return makeToken(user.id)
}

function login(body: unknown): Token {
  const b = asRecord(body)
  const email = optionalString(b.email)?.toLowerCase() ?? ''
  const password = typeof b.password === 'string' ? b.password : ''
  const users = loadUsers()
  const user = users.find((u) => u.email === email)
  // Identical error for unknown email and wrong password (no account enumeration).
  if (!user || user.password !== password) {
    throw new ApiError(401, 'Incorrect email or password', 'INVALID_CREDENTIALS')
  }
  saveUsers(users.map((u) => (u.id === user.id ? { ...u, last_login_at: new Date().toISOString() } : u)))
  return makeToken(user.id)
}

/** Mock only, no email is sent. Same {ok:true} for known and unknown addresses (no enumeration). */
function forgotPassword(body: unknown): { ok: true } {
  const email = optionalString(asRecord(body).email)
  if (!email || !EMAIL_RE.test(email)) throw validation('A valid email is required')
  return { ok: true }
}

/** Public contact form. The message is validated and then discarded (nothing is stored or sent). */
function contact(body: unknown): { ok: true } {
  const b = asRecord(body)
  const email = optionalString(b.email)
  if (!optionalString(b.name)) throw validation('Name is required')
  if (!email || !EMAIL_RE.test(email)) throw validation('A valid email is required')
  if ((optionalString(b.message) ?? '').length < 10) throw validation('Message must be at least 10 characters')
  return { ok: true }
}

// ---------- users ----------

function updateMe(user: StoredUser, body: unknown): UserProfile {
  const b = asRecord(body)
  const updated: StoredUser = { ...user } // email is never changed, even if sent.

  if ('name' in b) {
    const name = optionalString(b.name)
    if (!name) throw validation('Name cannot be empty')
    updated.name = name
  }
  if ('phone' in b) updated.phone = optionalString(b.phone)
  if ('location' in b) updated.location = optionalString(b.location)
  if ('preferred_crops' in b) {
    const crops = b.preferred_crops
    const known = new Set(DISEASES.map((d) => d.crop))
    if (!Array.isArray(crops) || crops.some((c) => typeof c !== 'string' || !known.has(c))) {
      throw validation('preferred_crops must be a list of supported crops')
    }
    updated.preferred_crops = [...new Set(crops as string[])]
  }
  if ('settings' in b) updated.settings = parseSettings(b.settings)
  if ('onboarded' in b) {
    if (typeof b.onboarded !== 'boolean') throw validation('onboarded must be true or false')
    updated.onboarded = b.onboarded
  }
  if ('farm_size' in b) {
    if (b.farm_size !== null && (typeof b.farm_size !== 'string' || !FARM_SIZES.includes(b.farm_size))) {
      throw validation('farm_size is not valid')
    }
    updated.farm_size = b.farm_size as UserProfile['farm_size']
  }

  saveUsers(loadUsers().map((u) => (u.id === user.id ? updated : u)))
  return publicUser(updated)
}

function checkImage(file: File): void {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new ApiError(400, 'Please upload a JPEG, PNG, or WEBP image', 'INVALID_FILE_TYPE')
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ApiError(413, `File is too large — maximum size is ${MAX_UPLOAD_BYTES / 1024 / 1024} MB`, 'FILE_TOO_LARGE')
  }
}

async function safeResize(file: File, maxSide: number): Promise<string> {
  try {
    return await resizeToDataUrl(file, maxSide)
  } catch {
    throw new ApiError(422, 'The uploaded file could not be read as an image', 'INVALID_IMAGE')
  }
}

async function uploadPhoto(user: StoredUser, body: unknown): Promise<UserProfile> {
  const file = getFile(body)
  checkImage(file)
  const dataUrl = await safeResize(file, 320)
  const updated: StoredUser = { ...user, profile_photo_url: dataUrl }
  saveUsers(loadUsers().map((u) => (u.id === user.id ? updated : u)))
  return publicUser(updated)
}

function stats(user: StoredUser): UserStats {
  const mine = loadPredictions().filter((p) => p.user_id === user.id)
  const healthy = mine.filter(isHealthy).length
  return { total_scans: mine.length, diseases_detected: mine.length - healthy, healthy_confirmed: healthy }
}

// ---------- predictions ----------

function history(user: StoredUser, params: URLSearchParams): PaginatedPredictions {
  const page = intParam(params.get('page'), 'page', 1, 1, 1_000_000)
  const pageSize = intParam(params.get('page_size'), 'page_size', 20, 1, 100)
  const sortBy = (params.get('sort_by') ?? 'created_at') as SortBy
  const sortOrder = (params.get('sort_order') ?? 'desc') as SortOrder
  if (sortBy !== 'created_at' && sortBy !== 'confidence') {
    throw validation('sort_by must be one of: created_at, confidence')
  }
  if (sortOrder !== 'asc' && sortOrder !== 'desc') throw validation('sort_order must be one of: asc, desc')

  const crop = params.get('crop')?.toLowerCase()
  const disease = params.get('disease')?.toLowerCase()
  const filtered = loadPredictions().filter(
    (p) =>
      p.user_id === user.id &&
      (!crop || p.crop.toLowerCase() === crop) &&
      (!disease || p.disease.toLowerCase() === disease),
  )

  const dir = sortOrder === 'asc' ? 1 : -1
  filtered.sort((a, b) => {
    const diff =
      sortBy === 'confidence' ? a.confidence - b.confidence : Date.parse(a.created_at) - Date.parse(b.created_at)
    return diff !== 0 ? diff * dir : b.id - a.id // ties: newest id first
  })

  const total = filtered.length
  const start = (page - 1) * pageSize
  return {
    items: filtered.slice(start, start + pageSize).map(stripOwner),
    total,
    page,
    page_size: pageSize,
    total_pages: Math.ceil(total / pageSize), // 0 when there are no results
  }
}

function getOwnPrediction(user: StoredUser, id: number): StoredPrediction {
  // Missing and other-users' predictions are indistinguishable (404), like the real backend.
  const found = loadPredictions().find((p) => p.id === id && p.user_id === user.id)
  if (!found) throw new ApiError(404, 'Prediction not found', 'PREDICTION_NOT_FOUND')
  return found
}

/** Deterministic-from-filename demo "model". Replaced by the real backend later. */
function fakeInference(fileName: string): { disease: Disease; confidence: number } {
  const name = fileName.toLowerCase()
  const crops = ['tomato', 'potato', 'corn'].filter((c) => name.includes(c))
  let candidates = DISEASES.filter((d) => crops.length === 0 || crops.includes(d.crop.toLowerCase()))
  if (name.includes('healthy')) candidates = candidates.filter((d) => d.is_healthy)
  const disease = pickRandom(candidates.length > 0 ? candidates : DISEASES)
  const confidence = name.includes('uncertain') ? randBetween(0.41, 0.62) : randBetween(0.78, 0.98)
  return { disease, confidence: round4(confidence) }
}

async function predict(user: StoredUser, body: unknown): Promise<Prediction> {
  const file = getFile(body)
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new ApiError(415, 'Unsupported file type. Please upload a JPEG, PNG, or WEBP image', 'UNSUPPORTED_MEDIA_TYPE')
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ApiError(413, `File is too large — maximum size is ${MAX_UPLOAD_BYTES / 1024 / 1024} MB`, 'FILE_TOO_LARGE')
  }
  const imageUrl = await safeResize(file, 480)

  // Demo toggle: make the next prediction fail once, to demo error handling.
  if (safeLocalStorage.getItem(FAIL_NEXT_KEY) === 'true') {
    safeLocalStorage.removeItem(FAIL_NEXT_KEY)
    throw new ApiError(500, 'Prediction failed. Please try again.', 'INFERENCE_FAILED')
  }

  const { disease, confidence } = fakeInference(file.name)
  const all = loadPredictions()
  const record: StoredPrediction = {
    id: nextId(all),
    user_id: user.id,
    crop: disease.crop,
    disease: disease.disease,
    confidence,
    is_confident: confidence >= CONFIDENCE_THRESHOLD,
    image_url: imageUrl,
    created_at: new Date().toISOString(),
    disease_info: toDiseaseInfo(disease),
  }
  savePredictions([...all, record])
  return stripOwner(record)
}

function submitFeedback(user: StoredUser, predictionId: number, body: unknown): FeedbackOut {
  getOwnPrediction(user, predictionId)
  const b = asRecord(body)
  if (typeof b.is_correct !== 'boolean') throw validation('is_correct must be true or false')

  const all = loadFeedback()
  if (all.some((f) => f.prediction_id === predictionId && f.user_id === user.id)) {
    throw new ApiError(409, 'Feedback has already been submitted for this prediction', 'FEEDBACK_ALREADY_EXISTS')
  }
  const record = {
    id: nextId(all),
    prediction_id: predictionId,
    user_id: user.id,
    is_correct: b.is_correct,
    actual_disease: optionalString(b.actual_disease),
    comment: optionalString(b.comment),
    created_at: new Date().toISOString(),
  }
  saveFeedback([...all, record])
  return { id: record.id, prediction_id: predictionId, is_correct: record.is_correct }
}

// ---------- router ----------

export async function mockRequest(
  method: string,
  path: string,
  body: unknown,
  token: string | null,
): Promise<unknown> {
  ensureSeeded()
  const url = new URL(path, 'http://mock.local')
  const route = `${method.toUpperCase()} ${url.pathname}`

  await sleep(route === 'POST /predict' ? randBetween(1800, 2800) : randBetween(350, 800))

  // Demo toggle: every request fails until it is switched off again.
  if (safeLocalStorage.getItem(OFFLINE_KEY) === 'true') {
    throw new ApiError(0, 'Unable to reach the server. Please check your connection and try again.', 'NETWORK_ERROR')
  }

  // Public routes
  if (route === 'POST /auth/register') return register(body)
  if (route === 'POST /auth/login') return login(body)
  if (route === 'GET /diseases') return DISEASES
  if (route === 'POST /auth/forgot-password') return forgotPassword(body)
  if (route === 'POST /support/contact') return contact(body)

  // Everything below needs a valid token.
  const user = authenticate(token)

  if (route === 'GET /users/me') return publicUser(user)
  if (route === 'PUT /users/me') return updateMe(user, body)
  if (route === 'POST /users/me/photo') return uploadPhoto(user, body)
  if (route === 'GET /users/me/stats') return stats(user)
  if (route === 'POST /predict') {
    const result = await predict(user, body)
    addScanNotification(user.id, result.crop, result.disease)
    return result
  }
  if (route === 'GET /notifications') return listNotifications(user.id)
  if (route === 'POST /notifications/read-all') {
    markRead(user.id)
    return { ok: true }
  }
  const noteRead = /^POST \/notifications\/(\d+)\/read$/.exec(route)
  if (noteRead) {
    if (!markRead(user.id, Number(noteRead[1]))) throw new ApiError(404, 'Notification not found', 'NOT_FOUND')
    return { ok: true }
  }
  if (route === 'GET /predictions/history') return history(user, url.searchParams)

  const byId = /^(GET|POST) \/predictions\/(\d+)(\/feedback)?$/.exec(route)
  if (byId) {
    const id = Number(byId[2])
    if (byId[1] === 'GET' && !byId[3]) return stripOwner(getOwnPrediction(user, id))
    if (byId[1] === 'POST' && byId[3]) return submitFeedback(user, id, body)
  }

  throw new ApiError(404, 'Route not found', 'NOT_FOUND')
}
