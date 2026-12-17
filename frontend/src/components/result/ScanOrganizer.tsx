import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Bookmark, BookmarkCheck, X, Tag, StickyNote } from 'lucide-react'
import type { Prediction } from '@/types'
import { fetchHistory, updatePrediction } from '@/services/api'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'

export default function ScanOrganizer({ prediction }: { prediction: Prediction }) {
  const [bookmarked, setBookmarked] = useState(prediction.is_bookmarked ?? false)
  const [note, setNote] = useState(prediction.note ?? '')
  const [tags, setTags] = useState(prediction.tags ?? [])
  const [tagInput, setTagInput] = useState('')
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [noteStatus, setNoteStatus] = useState<'saved' | 'saving' | 'error'>('saved')
  const [error, setError] = useState('')

  const noteRef = useRef(note)
  const savedNoteRef = useRef(note)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mountedRef = useRef(true)
  const savingRef = useRef(false)

  const saveNote = useCallback(async (value: string) => {
    if (value === savedNoteRef.current || savingRef.current) return

    savingRef.current = true
    if (mountedRef.current) setNoteStatus('saving')

    try {
      await updatePrediction(prediction.id, { note: value })
      savedNoteRef.current = value
      if (mountedRef.current) {
        if (noteRef.current === value) setNoteStatus('saved')
        else setNoteStatus('saving')
      }
    } catch {
      if (mountedRef.current) {
        setNoteStatus('error')
        setError('Could not save your note. Your text is still here; try again.')
      }
    } finally {
      savingRef.current = false
    }
  }, [prediction.id])

  useEffect(() => {
    mountedRef.current = true

    fetchHistory({ page: 1, page_size: 100 })
      .then((result) => {
        const allTags = result.items.flatMap((item) => item.tags ?? [])
        setSuggestions([...new Set(allTags.map((tag) => tag.trim().toLowerCase()))].sort())
      })
      .catch(() => setSuggestions([]))

    return () => {
      mountedRef.current = false
      if (timerRef.current) clearTimeout(timerRef.current)

      const pending = noteRef.current
      if (pending !== savedNoteRef.current) {
        void updatePrediction(prediction.id, { note: pending }).catch(() => undefined)
      }
    }
  }, [prediction.id])

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current)

    if (note === savedNoteRef.current) {
      setNoteStatus('saved')
      return
    }

    setNoteStatus('saving')
    timerRef.current = setTimeout(() => {
      void saveNote(note)
    }, 800)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [note, saveNote])

  const toggleBookmark = async () => {
    const next = !bookmarked
    setBookmarked(next)
    setError('')

    try {
      await updatePrediction(prediction.id, { is_bookmarked: next })
    } catch {
      setBookmarked(!next)
      setError('Could not update bookmark. Please try again.')
    }
  }

  const addTag = async (raw: string) => {
    const nextTag = raw.trim().toLowerCase()
    setTagInput('')
    if (!nextTag || tags.includes(nextTag)) return

    if (nextTag.length > 20) {
      setError('Each tag must be 20 characters or fewer.')
      return
    }
    if (tags.length >= 5) {
      setError('You can add up to 5 tags per scan.')
      return
    }

    const next = [...tags, nextTag]
    setError('')

    try {
      await updatePrediction(prediction.id, { tags: next })
      setTags(next)
    } catch {
      setError('Could not save this tag. Please try again.')
    }
  }

  const removeTag = async (tag: string) => {
    const next = tags.filter((item) => item !== tag)

    try {
      await updatePrediction(prediction.id, { tags: next })
      setTags(next)
      setError('')
    } catch {
      setError('Could not remove this tag. Please try again.')
    }
  }

  const availableSuggestions = suggestions.filter(
    (tag) => !tags.includes(tag) && tag.includes(tagInput.trim().toLowerCase()),
  )

  return (
    <Card className="no-print space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-semibold text-ink">
            <StickyNote size={19} /> Organize this scan
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Save important scans, notes and tags for later.
          </p>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.88 }}
          onClick={() => void toggleBookmark()}
          aria-pressed={bookmarked}
          aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark scan'}
          className={`flex min-h-11 items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition ${
            bookmarked
              ? 'border-primary-500 bg-primary-500/10 text-primary-700'
              : 'border-line text-ink-muted hover:bg-surface-muted'
          }`}
        >
          <motion.span
            key={String(bookmarked)}
            initial={{ scale: 0.65, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
          >
            {bookmarked ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
          </motion.span>
          {bookmarked ? 'Bookmarked' : 'Bookmark'}
        </motion.button>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <label htmlFor={`scan-note-${prediction.id}`} className="text-sm font-medium text-ink">
            Personal notes
          </label>
          <span role="status" aria-live="polite" className="text-xs text-ink-muted">
            {noteStatus === 'saving' ? 'Saving...' : noteStatus === 'error' ? 'Not saved' : 'Saved'}
          </span>
        </div>

        <textarea
          id={`scan-note-${prediction.id}`}
          value={note}
          maxLength={500}
          rows={4}
          placeholder="Write observations, symptoms, or follow-up reminders..."
          onChange={(event) => {
            noteRef.current = event.target.value
            setNote(event.target.value)
            setError('')
          }}
          className="min-h-24 w-full resize-y rounded-xl border border-line bg-surface px-3 py-3 text-sm text-ink outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
        />
        <div className="mt-1 flex justify-between text-xs text-ink-muted">
          <span>Notes save automatically.</span>
          <span>{note.length}/500</span>
        </div>

        {noteStatus === 'error' && (
          <Button variant="bare"
            type="button"
            onClick={() => void saveNote(noteRef.current)}
            className="mt-2 text-sm font-medium text-primary-600 underline"
          >
            Retry saving note
          </Button>
        )}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor={`scan-tag-${prediction.id}`} className="flex items-center gap-2 text-sm font-medium text-ink">
            <Tag size={16} /> Tags
          </label>
          <span className="text-xs text-ink-muted">{tags.length}/5</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-full border border-primary-500/30 bg-primary-500/10 px-3 py-1 text-sm text-primary-700"
            >
              {tag}
              <Button variant="bare"
                type="button"
                onClick={() => void removeTag(tag)}
                ariaLabel={`Remove ${tag} tag`}
                className="rounded-full p-0.5 hover:bg-primary-500/20"
              >
                <X size={13} />
              </Button>
            </span>
          ))}
          {tags.length === 0 && (
            <span className="text-sm text-ink-muted">No tags added yet.</span>
          )}
        </div>

        <form
          className="mt-3 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            void addTag(tagInput)
          }}
        >
          <input
            id={`scan-tag-${prediction.id}`}
            value={tagInput}
            maxLength={20}
            disabled={tags.length >= 5}
            onChange={(event) => setTagInput(event.target.value)}
            placeholder="Add a tag..."
            className="min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-sm text-ink outline-none focus:border-primary-500"
          />
          <Button variant="bare"
            type="submit"
            disabled={!tagInput.trim() || tags.length >= 5}
            className="min-h-11 rounded-lg bg-primary-600 px-4 text-sm font-medium text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Add
          </Button>
        </form>

        {availableSuggestions.length > 0 && tags.length < 5 && (
          <div className="mt-3">
            <p className="mb-2 text-xs text-ink-muted">Suggestions from your scans</p>
            <div className="flex flex-wrap gap-2">
              {availableSuggestions.slice(0, 8).map((tag) => (
                <Button variant="bare"
                  type="button"
                  key={tag}
                  onClick={() => void addTag(tag)}
                  className="rounded-full border border-line px-3 py-1 text-xs text-ink-muted transition hover:border-primary-500 hover:text-primary-600"
                >
                  + {tag}
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm text-danger-600">
          {error}
        </p>
      )}
    </Card>
  )
}