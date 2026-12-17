
import { addScanNotification, addWeatherRiskNotification, listNotifications, markRead, removeUserNotifications } from '@/services/mock/notifications'
import { createMockAdvisory } from '@/services/mock/advisory'
import { createAssistantReply } from '@/services/mock/assistant'
// In-browser stand-in for the FastAPI backend. Behaves like the real thing: latency, auth,
// validation, pagination and the standard {detail, error_code} error shape.
// Only services/api.ts may import this file — pages and components must never.
import { safeLocalStorage } from '@/utils/safeStorage'
import { ApiError } from '@/services/api'
import { MOCK_FAIL_NEXT_KEY, MOCK_FORCE_UNCERTAIN_KEY, MOCK_LATENCY_KEY, MOCK_OFFLINE_KEY } from '@/services/mock/demoKeys'
import { resizeToDataUrl } from '@/services/mock/imageUtils'
import {
  ensureSeeded,
  loadFeedback,
  loadFields,
  loadPredictions,
  loadUsers,
  nextId,
  saveFeedback,
  saveFields,
  savePredictions,
  saveUsers,
  type StoredField,
  type StoredPrediction,
  type StoredUser,
} from '@/services/mock/mockDb'
import { CONFIDENCE_THRESHOLD, DISEASES, findDisease, toDiseaseInfo } from '@/services/mock/seed'
import type {
  AnalyticsRange,
  Disease,
  FeedbackOut,
  PaginatedPredictions,
  Prediction,
  SortBy,
  SortOrder,
  Token,
  UserAnalytics,
  UserProfile,
  UserSettings,
  UserStats,
} from '@/types'

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_UPLOAD_BYTES = (Number(import.meta.env.VITE_MAX_UPLOAD_SIZE_MB) || 10) * 1024 * 1024
const FAIL_NEXT_KEY = MOCK_FAIL_NEXT_KEY
const OFFLINE_KEY = MOCK_OFFLINE_KEY
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// ---------- helpers ----------


const sleepWithSignal = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('The operation was aborted.', 'AbortError'))
      return
    }

    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)

    const onAbort = () => {
      window.clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
      reject(new DOMException('The operation was aborted.', 'AbortError'))
    }

    signal?.addEventListener('abort', onAbort, { once: true })
  })
/** Demo network simulation: "Slow 3G" multiplies every fake latency (see Demo panel). */
function latencyFactor(): number {
  const n = Number(safeLocalStorage.getItem(MOCK_LATENCY_KEY))
  return Number.isFinite(n) && n >= 1 && n <= 20 ? n : 1
}
const randBetween = (min: number, max: number) => min + Math.random() * (max - min)
const round4 = (n: number) => Math.round(n * 10_000) / 10_000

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

// ---------- analytics ----------

function analytics(user: StoredUser, params: URLSearchParams): UserAnalytics {
  const rangeValue = params.get('range') ?? '7d'

  if (!['7d', '30d', '90d'].includes(rangeValue)) {
    throw validation('range must be one of: 7d, 30d, 90d')
  }

  const range = rangeValue as AnalyticsRange
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90

  // Use UTC calendar days consistently for date grouping.
  const today = new Date()
  const end = new Date(Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate(),
  ))

  const start = new Date(end)
  start.setUTCDate(start.getUTCDate() - (days - 1))

  const previousEnd = new Date(start)
  previousEnd.setUTCDate(previousEnd.getUTCDate() - 1)

  const previousStart = new Date(previousEnd)
  previousStart.setUTCDate(previousStart.getUTCDate() - (days - 1))

  const dateKey = (date: Date) => date.toISOString().slice(0, 10)

  const mine = loadPredictions().filter((p) => p.user_id === user.id)

  const currentScans = mine.filter((p) => {
    const date = p.created_at.slice(0, 10)
    return date >= dateKey(start) && date <= dateKey(end)
  })

  const previousScans = mine.filter((p) => {
    const date = p.created_at.slice(0, 10)
    return date >= dateKey(previousStart) && date <= dateKey(previousEnd)
  })
  
  
    const countHealth = (items: StoredPrediction[]) => {
    const healthyCount = items.filter(isHealthy).length

    return {
      diseases: items.length - healthyCount,
      healthy: healthyCount,
    }
  }

  const currentHealth = countHealth(currentScans)
  const previousHealth = countHealth(previousScans)
  const average = (items: StoredPrediction[]) =>
    items.length
      ? items.reduce((sum, item) => sum + item.confidence, 0) / items.length
      : 0

  // Fill every date in the selected period, including days with zero scans.
  const dailyMap = new Map<string, number>()

  for (let i = 0; i < days; i++) {
    const date = new Date(start)
    date.setUTCDate(date.getUTCDate() + i)
    dailyMap.set(dateKey(date), 0)
  }

  currentScans.forEach((scan) => {
    const key = scan.created_at.slice(0, 10)
    dailyMap.set(key, (dailyMap.get(key) ?? 0) + 1)
  })

  const countBy = (items: StoredPrediction[], getLabel: (item: StoredPrediction) => string) => {
    const counts = new Map<string, number>()

    items.forEach((item) => {
      const label = getLabel(item)
      counts.set(label, (counts.get(label) ?? 0) + 1)
    })

    return [...counts.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
  }

  const confidenceDistribution = Array.from({ length: 10 }, (_, index) => {
    const min = index / 10
    const max = (index + 1) / 10

    return {
      bucket: `${index * 10}–${(index + 1) * 10}%`,
      min,
      max,
      count: currentScans.filter((scan) =>
        index === 9
          ? scan.confidence >= min && scan.confidence <= 1
          : scan.confidence >= min && scan.confidence < max,
      ).length,
    }
  })
  return {
    range,
    start_date: dateKey(start),
    end_date: dateKey(end),
    total_scans: currentScans.length,
    previous_total_scans: previousScans.length,
    diseases_detected: currentHealth.diseases,
    previous_diseases_detected: previousHealth.diseases,
    healthy_confirmed: currentHealth.healthy,
    previous_healthy_confirmed: previousHealth.healthy,
    average_confidence: average(currentScans),
    previous_average_confidence: average(previousScans),
    daily_scans: [...dailyMap.entries()].map(([date, count]) => ({ date, count })),
    disease_distribution: countBy(currentScans, (scan) => scan.disease),
    crop_breakdown: countBy(currentScans, (scan) => scan.crop),
    confidence_distribution: confidenceDistribution,
  }
}


// ---------- fields ----------

function getOwnField(user: StoredUser, id: number): StoredField {
  const field = loadFields().find((item) => item.id === id && item.user_id === user.id)
  if (!field) throw new ApiError(404, 'Field not found', 'FIELD_NOT_FOUND')
  return deriveFieldHealth(field)
}

function deriveFieldHealth(field: StoredField): StoredField {
  const scans = loadPredictions()
    .filter((scan) => scan.user_id === field.user_id && scan.field_id === field.id)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))

  const latestConfident = scans.find((scan) => scan.is_confident)

  let health_status: StoredField['health_status'] = 'unknown'

  if (latestConfident) {
    if (isHealthy(latestConfident)) {
      health_status = 'healthy'
    } else if (
      latestConfident.severity === 'high'
    ) {
      health_status = 'critical'
    } else {
      health_status = 'attention'
    }
  }

  return {
    ...field,
    health_status,
    last_scan_at: scans[0]?.created_at ?? null,
  }
}

function listOwnFields(user: StoredUser): StoredField[] {
  return loadFields()
    .filter((field) => field.user_id === user.id)
    .map(deriveFieldHealth)
}

function createOwnField(user: StoredUser, body: unknown): StoredField {
  const b = asRecord(body)
  const name = optionalString(b.name)
  const crop = optionalString(b.crop)
  const location = optionalString(b.location)
  const area = Number(b.area)

  if (!name || name.length > 80) throw validation('Field name is required and must be at most 80 characters')
  if (!crop || !DISEASES.some((d) => d.crop === crop)) throw validation('Select a supported crop')
  if (!Number.isFinite(area) || area <= 0 || area > 100000) throw validation('Area must be a positive number')
  if (!location || location.length > 120) throw validation('Location is required and must be at most 120 characters')

  const fields = loadFields()
  const now = new Date().toISOString()
  const field: StoredField = {
    id: nextId(fields),
    user_id: user.id,
    name,
    crop,
    area,
    location,
    health_status: 'unknown',
    last_scan_at: null,
    created_at: now,
    updated_at: now,
  }

  saveFields([...fields, field])
  return deriveFieldHealth(field)
}

function updateOwnField(user: StoredUser, id: number, body: unknown): StoredField {
  const current = getOwnField(user, id)
  const b = asRecord(body)
  const allowed = ['name', 'crop', 'area', 'location']

  if (Object.keys(b).some((key) => !allowed.includes(key))) {
    throw validation('Invalid field update properties')
  }

  const updated = { ...current }

  if ('name' in b) {
    const name = optionalString(b.name)
    if (!name || name.length > 80) throw validation('Field name is required and must be at most 80 characters')
    updated.name = name
  }

  if ('crop' in b) {
    if (typeof b.crop !== 'string' || !DISEASES.some((d) => d.crop === b.crop)) {
      throw validation('Select a supported crop')
    }
    updated.crop = b.crop
  }

  if ('area' in b) {
    const area = Number(b.area)
    if (!Number.isFinite(area) || area <= 0 || area > 100000) {
      throw validation('Area must be a positive number')
    }
    updated.area = area
  }

  if ('location' in b) {
    const location = optionalString(b.location)
    if (!location || location.length > 120) throw validation('Location is required and must be at most 120 characters')
    updated.location = location
  }

  updated.updated_at = new Date().toISOString()
  saveFields(loadFields().map((field) =>
    field.id === id && field.user_id === user.id ? updated : field
  ))

  return deriveFieldHealth(updated)
}

function deleteOwnField(user: StoredUser, id: number): { ok: true } {
  getOwnField(user, id)

  // Keep scans; only remove their field association.
  savePredictions(loadPredictions().map((scan) =>
    scan.user_id === user.id && scan.field_id === id
      ? { ...scan, field_id: null }
      : scan
  ))

  saveFields(loadFields().filter((field) =>
    !(field.id === id && field.user_id === user.id)
  ))

  return { ok: true }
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
  const bookmarkedParam = params.get('bookmarked')
  if (bookmarkedParam !== null && bookmarkedParam !== 'true' && bookmarkedParam !== 'false') throw validation('bookmarked must be true or false')
  const tags = [...new Set(params.getAll('tag').map((tag) => tag.trim().toLowerCase()).filter(Boolean))]
  const filtered = loadPredictions().filter(
    (p) =>
      p.user_id === user.id &&
      (!crop || p.crop.toLowerCase() === crop) &&
      (!disease || p.disease.toLowerCase() === disease) &&
      (bookmarkedParam === null || (p.is_bookmarked ?? false) === (bookmarkedParam === 'true')) &&
      tags.every((tag) => (p.tags ?? []).includes(tag)),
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

/** Stable demo inference based on the uploaded image bytes. */
async function hashImage(file: File): Promise<number> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  let hash = 2166136261

  for (const byte of bytes) {
    hash = Math.imul(hash ^ byte, 16777619)
  }

  return hash >>> 0
}

// Demo hooks (mock only): the FILE NAME steers the fake result so a live demo is predictable.
//   uncertain  -> low confidence (0.41-0.62, is_confident=false)
//   healthy    -> the healthy class
//   orange / tomato / soybean / peach / squash -> that crop
//   greening, curl, bacterial, late, powdery, septoria -> that disease
// With none of these the result is picked from the image hash (confidence 0.78-0.98).
const DISEASE_KEYWORDS: Record<string, RegExp> = {
  'Citrus Greening': /greening|hlb|huanglongbing/,
  'Yellow Leaf Curl Virus': /curl|virus|ylcv/,
  'Bacterial Spot': /bacterial/,
  'Late Blight': /late|blight/,
  'Powdery Mildew': /powdery|mildew/,
  'Septoria Leaf Spot': /septoria/,
}

export function fakeInference(
  imageHash: number,
  fileName = '',
  cropHint?: string,
  forceUncertain = false,
): { disease: Disease; confidence: number } {
  const name = fileName.replace(/\.[^.]+$/, '').toLowerCase()
  const cropNames = Array.from(new Set(DISEASES.map((d) => d.crop)))
  const cropFromName = cropNames.find((crop) => name.includes(crop.toLowerCase()))
  const selectedCrop = cropFromName?.toLowerCase() ?? (cropHint?.trim().toLowerCase() || undefined)

  let candidates = DISEASES.filter((d) => !selectedCrop || d.crop.toLowerCase() === selectedCrop)
  if (candidates.length === 0) candidates = DISEASES

  if (name.includes('healthy')) {
    const healthy = candidates.filter((d) => d.is_healthy)
    candidates = healthy.length > 0 ? healthy : DISEASES.filter((d) => d.is_healthy)
  } else {
    const byDisease = candidates.filter((d) => DISEASE_KEYWORDS[d.disease]?.test(name))
    if (byDisease.length > 0) candidates = byDisease
  }

  const disease = candidates[imageHash % candidates.length] ?? DISEASES[0]!
  const confidence = forceUncertain || name.includes('uncertain')
    ? 0.41 + ((imageHash >>> 8) % 2100) / 10000
    : 0.78 + ((imageHash >>> 8) % 2000) / 10000
  return { disease, confidence: round4(confidence) }
}

async function predict(user: StoredUser, body: unknown, signal?: AbortSignal): Promise<Prediction> {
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

  const cropHint = body instanceof FormData ? body.get('crop_hint') : null
  const rawFieldId = body instanceof FormData ? body.get('field_id') : null
  const fieldId = rawFieldId === null || rawFieldId === '' ? null : Number(rawFieldId)
  if (fieldId !== null && (!Number.isInteger(fieldId) || !loadFields().some((field) => field.id === fieldId && field.user_id === user.id))) {
    throw validation('Selected field does not exist')
  }
  const imageHash = await hashImage(file)
  // Demo toggle: the next scan comes back low-confidence once, whatever the picture.
  const forceUncertain = safeLocalStorage.getItem(MOCK_FORCE_UNCERTAIN_KEY) === 'true'
  if (forceUncertain) safeLocalStorage.removeItem(MOCK_FORCE_UNCERTAIN_KEY)
  const { disease, confidence } = fakeInference(imageHash, file.name, typeof cropHint === 'string' ? cropHint : undefined, forceUncertain)
  const all = loadPredictions()
  const record: StoredPrediction = {
    id: nextId(all),
    user_id: user.id,
    field_id: fieldId,
    crop: disease.crop,
    disease: disease.disease,
    confidence,
    is_confident: confidence >= CONFIDENCE_THRESHOLD,
    image_url: imageUrl,
    created_at: new Date().toISOString(),
    disease_info: toDiseaseInfo(disease),
    severity: disease.is_healthy ? 'none' : confidence >= 0.85 ? 'low' : confidence >= 0.65 ? 'moderate' : 'high',
    alternatives: DISEASES.filter((candidate) => candidate.crop === disease.crop && candidate.disease !== disease.disease).slice(0, 2).map((candidate, index) => ({ disease: candidate.disease, confidence: round4(confidence * (index === 0 ? 0.7 : 0.45)) })),
  }
  if (signal?.aborted) {
    throw new DOMException('The operation was aborted.', 'AbortError')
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


function deletePrediction(user: StoredUser, id: number): { ok: true } {
  getOwnPrediction(user, id)

  savePredictions(
    loadPredictions().filter(
      (prediction) => !(prediction.id === id && prediction.user_id === user.id),
    ),
  )

  saveFeedback(
    loadFeedback().filter(
      (feedback) => !(feedback.prediction_id === id && feedback.user_id === user.id),
    ),
  )

  return { ok: true }
}
// ---------- router ----------

export async function mockRequest(
  method: string,
  path: string,
  body: unknown,
  token: string | null,
  options?: {
    signal?: AbortSignal
    onProgress?: (stage: 'uploading' | 'preprocessing' | 'running-model' | 'preparing-recommendations') => void
  }
): Promise<unknown> {
  ensureSeeded()
  const url = new URL(path, 'http://mock.local')
  const route = `${method.toUpperCase()} ${url.pathname}`

  if (route === 'POST /predict') {
    const stages = [
      'uploading',
      'preprocessing',
      'running-model',
      'preparing-recommendations',
    ] as const
    const totalDelay = randBetween(1800, 2800) * latencyFactor()

    for (const stage of stages) {
      if (options?.signal?.aborted) {
        throw new DOMException('The operation was aborted.', 'AbortError')
      }
      options?.onProgress?.(stage)
      await sleepWithSignal(totalDelay / stages.length, options?.signal)
    }
  } else if (route === 'POST /assistant/chat') {
    await sleepWithSignal(randBetween(600, 1400) * latencyFactor(), options?.signal)
  } else {
    await sleepWithSignal(randBetween(350, 800) * latencyFactor(), options?.signal)
  }

  if (options?.signal?.aborted) {
    throw new DOMException('The operation was aborted.', 'AbortError')
  }

  // Demo toggle: every request fails until it is switched off again.
  if (safeLocalStorage.getItem(OFFLINE_KEY) === 'true') {
    throw new ApiError(0, 'Unable to reach the server. Please check your connection and try again.', 'NETWORK_ERROR')
  }

  // Public routes
  if (route === 'POST /auth/register') return register(body)
  if (route === 'POST /auth/login') return login(body)
  if (route === 'GET /diseases') return DISEASES
  const diseaseDetailRoute = /^GET \/diseases\/(\d+)$/.exec(route)
  if (diseaseDetailRoute) {
    const disease = DISEASES.find((item) => item.id === Number(diseaseDetailRoute[1]))
    if (!disease) throw new ApiError(404, 'Disease not found', 'NOT_FOUND')
    return disease
  }
  if (route === 'POST /auth/forgot-password') return forgotPassword(body)
  if (route === 'POST /support/contact') return contact(body)

  // Everything below needs a valid token.
  const user = authenticate(token)

  if (route === 'POST /assistant/chat') {
    const payload = body as Record<string, unknown> | null

    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw validation('A chat message is required')
    }

    const message = typeof payload.message === 'string' ? payload.message.trim() : ''

    if (!message || message.length > 500) {
      throw validation('message must contain between 1 and 500 characters')
    }

    let prediction
    if (payload.prediction_id !== undefined) {
      if (!Number.isInteger(payload.prediction_id) || Number(payload.prediction_id) <= 0) {
        throw validation('prediction_id must be a positive integer')
      }
      prediction = getOwnPrediction(user, Number(payload.prediction_id))
    }

    return createAssistantReply(message, prediction)
  }
  // Field management
  if (route === 'GET /fields') return listOwnFields(user)
  if (route === 'POST /fields') return createOwnField(user, body)

  const fieldRoute = /^(GET|PATCH|DELETE) \/fields\/(\d+)$/.exec(route)
  if (fieldRoute) {
    const fieldId = Number(fieldRoute[2])
    if (fieldRoute[1] === 'GET') return getOwnField(user, fieldId)
    if (fieldRoute[1] === 'PATCH') return updateOwnField(user, fieldId, body)
    if (fieldRoute[1] === 'DELETE') return deleteOwnField(user, fieldId)
  }


  if (route === 'POST /users/me/password') {
    const b = asRecord(body)
    const current = typeof b.current_password === 'string' ? b.current_password : ''
    const next = typeof b.new_password === 'string' ? b.new_password : ''
    if (current !== user.password) {
      throw new ApiError(400, 'Unable to verify the current password. Please check it and try again.', 'INVALID_CURRENT_PASSWORD')
    }
    if (next.length < 8 || !/[A-Za-z]/.test(next) || !/\d/.test(next)) {
      throw validation('Password must be at least 8 characters with at least one letter and one number')
    }
    if (next === current) throw validation('Choose a password different from your current password')
    saveUsers(loadUsers().map((item) => item.id === user.id ? { ...item, password: next } : item))
    return { ok: true }
  }
  if (route === 'GET /users/me/export') {
    return {
      exported_at: new Date().toISOString(),
      user: publicUser(user),
      predictions: loadPredictions().filter((item) => item.user_id === user.id).map(stripOwner),
      fields: loadFields().filter((item) => item.user_id === user.id).map(({ user_id: _owner, ...item }) => item),
      feedback: loadFeedback().filter((item) => item.user_id === user.id).map(({ user_id: _owner, ...item }) => item),
      notifications: listNotifications(user.id),
    }
  }
  if (route === 'DELETE /users/me') {
    saveUsers(loadUsers().filter((item) => item.id !== user.id))
    savePredictions(loadPredictions().filter((item) => item.user_id !== user.id))
    saveFields(loadFields().filter((item) => item.user_id !== user.id))
    saveFeedback(loadFeedback().filter((item) => item.user_id !== user.id))
    removeUserNotifications(user.id)
    return { ok: true }
  }
  if (route === 'GET /users/me') return publicUser(user)
  if (route === 'PUT /users/me') return updateMe(user, body)
  if (route === 'POST /users/me/photo') return uploadPhoto(user, body)
  if (route === 'GET /users/me/stats') return stats(user)
  if (route === 'GET /users/me/analytics') return analytics(user, url.searchParams)
  if (route === 'GET /advisory') {
    const location = (url.searchParams.get('location') ?? '').trim()
    if (!location) throw validation('location is required')
    const advisory = createMockAdvisory(location)
    for (const risk of advisory.disease_risk) {
      if (risk.level === 'high') {
        addWeatherRiskNotification(user.id, risk.id, risk.label, risk.reason)
      }
    }
    return advisory
  }
  if (route === 'POST /predict') {
    const result = await predict(user, body, options?.signal)
    if (options?.signal?.aborted) {
      throw new DOMException('The operation was aborted.', 'AbortError')
    }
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

  const byId = /^(GET|POST|DELETE|PATCH) \/predictions\/(\d+)(\/feedback)?$/.exec(route)
  if (byId) {
    const id = Number(byId[2])
    if (byId[1] === 'PATCH' && !byId[3]) {
      const current = getOwnPrediction(user, id)
      const update = (body ?? {}) as Record<string, unknown>
      const allowed = ['treatment_completed', 'is_bookmarked', 'note', 'tags', 'field_id']
      if (!update || typeof update !== 'object' || Array.isArray(update) ||
        Object.keys(update).some((key) => !allowed.includes(key))) {
        throw validation('Invalid prediction update fields')
      }
      if ('treatment_completed' in update &&
        (!Array.isArray(update.treatment_completed) || !update.treatment_completed.every((item) => typeof item === 'string'))) {
        throw validation('treatment_completed must be an array of strings')
      }
      if ('is_bookmarked' in update && typeof update.is_bookmarked !== 'boolean') {
        throw validation('is_bookmarked must be a boolean')
      }
      if ('note' in update && (typeof update.note !== 'string' || update.note.length > 500)) {
        throw validation('note must be a string of at most 500 characters')
      }
      if ('tags' in update && (!Array.isArray(update.tags) || update.tags.length > 5 ||
        !update.tags.every((item) => typeof item === 'string' && item.trim().length > 0 && item.trim().length <= 20))) {
        throw validation('tags must contain at most 5 non-empty strings of at most 20 characters')
      }

      if ('field_id' in update && update.field_id !== null) {
        if (!Number.isInteger(update.field_id) ||
          !loadFields().some((field) => field.id === update.field_id && field.user_id === user.id)) {
          throw validation('field_id must refer to one of your fields or be null')
        }
      }
      const normalizedTags = 'tags' in update
        ? [...new Set((update.tags as string[]).map((item) => item.trim().toLowerCase()))]
        : current.tags ?? []
      if (normalizedTags.length > 5) throw validation('tags must contain at most 5 unique tags')

      const updated = {
        ...current,
        ...('treatment_completed' in update ? { treatment_completed: [...new Set(update.treatment_completed as string[])] } : {}),
        ...('is_bookmarked' in update ? { is_bookmarked: update.is_bookmarked as boolean } : {}),
        ...('note' in update ? { note: update.note as string } : {}),
        ...('tags' in update ? { tags: normalizedTags } : {}),
        ...('field_id' in update ? { field_id: update.field_id as number | null } : {}),
      }
      savePredictions(loadPredictions().map((item) =>
        item.id === id && item.user_id === user.id ? updated : item
      ))
      return stripOwner(updated)
    }
    if (byId[1] === 'GET' && !byId[3]) return stripOwner(getOwnPrediction(user, id))
    if (byId[1] === 'DELETE' && !byId[3]) return deletePrediction(user, id)

    if (byId[1] === 'POST' && byId[3]) return submitFeedback(user, id, body)
  }

  throw new ApiError(404, 'Route not found', 'NOT_FOUND')
}







