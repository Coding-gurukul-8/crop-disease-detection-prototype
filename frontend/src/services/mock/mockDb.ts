// Tiny persistent "database" over localStorage for the prototype. Only mockApi.ts and api.ts use this.
import { safeLocalStorage } from '@/utils/safeStorage'
import type { Prediction, UserProfile } from '@/types'
import { buildDemoUser, buildSeedPredictions } from '@/services/mock/seed'

// MOCK ONLY — the real backend hashes passwords.
export interface StoredUser extends UserProfile {
  password: string
}

export interface StoredPrediction extends Prediction {
  user_id: number
}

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

export const loadPredictions = (): StoredPrediction[] => read<StoredPrediction[]>(PREDICTIONS_KEY) ?? []
export const savePredictions = (items: StoredPrediction[]): void => write(PREDICTIONS_KEY, items)

export const loadFeedback = (): StoredFeedback[] => read<StoredFeedback[]>(FEEDBACK_KEY) ?? []
export const saveFeedback = (items: StoredFeedback[]): void => write(FEEDBACK_KEY, items)

export function nextId(items: { id: number }[]): number {
  return items.reduce((max, item) => Math.max(max, item.id), 0) + 1
}
