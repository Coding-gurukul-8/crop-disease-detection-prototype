import { safeLocalStorage } from '@/utils/safeStorage'
import type { AppNotification } from '@/types'
import { nextId } from '@/services/mock/mockDb'

type Stored = AppNotification & { user_id: number; dedupe_key?: string }
const KEY = 'cropcare-mock-notifications'

const SEEDS: [AppNotification['type'], string, string, number, boolean][] = [
  ['scan', 'Scan completed', 'Your latest leaf scan is ready in History.', 1, false],
  ['weather', 'Weather alert (illustrative)', 'Humid days ahead can favour fungal disease.', 5, false],
  ['tip', 'Tip of the week', 'Water at the base of plants to keep leaves dry.', 26, false],
  ['system', 'Welcome to CropCare', 'Scan a leaf to get your first diagnosis.', 50, true],
  ['tip', 'Better photos', 'Use daylight and fill the frame with one leaf.', 75, true],
  ['system', 'Prototype notice', 'Results are sample data, not farming advice.', 100, true],
]

// Demo user (id 1) gets the samples; a demo data reset removes the key and restores them.
const seed = (): Stored[] =>
  SEEDS.map(([type, title, body, hoursAgo, read], i) => ({ id: i + 1, user_id: 1, type, title, body, read, created_at: new Date(Date.now() - hoursAgo * 3_600_000).toISOString() }))

function load(): Stored[] {
  try {
    const raw = safeLocalStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as Stored[]
  } catch {
    // Corrupt data: fall through and reseed.
  }
  const items = seed()
  save(items)
  return items
}
const save = (items: Stored[]) => safeLocalStorage.setItem(KEY, JSON.stringify(items))
const strip = ({ id, type, title, body, created_at, read }: Stored): AppNotification => ({ id, type, title, body, created_at, read })

/** Re-seeds notifications for a demo scenario (called by resetMockDb). */
export function resetMockNotifications(scenario: 'fresh' | 'active' | 'power'): void {
  if (scenario === 'fresh') {
    save([{ id: 1, user_id: 1, type: 'system', title: 'Welcome to CropCare', body: 'Scan a leaf to get your first diagnosis.', read: false, created_at: new Date().toISOString() }])
    return
  }
  safeLocalStorage.removeItem(KEY) // load() re-creates the standard samples on next read
}

export const listNotifications = (userId: number): AppNotification[] =>
  load().filter((n) => n.user_id === userId).sort((a, b) => b.created_at.localeCompare(a.created_at)).map(strip)

export function addScanNotification(userId: number, crop: string, disease: string): void {
  const items = load()
  save([...items, { id: nextId(items), user_id: userId, type: 'scan', title: 'Scan completed', body: `${crop}: ${disease}`, read: false, created_at: new Date().toISOString() }])
}

/** Marks one notification, or all of them when `id` is omitted. Returns how many matched. */
export function markRead(userId: number, id?: number): number {
  let matched = 0
  save(load().map((n) => {
    if (n.user_id !== userId || (id !== undefined && n.id !== id)) return n
    matched += 1
    return { ...n, read: true }
  }))
  return matched
}

// One notification per user, risk, and local calendar day.
export function addWeatherRiskNotification(
  userId: number,
  riskId: string,
  riskLabel: string,
  reason: string
): void {
  const now = new Date()
  const localDate = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0')
  ].join('-')
  const dedupeKey = `weather-risk:${userId}:${riskId}:${localDate}`
  const items = load()

  if (items.some((item) => item.dedupe_key === dedupeKey)) return

  save([
    ...items,
    {
      id: nextId(items),
      user_id: userId,
      type: 'weather',
      title: `${riskLabel}: high sample risk`,
      body: reason,
      read: false,
      created_at: now.toISOString(),
      dedupe_key: dedupeKey
    }
  ])
}


/** Creates an in-app treatment reminder notification. */
export function addTreatmentReminderNotification(
  userId: number,
  stepTitle: string
): void {
  const items = load()
  save([
    ...items,
    {
      id: nextId(items),
      user_id: userId,
      type: 'tip',
      title: 'Treatment reminder',
      body: stepTitle,
      read: false,
      created_at: new Date().toISOString()
    }
  ])
}

/** Removes only one user's notifications. */
export function removeUserNotifications(userId: number): void {
  save(load().filter((item) => item.user_id !== userId))
}
