import { useState, type FormEvent } from 'react'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { useFetch } from '@/hooks/useFetch'
import { fetchDiseases, submitFeedback } from '@/services/api'
import { useToastStore } from '@/store/toastStore'
import type { Disease, FeedbackCreate } from '@/types'
import { toFormError } from '@/utils/errors'

const MAX_COMMENT = 300
const NOT_LISTED = 'Not listed'
const ALREADY_GIVEN = "You've already given feedback for this scan"
const THANKS = 'Thanks for the feedback!'

type Phase = 'question' | 'form' | 'done' | 'locked'

/** Disease options grouped by crop, as <optgroup>s. */
function groupByCrop(diseases: Disease[]): [string, Disease[]][] {
  const groups = new Map<string, Disease[]>()
  for (const disease of diseases) groups.set(disease.crop, [...(groups.get(disease.crop) ?? []), disease])
  return [...groups.entries()]
}

interface FeedbackFormProps {
  submitting: boolean
  onSubmit: (actualDisease: string, comment: string) => void
  onCancel: () => void
}

function FeedbackForm({ submitting, onSubmit, onCancel }: FeedbackFormProps) {
  const diseases = useFetch(fetchDiseases)
  const [actualDisease, setActualDisease] = useState('')
  const [comment, setComment] = useState('')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit(actualDisease, comment)
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-4">
      <div>
        <label htmlFor="actual-disease" className="mb-1 block text-sm font-medium text-neutral-700">
          What do you think it actually is? (optional)
        </label>
        <select
          id="actual-disease"
          value={actualDisease}
          onChange={(event) => setActualDisease(event.target.value)}
          disabled={diseases.state.status === 'loading'}
          className="min-h-11 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-neutral-900 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <option value="">{diseases.state.status === 'loading' ? 'Loading…' : 'Select (optional)'}</option>
          {diseases.state.status === 'success' &&
            groupByCrop(diseases.state.data).map(([crop, items]) => (
              <optgroup key={crop} label={crop}>
                {items.map((item) => (
                  <option key={item.id} value={`${item.crop} - ${item.disease}`}>
                    {item.disease}
                  </option>
                ))}
              </optgroup>
            ))}
          <option value={NOT_LISTED}>{NOT_LISTED}</option>
        </select>
        {diseases.state.status === 'error' && (
          <p className="mt-1 text-sm text-neutral-600">
            Couldn&rsquo;t load the disease list; you can still submit without choosing one.
          </p>
        )}
      </div>

      <div>
        <label htmlFor="feedback-comment" className="mb-1 block text-sm font-medium text-neutral-700">
          Comment (optional)
        </label>
        <textarea
          id="feedback-comment"
          value={comment}
          maxLength={MAX_COMMENT}
          rows={3}
          onChange={(event) => setComment(event.target.value)}
          className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-neutral-900 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500"
        />
        <p className="mt-1 text-right text-xs text-neutral-500">
          {comment.length}/{MAX_COMMENT}
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" loading={submitting}>
          Submit feedback
        </Button>
        <Button variant="ghost" disabled={submitting} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

interface FeedbackControlProps {
  predictionId: number
}

/**
 * "Was this correct?" control. Replaced by a confirmation after submit; a 409 from the API
 * (feedback already exists, e.g. after a reload) locks it the same way.
 */
export default function FeedbackControl({ predictionId }: FeedbackControlProps) {
  const showToast = useToastStore((state) => state.showToast)
  const [phase, setPhase] = useState<Phase>('question')
  const [submitting, setSubmitting] = useState<'yes' | 'no' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const send = async (body: FeedbackCreate, kind: 'yes' | 'no') => {
    if (submitting) return // blocks duplicate submissions
    setSubmitting(kind)
    setError(null)
    try {
      await submitFeedback(predictionId, body)
      setPhase('done')
      showToast({ type: 'success', message: THANKS })
    } catch (caught) {
      const failure = toFormError(caught)
      if (failure.status === 409) {
        setPhase('locked')
      } else {
        setError(failure.message)
        showToast({ type: 'error', message: failure.message })
      }
    } finally {
      setSubmitting(null)
    }
  }

  const submitNo = (actualDisease: string, comment: string) => {
    const body: FeedbackCreate = { is_correct: false }
    if (actualDisease) body.actual_disease = actualDisease
    if (comment.trim()) body.comment = comment.trim()
    void send(body, 'no')
  }

  if (phase === 'done' || phase === 'locked') {
    return (
      <Card className="no-print">
        <p role="status" className="text-sm font-medium text-neutral-800">
          {phase === 'done' ? THANKS : ALREADY_GIVEN}
        </p>
      </Card>
    )
  }

  return (
    <Card className="no-print">
      <h2 className="text-lg font-semibold">Was this correct?</h2>
      {phase === 'question' && (
        <div className="mt-3 flex gap-3">
          <Button loading={submitting === 'yes'} disabled={submitting !== null} onClick={() => void send({ is_correct: true }, 'yes')}>
            Yes
          </Button>
          <Button variant="secondary" disabled={submitting !== null} onClick={() => setPhase('form')}>
            No
          </Button>
        </div>
      )}
      {phase === 'form' && (
        <FeedbackForm submitting={submitting === 'no'} onSubmit={submitNo} onCancel={() => setPhase('question')} />
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger-700">
          {error}
        </p>
      )}
    </Card>
  )
}
