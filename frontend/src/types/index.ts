// Shared API contract types. Field names are snake_case exactly as the backend will return them.

export type ThemeSetting = 'light' | 'dark' | 'system'
export type LanguageCode = 'en' | 'hi' | 'bn'

/** Contract v2 (optional): per-user preferences. */
export interface UserSettings {
  theme: ThemeSetting
  language: LanguageCode
  density: 'comfortable' | 'compact'
  accent: 'forest' | 'emerald' | 'teal'
  notifications: { scan_results: boolean; weather_alerts: boolean; tips: boolean }
}

export type FarmSize = 'small' | 'medium' | 'large' | 'commercial'

export interface UserProfile {
  id: number
  name: string
  email: string
  phone: string | null
  location: string | null
  profile_photo_url: string | null
  preferred_crops: string[]
  created_at: string
  last_login_at: string | null
  /** Contract v2 (optional). Only `false` means "send to the onboarding wizard". */
  settings?: UserSettings
  onboarded?: boolean
  /** Added with P31 (optional): collected in the onboarding wizard. */
  farm_size?: FarmSize | null
}

export interface Token {
  access_token: string
  token_type: string
}

export interface DiseaseInfo {
  description: string
  symptoms: string[]
  prevention: string[]
  management: string[]
}

export interface Disease extends DiseaseInfo {
  id: number
  crop: string
  disease: string
  is_healthy: boolean
}

export interface Prediction {
  id: number
  crop: string
  disease: string
  /** 0.0–1.0 fraction. Multiply by 100 only for display (utils/format.ts). */
  confidence: number
  is_confident: boolean
  image_url: string | null
  created_at: string
  disease_info: DiseaseInfo
}

export interface PaginatedPredictions {
  items: Prediction[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface UserStats {
  total_scans: number
  diseases_detected: number
  healthy_confirmed: number
}

export interface RegisterRequest {
  name: string
  email: string
  password: string
  phone?: string
  location?: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface UserUpdate {
  name?: string
  phone?: string | null
  location?: string | null
  preferred_crops?: string[]
  settings?: UserSettings
  onboarded?: boolean
  farm_size?: FarmSize | null
}

export interface ContactRequest {
  name: string
  email: string
  message: string
}

export interface OkResponse {
  ok: boolean
}

export interface FeedbackCreate {
  is_correct: boolean
  actual_disease?: string
  comment?: string
}

export interface FeedbackOut {
  id: number
  prediction_id: number
  is_correct: boolean
}

export interface ApiErrorBody {
  detail: string
  error_code: string
}

export interface HistoryParams {
  page?: number
  page_size?: number
  crop?: string
  disease?: string
  sort_by?: SortBy
  sort_order?: SortOrder
}

export type SortBy = 'created_at' | 'confidence'
export type SortOrder = 'asc' | 'desc'

export interface AppNotification {
  id: number
  type: 'scan' | 'weather' | 'tip' | 'system'
  title: string
  body: string
  created_at: string
  read: boolean
}
