import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/store/authStore'
import { enqueueOfflineScans } from '@/services/offlineScanQueue'
import { useScanUiStore } from '@/store/scanUiStore'
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CheckIcon, UploadIcon } from '@/components/icons'
import DemoTools from '@/components/DemoTools'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Select from '@/components/ui/Select'

import ErrorBanner from '@/components/ui/ErrorBanner'
const ImageEditor = lazy(() => import('@/components/scan/ImageEditor'))
// Demo-only gallery. The literal comparison lets the bundler drop this import when mock mode is off.
const SampleGallery = import.meta.env.VITE_USE_MOCK === 'true'
  ? lazy(() => import('@/components/demo/SampleGallery'))
  : null
import QualityMeter from '@/components/scan/QualityMeter'
import ScanOverlay, { type ScanStage } from '@/components/scan/ScanOverlay'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { apiPostFormData, fetchDiseases, fetchFields, USE_MOCK } from '@/services/api'
import type { CropField, Disease, Prediction } from '@/types'
import { toFormError } from '@/utils/errors'
import { ALLOWED_IMAGE_TYPES, validateImageFile } from '@/utils/fileValidation'
import { formatFileSize } from '@/utils/format'
import { checkImageQuality, type ImageQuality } from '@/utils/imageQuality'

type Step = 1 | 2 | 3
type Status = 'queued' | 'analyzing' | 'done' | 'failed'

interface QueueItem {
  id: string
  file: File
  originalFile: File
  previewUrl: string
  status: Status
  prediction?: Prediction
  error?: string
}

const TIPS = ['tips.singleLeaf', 'tips.naturalLight', 'tips.fillFrame', 'tips.avoidBlur']

const SCAN_FACTS = ['facts.one', 'facts.two', 'facts.three', 'facts.four', 'facts.five', 'facts.six']

export default function NewScan() {
  const { t } = useTranslation('scan')
  const user = useAuthStore((state) => state.user)
  const [offlineSaved, setOfflineSaved] = useState('')
  const offlineSaving = useRef(false)
  useDocumentTitle(`${t('newScan.title')} — CropCare`)

  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const requestedFieldId = searchParams.get('field')
  const inputRef = useRef<HTMLInputElement>(null)
  const urlMap = useRef(new Set<string>())
  const mounted = useRef(true)
  const running = useRef(false)
  const abortController = useRef<AbortController | null>(null)
  const startedAt = useRef<number | null>(null)

  const [step, setStep] = useState<Step>(1)
  const [items, setItems] = useState<QueueItem[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [batchMode, setBatchMode] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cropHint, setCropHint] = useState('')
  const [fields, setFields] = useState<CropField[]>([])
  const [fieldId, setFieldId] = useState(requestedFieldId ?? '')
  const [diseases, setDiseases] = useState<Disease[]>([])
  const [quality, setQuality] = useState<ImageQuality | null>(null)
  const [qualityLoading, setQualityLoading] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const setGlobalAnalyzing = useScanUiStore((state) => state.setIsAnalyzing)
  const setAnalyzing = (value: boolean) => {
    setIsAnalyzing(value)
    setGlobalAnalyzing(value)
  }
  const [summaryVisible, setSummaryVisible] = useState(false)

  const [scanStage, setScanStage] = useState<ScanStage>('uploading')
  const [elapsedMs, setElapsedMs] = useState(0)
  const [factIndex, setFactIndex] = useState(0)

  const active = items.find((item) => item.id === activeId) ?? null
  const crops = [...new Set(diseases.map((disease) => disease.crop))]

  const makeItem = useCallback((file: File): QueueItem => {
    const previewUrl = URL.createObjectURL(file)
    urlMap.current.add(previewUrl)

    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      file,
      originalFile: file,
      previewUrl,
      status: 'queued',
    }
  }, [])

  const revoke = useCallback((url: string) => {
    if (urlMap.current.has(url)) {
      URL.revokeObjectURL(url)
      urlMap.current.delete(url)
    }
  }, [])

  useEffect(() => {
    mounted.current = true

    fetchDiseases()
      .then((data) => {
        if (mounted.current) setDiseases(data)
      })
      .catch(() => {
        if (mounted.current) setDiseases([])
      })

    return () => {
      mounted.current = false
      abortController.current?.abort()

      urlMap.current.forEach((url) => URL.revokeObjectURL(url))
      urlMap.current.clear()
    }
  }, [])

  useEffect(() => {
    if (!active) {
      setQuality(null)
      return
    }

    let cancelled = false

    setQuality(null)
    setQualityLoading(true)

    checkImageQuality(active.file)
      .then((result) => {
        if (!cancelled) setQuality(result)
      })
      .catch(() => {
        if (!cancelled) setQuality(null)
      })
      .finally(() => {
        if (!cancelled) setQualityLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [active?.file])

  // Keep the elapsed timer based on the actual request start time.
  useEffect(() => {
    if (!isAnalyzing) return

    const timer = window.setInterval(() => {
      if (startedAt.current !== null) {
        const elapsed = Date.now() - startedAt.current
        setElapsedMs(elapsed)

        // The real backend currently does not report internal model stages.
        // These are illustrative stages in real-backend mode.
        if (!USE_MOCK) {
          if (elapsed < 1200) {
            setScanStage('uploading')
          } else if (elapsed < 3000) {
            setScanStage('preprocessing')
          } else if (elapsed < 5500) {
            setScanStage('running-model')
          } else {
            setScanStage('preparing-recommendations')
          }
        }
      }
    }, 200)

    return () => window.clearInterval(timer)
  }, [isAnalyzing])

  // Rotate the educational facts every four seconds.
  useEffect(() => {
    if (!isAnalyzing) return

    const timer = window.setInterval(() => {
      setFactIndex((current) => (current + 1) % SCAN_FACTS.length)
    }, 4000)

    return () => window.clearInterval(timer)
  }, [isAnalyzing])

  const addFiles = (files: FileList | File[]) => {
    const incoming = Array.from(files)
    if (!incoming.length) return

    setError(null)

    const valid: File[] = []

    for (const file of incoming) {
      const message = validateImageFile(file)

      if (message) {
        setError(`${file.name}: ${message}`)
        continue
      }

      valid.push(file)
    }

    setItems((current) => {
      const available = Math.max(0, 5 - current.length)
      const accepted = valid.slice(0, available).map(makeItem)

      if (valid.length > available) {
        setError(
          t("newScan.limitWarning", { count: valid.length - available }),
        )
      }

      const next = [...current, ...accepted]

      if (!activeId && next.length) {
        setActiveId(next[0]!.id)
      }

      if (next.length > 1) {
        setBatchMode(true)
      }

      return next
    })
  }

  // Demo: "Try a sample" replaces the queue with one sample file and, when online, starts the scan.
  const [autoRun, setAutoRun] = useState(false)
  const trySample = (file: File) => {
    if (running.current) return
    items.forEach((item) => revoke(item.previewUrl))
    const item = makeItem(file)
    setItems([item])
    setActiveId(item.id)
    setBatchMode(false)
    setError(null)
    setOfflineSaved('')
    setStep(2)
    setAutoRun(navigator.onLine)
  }

  useEffect(() => {
    if (!autoRun || !active || running.current) return
    setAutoRun(false)
    void analyzeSingle()
  }, [autoRun, active])

  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      addFiles(event.target.files)
    }

    event.target.value = ''
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    addFiles(event.dataTransfer.files)
  }

  const removeItem = (id: string) => {
    setItems((current) => {
      const removed = current.find((item) => item.id === id)

      if (removed) {
        revoke(removed.previewUrl)
      }

      const next = current.filter((item) => item.id !== id)

      if (activeId === id) {
        setActiveId(next[0]?.id ?? null)
      }

      if (next.length <= 1) {
        setBatchMode(false)
      }

      return next
    })
  }

  const updateEditedFile = (file: File) => {
    if (!active) return

    const previewUrl = URL.createObjectURL(file)
    urlMap.current.add(previewUrl)

    setItems((current) =>
      current.map((item) => {
        if (item.id !== active.id) return item

        revoke(item.previewUrl)

        return {
          ...item,
          file,
          previewUrl,
          status: 'queued',
          prediction: undefined,
          error: undefined,
        }
      }),
    )
  }

  useEffect(() => {
    let active = true

    fetchFields()
      .then((data) => {
        if (!active) return
        setFields(data)

        if (requestedFieldId && data.some((field) => String(field.id) === requestedFieldId)) {
          setFieldId(requestedFieldId)
        } else if (requestedFieldId) {
          setFieldId('')
        }
      })
      .catch(() => {
        if (active) setFields([])
      })

    return () => {
      active = false
    }
  }, [requestedFieldId])
  // All scan requests receive the same cancellation and progress options.
  const submitOne = async (
    item: QueueItem,
    signal: AbortSignal,
  ): Promise<Prediction> => {
    const formData = new FormData()

    formData.append('file', item.file)

    if (cropHint) {
      formData.append('crop_hint', cropHint)
    }

    if (fieldId) {
      formData.append('field_id', fieldId)
    }

    return apiPostFormData<Prediction>('/predict', formData, {
      signal,
      onProgress: (stage) => {
        if (!signal.aborted && mounted.current) {
          setScanStage(stage)
        }
      },
    })
  }

  const saveOfflineScans = async () => {
    if (offlineSaving.current) return

    if (!user) {
      setError('Please sign in again before saving an offline scan.')
      return
    }

    const selected = batchMode || items.length > 1
      ? items.filter((item) => item.status === 'queued')
      : active
        ? [active]
        : []

    if (!selected.length) {
      setError('There are no scans waiting to be saved.')
      return
    }

    offlineSaving.current = true

    try {
      await enqueueOfflineScans(
        String(user.id),
        selected.map((item) => ({
          file: item.file,
          cropHint,
          fieldId,
        })),
      )

      const savedIds = new Set(selected.map((item) => item.id))

      selected.forEach((item) => revoke(item.previewUrl))

      const remaining = items.filter((item) => !savedIds.has(item.id))

      setItems(remaining)
      setActiveId(remaining[0]?.id ?? null)
      setBatchMode(remaining.length > 1)
      setStep(1)

      setOfflineSaved(
        `Saved ${selected.length} scan(s) — will analyze when you're back online.`,
      )
      setError(null)
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Could not save scans for offline analysis.',
      )
    } finally {
      offlineSaving.current = false
    }
  }
  const analyzeSingle = async () => {
    if (!active || running.current) return

    running.current = true

    const controller = new AbortController()
    abortController.current = controller
    startedAt.current = Date.now()

    setElapsedMs(0)
    setScanStage('uploading')
    setFactIndex(0)
    setStep(3)
    setAnalyzing(true)
    setError(null)

    try {
      const prediction = await submitOne(active, controller.signal)

      if (
        mounted.current &&
        !controller.signal.aborted
      ) {
        navigate(`/scan/result/${prediction.id}`, {
          state: { prediction },
        })
      } else if (mounted.current) {
        setStep(2)
      }
    } catch (caught) {
      if (mounted.current) {
        if (!controller.signal.aborted) {
          setError(toFormError(caught).message)
        }

        setStep(2)
      }
    } finally {
      if (abortController.current === controller) {
        abortController.current = null
      }

      startedAt.current = null
      running.current = false

      if (mounted.current) {
        setAnalyzing(false)
        setElapsedMs(0)
      }
    }
  }

  const analyzeBatch = async (retryOnly = false) => {
    if (running.current) return

    running.current = true

    setStep(3)
    setAnalyzing(true)
    setSummaryVisible(false)
    setError(null)

    const work = items.filter((item) =>
      retryOnly
        ? item.status === 'failed'
        : item.status === 'queued',
    )

    for (const item of work) {
      if (!mounted.current) break

      const controller = new AbortController()

      abortController.current = controller
      startedAt.current = Date.now()

      setElapsedMs(0)
      setScanStage('uploading')
      setFactIndex(0)

      setItems((current) =>
        current.map((entry) =>
          entry.id === item.id
            ? {
                ...entry,
                status: 'analyzing',
                error: undefined,
              }
            : entry,
        ),
      )

      try {
        const prediction = await submitOne(item, controller.signal)

        if (!mounted.current) break

        if (controller.signal.aborted) {
          setItems((current) =>
            current.map((entry) =>
              entry.id === item.id
                ? { ...entry, status: 'queued' }
                : entry,
            ),
          )

          break
        }

        setItems((current) =>
          current.map((entry) =>
            entry.id === item.id
              ? {
                  ...entry,
                  status: 'done',
                  prediction,
                  error: undefined,
                }
              : entry,
          ),
        )
      } catch (caught) {
        if (!mounted.current) break

        if (controller.signal.aborted) {
          // The interrupted image is requeued, not marked as failed.
          // Later images remain queued because the loop stops here.
          setItems((current) =>
            current.map((entry) =>
              entry.id === item.id
                ? {
                    ...entry,
                    status: 'queued',
                    error: undefined,
                  }
                : entry,
            ),
          )

          break
        }

        setItems((current) =>
          current.map((entry) =>
            entry.id === item.id
              ? {
                  ...entry,
                  status: 'failed',
                  error: toFormError(caught).message,
                }
              : entry,
          ),
        )
      } finally {
        if (abortController.current === controller) {
          abortController.current = null
        }

        startedAt.current = null
      }
    }

    if (mounted.current) {
      setAnalyzing(false)
      setElapsedMs(0)
      setSummaryVisible(true)
    }

    running.current = false
  }

  const cancelAnalysis = () => {
    abortController.current?.abort()
  }

  const clearAll = () => {
    items.forEach((item) => revoke(item.previewUrl))

    setItems([])
    setActiveId(null)
    setBatchMode(false)
    setStep(1)
    setError(null)
    setSummaryVisible(false)
    setElapsedMs(0)
  }

  const stepNames = [t('newScan.steps.choose'), t('newScan.steps.review'), t('newScan.steps.analyze')]

  return (
    <div className="pb-24 lg:pb-4">
      <h1 className="text-2xl font-bold text-ink">
        {t("newScan.title")}
      </h1>

      <p className="mt-1 text-ink-muted">
        {t("newScan.subtitle")}
      </p>

      {offlineSaved && (
        <p role="status" className="mt-3 rounded-lg border border-primary-300 bg-primary-50 p-3 text-sm text-primary-900 dark:border-primary-800 dark:bg-primary-950/30 dark:text-primary-100">
          {offlineSaved}
        </p>
      )}

      <div
        className="mt-6 grid grid-cols-3 gap-2"
        aria-label="Scan progress"
      >
        {stepNames.map((name, index) => {
          const number = index + 1

          return (
            <div
              key={name}
              className={`rounded-xl border p-3 text-center transition-colors ${
                step === number
                  ? 'border-primary-500 bg-primary-50 text-primary-800 dark:bg-primary-900/20 dark:text-primary-200'
                  : step > number
                    ? 'border-primary-300 bg-primary-50 text-primary-800 dark:bg-primary-900/20 dark:text-primary-200'
                    : 'border-line bg-surface text-ink-muted'
              }`}
            >
              <span className="block text-xs font-semibold">
                STEP {number}
              </span>

              <span className="text-sm font-semibold">
                {name}
              </span>
            </div>
          )
        })}
      </div>

      {error && (
        <div className="mt-4">
          <ErrorBanner message={error} />
        </div>
      )}

      {step === 1 && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div
              onClick={() => inputRef.current?.click()}
              onDragEnter={(event) => {
                event.preventDefault()
                setDragging(true)
              }}
              onDragOver={(event) => {
                event.preventDefault()
                setDragging(true)
              }}
              onDragLeave={(event) => {
                if (
                  event.relatedTarget instanceof Node &&
                  event.currentTarget.contains(event.relatedTarget)
                ) {
                  return
                }

                setDragging(false)
              }}
              onDrop={handleDrop}
              className={`flex min-h-64 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-12 text-center transition-colors ${
                dragging
                  ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/20'
                  : 'border-line-strong bg-surface hover:border-primary-400'
              }`}
            >
              <UploadIcon className="h-10 w-10 text-primary-600 dark:text-primary-300" />

              <p className="mt-3 text-base font-medium text-ink">
                {t("newScan.upload.drop")}
              </p>

              <p className="mt-1 text-sm text-ink-muted">
                {t("newScan.upload.formats")}
              </p>

              <div className="mt-5 w-full sm:w-auto">
                <Button size="lg" fullWidth>
                  Choose photo(s)
                </Button>
              </div>
            </div>

            <input
              ref={inputRef}
              type="file"
              name="file"
              multiple
              accept={ALLOWED_IMAGE_TYPES.join(',')}
              onChange={handleInput}
              className="hidden"
            />

            {SampleGallery && (
              <Suspense fallback={null}>
                <SampleGallery onPick={trySample} disabled={isAnalyzing} />
              </Suspense>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm text-ink-muted">
                {t("newScan.camera.title")}
              </span>

              <Button variant="secondary" disabled>
                Coming soon
              </Button>

              <span className="text-xs text-ink-muted">
                {t("newScan.camera.disabled")}
              </span>
            </div>

            <Card>
              <h2 className="font-semibold text-ink">
                {t("newScan.field.title")}
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                {t("newScan.field.description")}
              </p>
              <div className="mt-3">
                <Select
                  label={t("newScan.field.select")}
                  value={fieldId}
                  onChange={setFieldId}
                  placeholder={t("newScan.field.none")}
                  clearable
                  options={fields.map((field) => ({
                    value: String(field.id),
                    label: `${field.name} · ${field.crop}`,
                  }))}
                />
              </div>
            </Card>
            {crops.length > 0 && (
              <Card>
                <h2 className="font-semibold text-ink">
                  {t("newScan.cropHint.title")}
                </h2>

                <p className="mt-1 text-xs text-ink-muted">
                  {t("newScan.cropHint.description")}
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant={cropHint === '' ? 'primary' : 'secondary'}
                    onClick={() => setCropHint('')}
                  >
                    No hint
                  </Button>

                  {crops.map((crop) => (
                    <Button
                      key={crop}
                      size="sm"
                      variant={cropHint === crop ? 'primary' : 'secondary'}
                      onClick={() => setCropHint(crop)}
                    >
                      {crop}
                    </Button>
                  ))}
                </div>
              </Card>
            )}
          </div>

          <Card className="h-fit">
            <h2 className="text-lg font-semibold">
              {t("newScan.tipsTitle")}
            </h2>

            <ul className="mt-3 space-y-3">
              {TIPS.map((tip) => (
                <li
                  key={t(tip)}
                  className="flex items-start gap-2 text-sm text-ink-muted"
                >
                  <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary-600 dark:text-primary-300" />
                  {t(tip)}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      {step === 2 && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {items.length > 1 && (
              <Card>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-semibold text-ink">
                    {t("newScan.batch.queue", { count: items.length })}
                  </h2>

                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => inputRef.current?.click()}
                  >
                    Add more
                  </Button>
                </div>

                <div className="mt-3 space-y-3">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className={`flex min-w-0 items-center gap-3 rounded-xl border p-2 ${
                        activeId === item.id
                          ? 'border-primary-500'
                          : 'border-line'
                      }`}
                    >
                      <Button variant="bare"
                        type="button"
                        onClick={() => setActiveId(item.id)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <img
                          src={item.previewUrl}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          width={56}
                          height={56}
                          className="h-14 w-14 shrink-0 rounded-lg object-cover"
                        />

                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-ink">
                            {item.file.name}
                          </span>

                          <span className="block text-xs text-ink-muted">
                            {formatFileSize(item.file.size)}
                          </span>

                          <span className="block text-xs text-ink-muted">
                            {t(`newScan.status.${item.status}`)}
                          </span>
                        </span>
                      </Button>

                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => removeItem(item.id)}
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {active ? (
              <Card>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold text-ink">
                    {t("newScan.reviewPhoto")}
                  </h2>

                  <span className="text-xs text-ink-muted">
                    {active.file.name}
                  </span>
                </div>

                <img
                  src={active.previewUrl}
                  alt={t("newScan.selectedPreview")}
                  className="mx-auto mt-4 max-h-80 w-full rounded-lg object-contain"
                />

                <p className="mt-3 break-all text-sm text-ink-muted">
                  {active.file.name} · {formatFileSize(active.file.size)}
                </p>

                <div className="mt-4">
                  <Suspense fallback={<div className="mt-4 h-16 animate-pulse rounded-lg bg-surface-muted" />}>
                  <ImageEditor
                    key={active.id}
                    file={active.file}
                    originalFile={active.originalFile}
                    onApply={updateEditedFile}
                  />
                  </Suspense>
                </div>

                <div className="mt-4">
                  <QualityMeter
                    quality={qualityLoading ? null : quality}
                  />
                </div>
              </Card>
            ) : (
              <Card>
                <p className="text-sm text-ink-muted">
                  {t("newScan.chooseImage")}
                </p>
              </Card>
            )}
          </div>

          <Card className="h-fit">
            <h2 className="font-semibold text-ink">
              {t("newScan.beforeAnalyzing")}
            </h2>

            <ul className="mt-3 space-y-2 text-sm text-ink-muted">
              <li>• {t("newScan.checklist.review")}</li>
              <li>• {t("newScan.checklist.edit")}</li>
              <li>• {t("newScan.checklist.quality")}</li>
              <li>• {t("newScan.checklist.jpeg")}</li>
            </ul>

            {batchMode && (
              <p className="mt-4 text-sm text-ink-muted">
                {t("newScan.batch.sequential")}
              </p>
            )}
          </Card>
        </div>
      )}

      {step === 3 && batchMode && (
        <div className="mt-6 space-y-4">
          <Card>
            <h2 className="font-semibold text-ink">
              {t("newScan.batch.processing")}
            </h2>

            <p className="mt-1 text-sm text-ink-muted">
              {t("newScan.batch.processingDescription")}
            </p>

            <div className="mt-4 space-y-3">
              {items.map((item, index) => (
                <div
                  key={item.id}
                  className="flex min-w-0 items-center gap-3 rounded-xl border border-line p-3"
                >
                  <img
                    src={item.previewUrl}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-lg object-cover"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">
                      {index + 1}. {item.file.name}
                    </p>

                    <p className="text-xs text-ink-muted">
                      {item.status === 'analyzing'
                        ? t('newScan.status.analyzing')
                        : t(`newScan.status.${item.status}`)}
                    </p>

                    {item.error && (
                      <p className="mt-1 text-xs text-danger-600">
                        {item.error}
                      </p>
                    )}
                  </div>

                  <span className="text-xs font-semibold text-ink-muted">
                    {item.status === 'done'
                      ? '✓'
                      : item.status === 'failed'
                        ? '!'
                        : '•'}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          {summaryVisible && (
            <Card>
              <h2 className="text-lg font-semibold text-ink">
                {t("newScan.batch.summary")}
              </h2>

              <p className="mt-1 text-sm text-ink-muted">
                {t("newScan.batch.completed", { count: items.filter((item) => item.status === 'done').length })}
                {' · '}
                {t('newScan.batch.failed', { count: items.filter((item) => item.status === 'failed').length })}
                {' · '}
                {t('newScan.batch.queued', { count: items.filter((item) => item.status === 'queued').length })}
              </p>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-table-sm text-left text-sm">
                  <thead>
                    <tr className="border-b border-line text-ink-muted">
                      <th className="py-2 pr-3">{t("newScan.batch.image")}</th>
                      <th className="py-2 pr-3">{t("newScan.batch.status")}</th>
                      <th className="py-2 pr-3">{t("newScan.batch.result")}</th>
                    </tr>
                  </thead>

                  <tbody>
                    {items.map((item) => (
                      <tr
                        key={item.id}
                        className="border-b border-line"
                      >
                        <td className="max-w-48 truncate py-3 pr-3">
                          {item.file.name}
                        </td>

                        <td className="py-3 pr-3">
                          {t(`newScan.status.${item.status}`)}
                        </td>

                        <td className="py-3 pr-3">
                          {item.prediction ? (
                            <Link
                              className="font-medium text-primary-700 underline dark:text-primary-300"
                              to={`/scan/result/${item.prediction.id}`}
                            >
                              View result
                            </Link>
                          ) : item.status === 'failed' ? (
                            t('newScan.batch.notAvailable')
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {items.some((item) => item.status === 'failed') && (
                  <Button onClick={() => void analyzeBatch(true)}>
                    Retry failed images
                  </Button>
                )}

                {items.some((item) => item.status === 'queued') && (
                  <Button
                    variant="secondary"
                    onClick={() => void analyzeBatch(false)}
                  >
                    Continue queued images
                  </Button>
                )}

                <Button
                  variant="secondary"
                  onClick={clearAll}
                >
                  Start new scan
                </Button>
              </div>
            </Card>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ALLOWED_IMAGE_TYPES.join(',')}
        onChange={handleInput}
        className="hidden"
      />

      <div className="fixed inset-x-0 bottom-0 z-bar border-t border-line bg-surface/95 p-3 backdrop-blur lg:static lg:mt-6 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <Button
            variant="secondary"
            disabled={step === 1 || isAnalyzing}
            onClick={() =>
              setStep((current) => current === 3 ? 2 : 1)
            }
          >
            Back
          </Button>

          {step === 1 && (
            <Button
              disabled={!items.length}
              onClick={() => setStep(2)}
            >
              {t("newScan.review", { count: items.length })}
            </Button>
          )}

          {step === 2 && (
            <Button
              disabled={!active || isAnalyzing}
              onClick={() => {
                if (!navigator.onLine) {
                  void saveOfflineScans()
                  return
                }

                setOfflineSaved('')

                if (batchMode || items.length > 1) {
                  void analyzeBatch()
                } else {
                  void analyzeSingle()
                }
              }}
            >
              {batchMode || items.length > 1
                ? t('newScan.analyzeBatch')
                : t('newScan.analyze')}
            </Button>
          )}

          {step === 3 && summaryVisible && (
            <Button
              variant="secondary"
              onClick={clearAll}
            >
              Done
            </Button>
          )}

          {step === 3 && isAnalyzing && (
            <span className="text-sm text-ink-muted">
              {t("newScan.processing")}
            </span>
          )}
        </div>
      </div>

      {USE_MOCK && (
        <div className="mt-6">
          <DemoTools />
        </div>
      )}

      {isAnalyzing && (
        <ScanOverlay
          imageUrl={
            items.find((item) => item.status === 'analyzing')?.previewUrl
            ?? active?.previewUrl
            ?? ''
          }
          stage={scanStage}
          elapsedMs={elapsedMs}
          fact={t(SCAN_FACTS[factIndex] ?? SCAN_FACTS[0]!)}
          onCancel={cancelAnalysis}
        />
      )}
    </div>
  )
}




