import { safeLocalStorage } from '@/utils/safeStorage'
import { addTreatmentReminderNotification } from '@/services/mock/notifications'

export interface TreatmentReminder {
  id: string
  userId: number
  predictionId: number
  stepId: string
  stepTitle: string
  dueAt: string
}

const KEY = 'cropcare-treatment-reminders'
const timers = new Map<string, ReturnType<typeof setTimeout>>()

function load(): TreatmentReminder[] {
  try {
    const raw = safeLocalStorage.getItem(KEY)
    return raw ? JSON.parse(raw) as TreatmentReminder[] : []
  } catch {
    return []
  }
}

function save(items: TreatmentReminder[]): void {
  safeLocalStorage.setItem(KEY, JSON.stringify(items))
}

function fire(reminder: TreatmentReminder): void {
  const remaining = load().filter((item) => item.id !== reminder.id)
  save(remaining)
  timers.delete(reminder.id)
  addTreatmentReminderNotification(reminder.userId, reminder.stepTitle)
}

function scheduleTimer(reminder: TreatmentReminder): void {
  if (timers.has(reminder.id)) clearTimeout(timers.get(reminder.id))

  const delay = new Date(reminder.dueAt).getTime() - Date.now()
  if (delay <= 0) {
    fire(reminder)
    return
  }

  const maxDelay = 2_147_000_000
  timers.set(reminder.id, setTimeout(() => {
    if (delay > maxDelay) scheduleTimer(reminder)
    else fire(reminder)
  }, Math.min(delay, maxDelay)))
}

export function scheduleTreatmentReminder(
  reminder: Omit<TreatmentReminder, 'id'>
): void {
  const items = load()
  const id = `${reminder.userId}-${reminder.predictionId}-${reminder.stepId}`
  const entry: TreatmentReminder = { ...reminder, id }
  save([...items.filter((item) => item.id !== id), entry])
  scheduleTimer(entry)
}

export function restoreTreatmentReminders(): void {
  load().forEach(scheduleTimer)
}

// Restore pending reminders whenever this module is first loaded.
restoreTreatmentReminders()
