import { useEffect, useMemo, useState } from 'react'
import type { Prediction } from '@/types'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import { apiPatch } from '@/services/api'
import { scheduleTreatmentReminder } from '@/services/mock/treatmentReminders'
import { useAuthStore } from '@/store/authStore'
import { useToastStore } from '@/store/toastStore'
import { isHealthyDisease } from '@/utils/prediction'
import { Bell, CheckCircle2, Clock3, Leaf, ShieldAlert } from 'lucide-react'

type Category = 'organic' | 'chemical' | 'cultural'
type Step = { id: string; title: string; priority: 'Now' | 'This week' | 'Ongoing' }

interface Props {
  prediction: Prediction
}

const categoryLabels: Record<Category, string> = {
  organic: 'Organic',
  chemical: 'Chemical',
  cultural: 'Cultural',
}

function makeSteps(items: string[], prefix: string): Step[] {
  return items.map((title, index) => ({
    id: `${prefix}-${index}`,
    title,
    priority: index % 3 === 0 ? 'Now' : index % 3 === 1 ? 'This week' : 'Ongoing',
  }))
}

function ProgressRing({ done, total }: { done: number; total: number }) {
  const percent = total ? (done / total) * 100 : 0
  return (
    <div
      className="relative grid h-20 w-20 shrink-0 place-items-center rounded-full"
      style={{ background: `conic-gradient(rgb(var(--primary-600)) ${percent}%, rgb(var(--line)) ${percent}% 100%)` }}
      role="progressbar"
      aria-label="Treatment plan progress"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
    >
      <div className="grid h-[62px] w-[62px] place-items-center rounded-full bg-surface text-center">
        <span className="text-sm font-bold">{Math.round(percent)}%</span>
      </div>
    </div>
  )
}

export default function TreatmentPlanner({ prediction }: Props) {
  const healthy = isHealthyDisease(prediction.disease)
  const userId = useAuthStore((state) => state.user?.id)
  const [category, setCategory] = useState<Category>('organic')
  const [completed, setCompleted] = useState<string[]>(prediction.treatment_completed ?? [])
  const [reminderStep, setReminderStep] = useState<string | null>(null)
  const [reminderTime, setReminderTime] = useState('')
  const [saving, setSaving] = useState(false)
  const showToast = useToastStore((state) => state.showToast)

  const stepsByCategory = useMemo(() => {
    if (healthy) {
      return { organic: [], chemical: [], cultural: makeSteps(prediction.disease_info.prevention, 'prevention') }
    }

    const management = prediction.disease_info.management
    // Mock categorization until the backend provides Disease.management_by_type.
    return {
      organic: makeSteps(management.filter((_, index) => index % 3 === 0), 'organic'),
      chemical: makeSteps(management.filter((_, index) => index % 3 === 1), 'chemical'),
      cultural: makeSteps(management.filter((_, index) => index % 3 === 2), 'cultural'),
    }
  }, [healthy, prediction.disease_info.management, prediction.disease_info.prevention])

  const allSteps = useMemo(
    () => [...stepsByCategory.organic, ...stepsByCategory.chemical, ...stepsByCategory.cultural],
    [stepsByCategory],
  )
  const done = allSteps.filter((step) => completed.includes(step.id)).length

  useEffect(() => {
    setCompleted(prediction.treatment_completed ?? [])
  }, [prediction.id, prediction.treatment_completed])

  async function toggleStep(stepId: string) {
    const previous = completed
    const next = previous.includes(stepId)
      ? previous.filter((id) => id !== stepId)
      : [...previous, stepId]

    setCompleted(next)
    setSaving(true)
    try {
      await apiPatch<Prediction>(`/predictions/${prediction.id}`, {
        treatment_completed: next,
      })
    } catch {
      setCompleted(previous)
      showToast({ type: 'error', message: 'Could not save treatment progress. Please try again.' })
    } finally {
      setSaving(false)
    }
  }

  function setReminder(step: Step) {
    if (!userId || !reminderTime) {
      showToast({ type: 'error', message: 'Choose a reminder date and time first.' })
      return
    }
    const due = new Date(reminderTime)
    if (Number.isNaN(due.getTime()) || due.getTime() <= Date.now()) {
      showToast({ type: 'error', message: 'Choose a future reminder time.' })
      return
    }
    scheduleTreatmentReminder({
      userId,
      predictionId: prediction.id,
      stepId: step.id,
      stepTitle: step.title,
      dueAt: due.toISOString(),
    })
    setReminderStep(null)
    setReminderTime('')
    showToast({ type: 'success', message: 'In-app reminder scheduled.' })
  }

  const activeSteps = stepsByCategory[category]

  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Leaf className="h-5 w-5 text-primary-600" />
            <h2 className="text-lg font-bold">{healthy ? 'Keep it healthy' : 'Treatment Planner'}</h2>
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            {healthy ? 'A simple prevention checklist for ongoing plant care.' : 'Track management steps and monitor your progress.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ProgressRing done={done} total={allSteps.length} />
          <div>
            <p className="font-semibold tabular-nums">{done} of {allSteps.length} done</p>
            <p className="text-xs text-ink-muted">{saving ? 'Saving progress…' : 'Progress saved to this prediction'}</p>
          </div>
        </div>
      </div>

      {!healthy && (
        <div className="flex flex-wrap gap-2 border-b border-line pb-3" role="tablist" aria-label="Treatment categories">
          {(Object.keys(categoryLabels) as Category[]).map((key) => (
            <Button
              key={key}
              size="sm"
              variant={category === key ? 'primary' : 'secondary'}
              role="tab"
              ariaSelected={category === key}
              onClick={() => setCategory(key)}
            >
              {categoryLabels[key]}
            </Button>
          ))}
        </div>
      )}

      {category === 'chemical' && !healthy && (
        <div className="flex gap-3 rounded-xl border border-warning-500/40 bg-warning-50 p-4 text-sm text-warning-800 dark:bg-warning-500/10 dark:text-warning-300">
          <ShieldAlert className="h-5 w-5 shrink-0" />
          <p>Follow local regulations and product labels; consult an agricultural officer. No chemical dosage or product recommendation is provided here.</p>
        </div>
      )}

      {activeSteps.length === 0 ? (
        <p className="rounded-lg bg-surface-muted p-4 text-sm text-ink-muted">
          No steps are available in this category yet.
        </p>
      ) : (
        <div className="space-y-3">
          {activeSteps.map((step) => {
            const checked = completed.includes(step.id)
            return (
              <div key={step.id} className="rounded-xl border border-line p-3">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => void toggleStep(step.id)}
                    aria-label={`Mark ${step.title} ${checked ? 'incomplete' : 'complete'}`}
                    className="mt-1 h-4 w-4 accent-primary-600"
                  />
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-medium ${checked ? 'text-ink-muted line-through' : ''}`}>{step.title}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Badge tone={step.priority === 'Now' ? 'warning' : 'info'}>{step.priority}</Badge>
                      {checked && <Badge tone="success"><CheckCircle2 size={12} /> Done</Badge>}
                    </div>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => {
                    setReminderStep(reminderStep === step.id ? null : step.id)
                    setReminderTime('')
                  }}>
                    <Bell size={15} /> Remind
                  </Button>
                </div>

                {reminderStep === step.id && (
                  <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-line pt-3">
                    <label className="flex flex-col gap-1 text-xs text-ink-muted">
                      Reminder date and time
                      <input
                        type="datetime-local"
                        value={reminderTime}
                        min={new Date(Date.now() + 60_000).toISOString().slice(0, 16)}
                        onChange={(event) => setReminderTime(event.target.value)}
                        className="min-h-11 rounded-lg border border-line bg-surface px-3 text-sm text-ink"
                      />
                    </label>
                    <Button size="sm" onClick={() => setReminder(step)}>
                      <Clock3 size={14} /> Set reminder
                    </Button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <p className="text-xs text-ink-muted">
        Reminders are stored on this device and create in-app notifications only while CropCare is open. They are not push notifications.
      </p>
    </Card>
  )
}
