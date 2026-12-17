
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'
import {
  Bot, X, Send, Square, Copy, Download, Trash2,
  ChevronDown, Sparkles, MessageCircle, ImagePlus,
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { useAssistantStore } from '@/store/assistantStore'
import { useScanUiStore } from '@/store/scanUiStore'
import { apiPostFormData, sendAssistantChat } from '@/services/api'
import { ALLOWED_IMAGE_TYPES, validateImageFile } from '@/utils/fileValidation'
import type { AssistantMessage } from '@/types/assistant'
import type { Prediction } from '@/types'
import Button from '@/components/ui/Button'

interface AssistantWidgetProps {
  showLauncher?: boolean
}

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

const defaultPrompts = [
  'How do I take a good leaf photo?',
  'What is blight?',
  'How can I prevent crop diseases?',
]

const EMPTY_MESSAGES: AssistantMessage[] = []

export default function AssistantWidget({
  showLauncher = true,
}: AssistantWidgetProps) {
  const location = useLocation()
  const user = useAuthStore((state) => state.user)
  const isOpen = useAssistantStore((state) => state.isOpen)
  const context = useAssistantStore((state) => state.context)
  const openAssistant = useAssistantStore((state) => state.openAssistant)
  const closeAssistant = useAssistantStore((state) => state.closeAssistant)
  const addMessage = useAssistantStore((state) => state.addMessage)
  const updateMessage = useAssistantStore((state) => state.updateMessage)
  const clearMessages = useAssistantStore((state) => state.clearMessages)

  const userId = user ? String(user.id) : ''
  const isAnalyzing = useScanUiStore((state) => state.isAnalyzing)

  const messages = useAssistantStore((state) =>
    userId ? state.conversations[userId] ?? EMPTY_MESSAGES : EMPTY_MESSAGES,
  )

  const [draft, setDraft] = useState('')
  const [waiting, setWaiting] = useState(false)
  const [streaming, setStreaming] = useState(false)
  const [suggestions, setSuggestions] = useState(defaultPrompts)
  const [showJump, setShowJump] = useState(false)
  const [selectedImage, setSelectedImage] = useState<File | null>(null)
  const [imageError, setImageError] = useState('')

  const inputRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const streamTimer = useRef<ReturnType<typeof setInterval> | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const streamTextRef = useRef('')
  const streamWordsRef = useRef<string[]>([])
  const streamIndexRef = useRef(0)

  const [previewUrl, setPreviewUrl] = useState('')

  useEffect(() => {
    if (!selectedImage) {
      setPreviewUrl('')
      return
    }

    const url = URL.createObjectURL(selectedImage)
    setPreviewUrl(url)

    return () => URL.revokeObjectURL(url)
  }, [selectedImage])

  const stopStreaming = useCallback(() => {
    if (streamTimer.current) {
      clearInterval(streamTimer.current)
      streamTimer.current = null
    }

    abortRef.current?.abort()
    abortRef.current = null

    setStreaming(false)
    setWaiting(false)
  }, [])

  useEffect(() => {
    if (isOpen) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 100)
      return () => window.clearTimeout(timer)
    }
  }, [isOpen])

  useEffect(() => {
    return () => {
      if (streamTimer.current) clearInterval(streamTimer.current)
      abortRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    const element = scrollRef.current
    if (!element) return

    const distance =
      element.scrollHeight - element.scrollTop - element.clientHeight

    setShowJump(distance > 120)

    if (distance < 180) {
      element.scrollTop = element.scrollHeight
    }
  }, [messages, waiting, streaming])

  useEffect(() => {
    if (!isOpen) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeAssistant()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, closeAssistant])

  const startStreaming = (reply: string, prompts: string[]) => {
    const assistantMessage: AssistantMessage = {
      id: newId(),
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
    }

    addMessage(userId, assistantMessage)
    setSuggestions(prompts.length ? prompts : defaultPrompts)

    streamWordsRef.current = reply.match(/\S+\s*/g) ?? [reply]
    streamIndexRef.current = 0
    streamTextRef.current = ''

    setWaiting(false)
    setStreaming(true)

    streamTimer.current = window.setInterval(() => {
      const word = streamWordsRef.current[streamIndexRef.current]

      if (word === undefined) {
        if (streamTimer.current) clearInterval(streamTimer.current)
        streamTimer.current = null
        setStreaming(false)
        return
      }

      streamTextRef.current += word
      streamIndexRef.current += 1

      updateMessage(userId, assistantMessage.id, streamTextRef.current)

      if (streamIndexRef.current >= streamWordsRef.current.length) {
        if (streamTimer.current) clearInterval(streamTimer.current)
        streamTimer.current = null
        setStreaming(false)
      }
    }, 45)
  }

  const sendMessage = async (text = draft) => {
    const messageText = text.trim()

    if (!messageText || !userId || waiting || streaming) return

    const userMessage: AssistantMessage = {
      id: newId(),
      role: 'user',
      content: messageText,
      createdAt: Date.now(),
    }

    addMessage(userId, userMessage)
    setDraft('')
    setWaiting(true)

    const controller = new AbortController()
    abortRef.current = controller

    try {
      const response = await sendAssistantChat({
        message: messageText,
        ...(context ? { prediction_id: context.id } : {}),
      })

      if (controller.signal.aborted) return

      startStreaming(
        response.reply,
        response.suggested_prompts ?? defaultPrompts,
      )
    } catch {
      if (controller.signal.aborted) return

      addMessage(userId, {
        id: newId(),
        role: 'assistant',
        content: 'Sorry, I could not reach AgriBot just now. Please try again.',
        createdAt: Date.now(),
      })

      setWaiting(false)
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  const handleImageSelection = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]

    // Allow selecting the same image again later.
    event.target.value = ''

    if (!file) return

    const validationError = validateImageFile(file)

    if (validationError) {
      setImageError(validationError)
      setSelectedImage(null)
      return
    }

    setImageError('')
    setSelectedImage(file)
  }

  const analyseImage = async () => {
    if (!selectedImage || !userId || waiting || streaming) return

    const file = selectedImage
    const question = draft.trim()

    const userMessage: AssistantMessage = {
      id: newId(),
      role: 'user',
      content: `Image uploaded: ${file.name}${question ? `\n\nQuestion: ${question}` : ''}`,
      createdAt: Date.now(),
    }

    addMessage(userId, userMessage)

    setSelectedImage(null)
    setImageError('')
    setDraft('')
    setWaiting(true)

    const controller = new AbortController()
    abortRef.current = controller

    try {
      const formData = new FormData()
      formData.append('file', file)

      const prediction = await apiPostFormData<Prediction>(
        '/predict',
        formData,
        { signal: controller.signal },
      )

      if (controller.signal.aborted) return

      // Save the new prediction as the context for future chat questions.
      openAssistant(userId, prediction)

      const confidence = `${Math.round(prediction.confidence * 100)}%`
      const severity = prediction.severity ?? 'Not available'
      const description = prediction.disease_info?.description ?? ''

      const symptoms = prediction.disease_info?.symptoms ?? []
      const management = prediction.disease_info?.management ?? []
      const prevention = prediction.disease_info?.prevention ?? []

      const resultText = [
        'Image analysis completed.',
        '',
        `Crop: ${prediction.crop}`,
        `Detected condition: ${prediction.disease}`,
        `Confidence: ${confidence}`,
        `Severity: ${severity}`,
        '',
        description ? `About this condition:\n${description}` : '',
        symptoms.length ? `\nSymptoms:\n${symptoms.map((item) => `• ${item}`).join('\n')}` : '',
        management.length ? `\nSuggested management:\n${management.map((item) => `• ${item}`).join('\n')}` : '',
        prevention.length ? `\nPrevention:\n${prevention.map((item) => `• ${item}`).join('\n')}` : '',
        '',
        'You can now ask me follow-up questions about this result.',
        'For serious crop damage, confirm the diagnosis with an agricultural expert.',
      ]
        .filter(Boolean)
        .join('\n')

      addMessage(userId, {
        id: newId(),
        role: 'assistant',
        content: resultText,
        createdAt: Date.now(),
      })

      // If the user typed a question along with the image, answer it
      // using the newly created prediction as context.
      if (question) {
        try {
          const response = await sendAssistantChat({
            message: question,
            prediction_id: prediction.id,
          })

          if (controller.signal.aborted) return

          startStreaming(
            response.reply,
            response.suggested_prompts ?? defaultPrompts,
          )
        } catch {
          if (controller.signal.aborted) return

          addMessage(userId, {
            id: newId(),
            role: 'assistant',
            content: 'Your image was analysed, but I could not answer the follow-up question. Please try asking it again.',
            createdAt: Date.now(),
          })
        }
      } else {
        setWaiting(false)
      }
    } catch {
      if (controller.signal.aborted) return

      addMessage(userId, {
        id: newId(),
        role: 'assistant',
        content: 'I could not analyse that image. Please check the image and try again.',
        createdAt: Date.now(),
      })

      setWaiting(false)
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  const handleSubmit = () => {
    if (selectedImage) {
      void analyseImage()
    } else {
      void sendMessage()
    }
  }

  const copyMessage = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content)
    } catch {
      // Clipboard access may be unavailable in some browser contexts.
    }
  }

  const exportChat = () => {
    const text = messages
      .map((message) => `${message.role === 'user' ? 'You' : 'AgriBot'}:\n${message.content}`)
      .join('\n\n')

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')

    anchor.href = url
    anchor.download = 'agribot-chat.txt'
    anchor.click()

    URL.revokeObjectURL(url)
  }

  const clearChat = () => {
    if (window.confirm('Clear your AgriBot chat history? This cannot be undone.')) {
      stopStreaming()
      clearMessages(userId)
      setSuggestions(defaultPrompts)
      setSelectedImage(null)
      setImageError('')
      setDraft('')
    }
  }

  const hideLauncher = location.pathname.startsWith('/scan') && isAnalyzing
  const canSend =
    (draft.trim().length > 0 || selectedImage !== null) &&
    !waiting &&
    !streaming

  return (
    <>
      {showLauncher && userId && !hideLauncher && (
        <Button variant="bare"
          type="button"
          onClick={() => openAssistant(userId)}
          ariaLabel="Ask AgriBot"
          className="fixed bottom-5 right-5 z-bar flex h-14 items-center gap-2 rounded-full bg-primary-700 px-4 text-white shadow-xl transition hover:bg-primary-800 focus:outline-none focus:ring-4 focus:ring-primary-500/30"
        >
          <MessageCircle size={21} />
          <span className="text-sm font-semibold">Ask AgriBot</span>
        </Button>
      )}

      {isOpen && userId && createPortal(
        <div className="fixed inset-0 z-assistant flex items-end justify-center sm:items-center sm:justify-end sm:p-5">
          <Button variant="bare"
            type="button"
            ariaLabel="Close AgriBot"
            onClick={closeAssistant}
            className="absolute inset-0 bg-black/35"
          />

          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="agribot-title"
            className="relative flex h-sheet w-full max-w-full flex-col overflow-hidden rounded-t-2xl border border-line bg-surface text-ink shadow-2xl sm:h-assistant sm:w-assistant sm:rounded-2xl"
          >
            <header className="flex items-center justify-between border-b border-line px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-600 text-white">
                  <Bot size={23} />
                </div>
                <div>
                  <h2 id="agribot-title" className="font-semibold">AgriBot</h2>
                  <p className="text-xs text-ink-muted">Crop disease assistant</p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <Button variant="bare"
                  type="button"
                  onClick={exportChat}
                  title="Export chat"
                  ariaLabel="Export chat"
                  className="rounded-lg p-2 hover:bg-surface-muted"
                >
                  <Download size={18} />
                </Button>
                <Button variant="bare"
                  type="button"
                  onClick={clearChat}
                  title="Clear chat"
                  ariaLabel="Clear chat"
                  className="rounded-lg p-2 hover:bg-surface-muted"
                >
                  <Trash2 size={18} />
                </Button>
                <Button variant="bare"
                  type="button"
                  onClick={closeAssistant}
                  title="Close assistant"
                  ariaLabel="Close assistant"
                  className="rounded-lg p-2 hover:bg-surface-muted"
                >
                  <X size={19} />
                </Button>
              </div>
            </header>

            {context && (
              <div className="border-b border-line bg-primary-500/5 px-4 py-2 text-xs">
                <span className="font-semibold">Scan context:</span>{' '}
                {context.crop} · {context.disease}
              </div>
            )}

            <div
              ref={scrollRef}
              onScroll={() => {
                const element = scrollRef.current
                if (element) {
                  setShowJump(
                    element.scrollHeight - element.scrollTop - element.clientHeight > 120,
                  )
                }
              }}
              className="relative flex-1 space-y-4 overflow-y-auto px-4 py-4"
              aria-live="polite"
              aria-relevant="additions text"
            >
              {messages.length === 0 && (
                <div className="mx-auto mt-8 max-w-xs text-center">
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-500/10 text-primary-600">
                    <Sparkles size={27} />
                  </div>
                  <h3 className="font-semibold">How can I help with your crops?</h3>
                  <p className="mt-1 text-sm text-ink-muted">
                    Ask me about diseases, symptoms, prevention, or upload a crop image for analysis.
                  </p>
                </div>
              )}

              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`group max-w-bubble rounded-2xl px-3.5 py-3 text-sm ${
                      message.role === 'user'
                        ? 'rounded-br-md bg-primary-600 text-white'
                        : 'rounded-bl-md bg-surface-muted text-ink'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{message.content}</p>

                    {message.role === 'assistant' && message.content && (
                      <Button variant="bare"
                        type="button"
                        onClick={() => void copyMessage(message.content)}
                        ariaLabel="Copy assistant message"
                        title="Copy message"
                        className="mt-2 inline-flex items-center gap-1 text-xs text-ink-muted hover:text-ink"
                      >
                        <Copy size={13} /> Copy
                      </Button>
                    )}
                  </div>
                </div>
              ))}

              {waiting && (
                <div className="flex justify-start" aria-label="AgriBot is thinking">
                  <div className="rounded-2xl rounded-bl-md bg-surface-muted px-4 py-3 text-sm text-ink-muted">
                    <span className="animate-pulse">
                      Analysing image or preparing response…
                    </span>
                  </div>
                </div>
              )}

              {showJump && (
                <Button variant="bare"
                  type="button"
                  onClick={() => {
                    if (scrollRef.current) {
                      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
                    }
                  }}
                  className="sticky bottom-1 left-1/2 mx-auto flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1.5 text-xs shadow"
                >
                  <ChevronDown size={14} /> Jump to latest
                </Button>
              )}
            </div>

            {messages.length === 0 && (
              <div className="flex flex-wrap gap-2 border-t border-line px-4 py-3">
                {suggestions.map((prompt) => (
                  <Button variant="bare"
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="rounded-full border border-line px-3 py-1.5 text-xs text-ink-muted transition hover:border-primary-500 hover:text-primary-600"
                  >
                    {prompt}
                  </Button>
                ))}
              </div>
            )}

            <div className="border-t border-line p-3">
              {selectedImage && previewUrl && (
                <div className="mb-3 flex items-center gap-3 rounded-xl border border-line bg-surface-muted p-2">
                  <img
                    src={previewUrl}
                    alt="Selected crop image preview"
                    width={64}
                    height={64}
                    decoding="async"
                    className="h-16 w-16 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{selectedImage.name}</p>
                    <p className="text-xs text-ink-muted">
                      {(selectedImage.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>
                  <Button variant="bare"
                    type="button"
                    onClick={() => {
                      setSelectedImage(null)
                      setImageError('')
                    }}
                    ariaLabel="Remove selected image"
                    title="Remove image"
                    className="rounded-lg p-2 text-ink-muted hover:bg-surface hover:text-danger-600"
                  >
                    <X size={18} />
                  </Button>
                </div>
              )}

              {imageError && (
                <p className="mb-2 px-1 text-xs text-danger-500" role="alert">
                  {imageError}
                </p>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept={ALLOWED_IMAGE_TYPES.join(',')}
                onChange={handleImageSelection}
                className="hidden"
                aria-label="Choose a crop image"
              />

              <div className="flex items-end gap-2 rounded-xl border border-line bg-surface-muted p-2 focus-within:border-primary-500">
                <Button variant="bare"
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={waiting || streaming}
                  ariaLabel="Upload crop image"
                  title="Upload crop image"
                  className="rounded-lg p-2.5 text-ink-muted transition hover:bg-surface hover:text-primary-600 disabled:opacity-40"
                >
                  <ImagePlus size={19} />
                </Button>

                <textarea
                  ref={inputRef}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value.slice(0, 500))}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault()
                      handleSubmit()
                    }
                  }}
                  maxLength={500}
                  rows={2}
                  placeholder="Ask AgriBot or upload a crop image…"
                  aria-label="Message AgriBot"
                  className="max-h-28 min-h-12 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-ink outline-none placeholder:text-ink-muted"
                />

                {waiting || streaming ? (
                  <Button variant="bare"
                    type="button"
                    onClick={stopStreaming}
                    ariaLabel="Stop response"
                    title="Stop response"
                    className="rounded-lg bg-danger-600 p-2.5 text-white hover:bg-danger-700"
                  >
                    <Square size={17} />
                  </Button>
                ) : (
                  <Button variant="bare"
                    type="button"
                    onClick={handleSubmit}
                    disabled={!canSend}
                    ariaLabel={selectedImage ? 'Analyse image' : 'Send message'}
                    title={selectedImage ? 'Analyse image' : 'Send message'}
                    className="rounded-lg bg-primary-600 p-2.5 text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Send size={17} />
                  </Button>
                )}
              </div>

              <div className="mt-1 flex items-center justify-between px-1">
                <p className="text-2xs text-ink-muted">
                  Enter to send · Shift+Enter for a new line
                </p>
                <span className="text-2xs text-ink-muted">
                  {draft.length}/500
                </span>
              </div>

              <p className="mt-2 text-center text-3xs text-ink-muted">
                AI-generated — may be inaccurate. Verify important advice with an agricultural expert.
              </p>
            </div>
          </section>
        </div>,
        document.body,
      )}
    </>
  )
}
