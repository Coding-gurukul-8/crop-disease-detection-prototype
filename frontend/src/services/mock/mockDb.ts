// Tiny persistent "database" over localStorage for the prototype. Only mockApi.ts and api.ts use this.
import { safeLocalStorage } from '@/utils/safeStorage'
import type { CropField, Prediction, UserProfile } from '@/types'
import { buildDemoUser, buildSeedPredictions } from '@/services/mock/seed'

// MOCK ONLY — the real backend hashes passwords.
export interface StoredUser extends UserProfile {
  password: string
}

export interface StoredPrediction extends Prediction {
  user_id: number
}
export interface StoredField extends CropField { user_id: number }

export interface StoredFeedback {
  id: number
  prediction_id: number
  user_id: number
  is_correct: boolean
  actual_disease: string | null
  comment: string | null
  created_at: string
}

const USERS_KEY = 'cropcare-mock-users'
const PREDICTIONS_KEY = 'cropcare-mock-predictions'
const FIELDS_KEY = 'cropcare-mock-fields'
const FEEDBACK_KEY = 'cropcare-mock-feedback'

function read<T>(key: string): T | null {
  try {
    const raw = safeLocalStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

/** Never throws: falls back to memory when storage is full or disabled. */
function write<T>(key: string, value: T): void {
  safeLocalStorage.setItem(key, JSON.stringify(value))
}

export function resetMockDb(): void {
  safeLocalStorage.removeItem(FIELDS_KEY)
  safeLocalStorage.removeItem('cropcare-mock-notifications')
  const now = Date.now()
  write<StoredUser[]>(USERS_KEY, [buildDemoUser(now)])
  write<StoredPrediction[]>(PREDICTIONS_KEY, buildSeedPredictions(now))
  write<StoredFeedback[]>(FEEDBACK_KEY, [])
}

/** Seeds automatically on first run (or if stored data is missing/corrupt). */
export function ensureSeeded(): void {
  if (!read<StoredUser[]>(USERS_KEY) || !read<StoredPrediction[]>(PREDICTIONS_KEY)) {
    resetMockDb()
  }
}

export const loadUsers = (): StoredUser[] => read<StoredUser[]>(USERS_KEY) ?? []
export const saveUsers = (users: StoredUser[]): void => write(USERS_KEY, users)

function migratePrediction(item: StoredPrediction): StoredPrediction {
  const healthy = item.disease.toLowerCase().includes('healthy')
  const severity = item.severity ?? (
    healthy ? 'none' :
    item.confidence >= 0.85 ? 'low' :
    item.confidence >= 0.65 ? 'moderate' : 'high'
  )
  const alternatives = item.alternatives ?? []
  const treatment_completed = item.treatment_completed ?? []
  const is_bookmarked = item.is_bookmarked ?? false
  const note = item.note ?? ''
  const tags = item.tags ?? []

  return { ...item, severity, alternatives, treatment_completed, is_bookmarked, note, tags }
}

export const loadPredictions = (): StoredPrediction[] => {
  const items = read<StoredPrediction[]>(PREDICTIONS_KEY) ?? []
  const migrated = items.map(migratePrediction)
  if (items.some((item, index) =>
    item.severity !== migrated[index].severity ||
    item.alternatives === undefined ||
    item.treatment_completed === undefined ||
    item.is_bookmarked === undefined ||
    item.note === undefined ||
    item.tags === undefined
  )) {
    write<StoredPrediction[]>(PREDICTIONS_KEY, migrated)
  }
  return migrated
}
export const savePredictions = (items: StoredPrediction[]): void => write(PREDICTIONS_KEY, items)

export const loadFeedback = (): StoredFeedback[] => read<StoredFeedback[]>(FEEDBACK_KEY) ?? []
export const saveFeedback = (items: StoredFeedback[]): void => write(FEEDBACK_KEY, items)

export function nextId(items: { id: number }[]): number {
  return items.reduce((max, item) => Math.max(max, item.id), 0) + 1
}



// ---------- field storage ----------

const DEMO_FIELDS: Omit<StoredField, 'created_at' | 'updated_at' | 'last_scan_at'>[] = [
  {
    id: 1,
    user_id: 1,
    name: 'North Tomato Field',
    crop: 'Tomato',
    area: 2.5,
    location: 'North Farm',
    health_status: 'unknown',
  },
  {
    id: 2,
    user_id: 1,
    name: 'Potato Field',
    crop: 'Potato',
    area: 1.8,
    location: 'East Farm',
    health_status: 'unknown',
  },
  {
    id: 3,
    user_id: 1,
    name: 'Corn Plot',
    crop: 'Corn',
    area: 3,
    location: 'South Farm',
    health_status: 'unknown',
  },
]

export function saveFields(fields: StoredField[]): void {
  write<StoredField[]>(FIELDS_KEY, fields)
}

export function seedDemoFields(now = Date.now()): void {
  saveFields(
    DEMO_FIELDS.map((field) => ({
      ...field,
      last_scan_at: null,
      created_at: new Date(now).toISOString(),
      updated_at: new Date(now).toISOString(),
    })),
  )
}

export function loadFields(): StoredField[] {
  const fields = read<StoredField[]>(FIELDS_KEY)
  if (fields !== null) return fields

  seedDemoFields()
  return read<StoredField[]>(FIELDS_KEY) ?? []
}