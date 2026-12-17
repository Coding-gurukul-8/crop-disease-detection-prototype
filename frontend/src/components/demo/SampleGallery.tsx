// "Try a sample" gallery for the Scan page (mock mode only; NewScan imports it behind a build-time flag).
import { useState } from 'react'
import Card from '@/components/ui/Card'
import { DEMO_SAMPLES, loadSampleFile, sampleUrl } from '@/components/demo/samples'
import Button from '@/components/ui/Button'

interface SampleGalleryProps {
  /** Receives the sample as a File, as if picked from disk. The page decides what to do with it. */
  onPick: (file: File) => void
  disabled?: boolean
}

export default function SampleGallery({ onPick, disabled = false }: SampleGalleryProps) {
  const [loading, setLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const pick = async (file: string) => {
    if (disabled || loading) return
    setLoading(file)
    setError(null)
    try {
      onPick(await loadSampleFile(file))
    } catch {
      setError('That sample could not be loaded. Check your connection and try again.')
    } finally {
      setLoading(null)
    }
  }

  return (
    <Card>
      <section aria-labelledby="demo-samples-title">
        <h2 id="demo-samples-title" className="font-semibold text-ink">Try a sample</h2>
        <p className="mt-1 text-xs text-ink-muted">
          One click runs a full scan. These are synthetic illustrations, not real photos: the demo result comes from the file name, not the picture.
        </p>
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {DEMO_SAMPLES.map((sample) => (
            <li key={sample.file}>
              <Button variant="bare"
                type="button"
                disabled={disabled || loading !== null}
                onClick={() => void pick(sample.file)}
                ariaLabel={`Try sample: ${sample.label}. Expected result: ${sample.expected}`}
                className="group flex min-h-11 w-full flex-col overflow-hidden rounded-lg border border-line bg-surface text-left transition hover:border-primary-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:opacity-60"
              >
                <img src={sampleUrl(sample.file)} alt="" loading="lazy" width={400} height={300} className="aspect-photo w-full object-cover" />
                <span className="px-2.5 py-2">
                  <span className="block text-sm font-medium text-ink">{sample.label}</span>
                  <span className="block text-xs text-ink-muted">{sample.expected}</span>
                  <span className="mt-1 block text-xs font-medium text-primary-700 dark:text-primary-300">
                    {loading === sample.file ? 'Loading…' : 'Try a sample'}
                  </span>
                </span>
              </Button>
            </li>
          ))}
        </ul>
        {error && <p role="alert" className="mt-2 text-sm text-danger-600">{error}</p>}
      </section>
    </Card>
  )
}
