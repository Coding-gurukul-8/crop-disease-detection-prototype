import Tooltip from '@/components/ui/Tooltip'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import Analyzing from '@/components/Analyzing'
import DemoTools from '@/components/DemoTools'
import { CheckIcon, UploadIcon } from '@/components/icons'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import ErrorBanner from '@/components/ui/ErrorBanner'
import ErrorState from '@/components/ui/ErrorState'
import { apiPostFormData, USE_MOCK } from '@/services/api'
import type { Prediction } from '@/types'
import { toFormError } from '@/utils/errors'
import { ALLOWED_IMAGE_TYPES, validateImageFile } from '@/utils/fileValidation'
import { formatFileSize } from '@/utils/format'

interface Selection {
  file: File
  previewUrl: string
}

const TIPS = [
  'Take a clear photo of a single leaf',
  'Use natural light',
  'Fill the frame with the leaf',
  'Avoid blurry photos',
]

export default function NewScan() {
  useDocumentTitle('New scan — CropCare')
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [selection, setSelection] = useState<Selection | null>(null)
  const [error, setError] = useState<string | null>(null) // file validation
  const [scanError, setScanError] = useState<string | null>(null) // failed /predict call
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [dragging, setDragging] = useState(false)

  // The object URL currently alive. Every replace/clear revokes it, and so does unmount.
  const urlRef = useRef<string | null>(null)
  const releaseUrl = () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    urlRef.current = null
  }
  useEffect(() => releaseUrl, [])

  // Guards for the in-flight request: a ref blocks double-submits immediately (state lags a render),
  // and `mounted` stops a late response from navigating a user who already left the page.
  const analyzingRef = useRef(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const clear = () => {
    releaseUrl()
    setSelection(null)
    setScanError(null)
  }

  const selectFile = (file: File) => {
    clear()
    const message = validateImageFile(file)
    if (message) {
      setError(message) // invalid: no preview, nothing to upload
      return
    }
    setError(null)
    const previewUrl = URL.createObjectURL(file)
    urlRef.current = previewUrl
    setSelection({ file, previewUrl })
  }

  const analyze = async () => {
    if (!selection || analyzingRef.current) return
    analyzingRef.current = true
    setScanError(null)
    setIsAnalyzing(true)

    const formData = new FormData()
    formData.append('file', selection.file)
    try {
      const prediction = await apiPostFormData<Prediction>('/predict', formData)
      // Hand the result to the page so it renders instantly; Result falls back to a fetch on refresh.
      if (mounted.current) navigate(`/scan/result/${prediction.id}`, { state: { prediction } })
    } catch (caught) {
      if (mounted.current) {
        setScanError(toFormError(caught).message)
        setIsAnalyzing(false)
      }
    } finally {
      analyzingRef.current = false
    }
  }

  const openPicker = () => inputRef.current?.click()

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) selectFile(file)
    event.target.value = '' // lets the same file be picked again after clearing
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    const file = event.dataTransfer.files[0]
    if (file) selectFile(file)
  }

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    // Moving over a child element also fires dragleave; only react when truly leaving the zone.
    if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
    setDragging(false)
  }

  if (isAnalyzing) return <Analyzing />

  return (
    <div>
      <h1 className="text-2xl font-bold">New scan</h1>
      <p className="mt-1 text-ink-muted">Upload a photo of a crop leaf to check it for disease.</p>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {error && <ErrorBanner message={error} />}

          {selection ? (
            <Card>
              <img src={selection.previewUrl} alt="Selected leaf preview" className="mx-auto max-h-96 w-full rounded-lg object-contain" />
              <p className="mt-3 break-all text-sm text-ink-muted">
                {selection.file.name} · {formatFileSize(selection.file.size)}
              </p>
              {scanError ? (
                <ErrorState message={scanError} onRetry={() => void analyze()}>
                  <Button variant="ghost" onClick={clear}>
                    Start over
                  </Button>
                </ErrorState>
              ) : (
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <Button variant="secondary" onClick={clear}>
                    Choose a different photo
                  </Button>
                  <Button onClick={() => void analyze()}>Analyze</Button>
                </div>
              )}
            </Card>
          ) : (
            // Drag/drop target. Clicks (including the keyboard-activated button inside) open the picker.
            <div
              onClick={openPicker}
              onDragEnter={(event) => {
                event.preventDefault()
                setDragging(true)
              }}
              onDragOver={(event) => {
                event.preventDefault()
                setDragging(true)
              }}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`flex cursor-pointer flex-col items-center rounded-card border-2 border-dashed px-4 py-12 text-center transition-colors ${dragging ? 'border-primary-600 bg-primary-50 dark:bg-primary-500/15' : 'border-line-strong bg-surface hover:border-primary-400'}`}
            >
              <UploadIcon className="h-10 w-10 text-primary-600 dark:text-primary-300" />
              <p className="mt-3 hidden text-base font-medium text-ink md:block">
                Drag and drop a leaf photo here, or click to browse
              </p>
              <p className="mt-1 text-sm text-ink-muted">JPEG, PNG or WEBP</p>
              <div className="mt-5 w-full sm:w-auto">
                <Button size="lg" fullWidth>
                  Choose a photo
                </Button>
              </div>
            </div>
          )}

          <input ref={inputRef} type="file" name="file" accept={ALLOWED_IMAGE_TYPES.join(',')} onChange={handleInputChange} className="hidden" />

          <div>
            <Tooltip content="Camera capture coming soon" focusable>
              <Button variant="secondary" disabled>
                Open Camera
              </Button>
            </Tooltip>
          </div>
        </div>

        <Card className="h-fit">
          <h2 className="text-lg font-semibold">Tips for a good photo</h2>
          <ul className="mt-3 space-y-2">
            {TIPS.map((tip) => (
              <li key={tip} className="flex items-start gap-2 text-sm text-ink-muted">
                <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary-600 dark:text-primary-300" />
                {tip}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {USE_MOCK && (
        <div className="mt-6">
          <DemoTools />
        </div>
      )}
    </div>
  )
}
