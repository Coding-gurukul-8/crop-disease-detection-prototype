import { useState } from 'react'
import { AlertIcon, LeafIcon } from '@/components/icons'
import ConfidenceBar from '@/components/ConfidenceBar'
import Accordion from '@/components/ui/Accordion'
import Card from '@/components/ui/Card'
import type { Prediction } from '@/types'
import { formatDate } from '@/utils/format'
import { isHealthyDisease } from '@/utils/prediction'

function BulletList({ items }: { items: string[] }) {
  if (items.length === 0) return <p className="text-sm text-neutral-600">No information available.</p>
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-700">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

/** Photo, or an illustration + caption when there is none (or it fails to load): never a broken image. */
function PredictionImage({ imageUrl, alt }: { imageUrl: string | null; alt: string }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  if (imageUrl && imageUrl !== failedUrl) {
    return <img src={imageUrl} alt={alt} onError={() => setFailedUrl(imageUrl)} className="aspect-square w-full rounded-lg object-cover" />
  }
  return (
    <div className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-lg bg-neutral-100 text-neutral-500">
      <LeafIcon className="h-16 w-16" />
      <p className="text-sm">No image available</p>
    </div>
  )
}

interface PredictionDetailProps {
  prediction: Prediction
}

/**
 * The one result view, shared by /scan/result/:id and /history/:id. Display only: page-level
 * actions (navigation, print, feedback) live in pages/Result.tsx.
 */
export default function PredictionDetail({ prediction }: PredictionDetailProps) {
  const { crop, disease, confidence, is_confident, image_url, created_at, disease_info } = prediction

  return (
    <div className="space-y-4">
      {/* Keyed strictly off the API's is_confident flag — no threshold is recomputed here. */}
      {!is_confident && (
        <div role="alert" className="flex gap-3 rounded-card border border-warning-500 bg-warning-50 p-4 text-warning-700">
          <AlertIcon className="mt-0.5 h-5 w-5 shrink-0" />
          <p className="text-sm font-medium">
            This result has lower confidence than usual. Consider retaking the photo in better lighting, from a closer angle,
            or consulting an agricultural expert for confirmation.
          </p>
        </div>
      )}

      <Card>
        <div className="grid gap-6 md:grid-cols-[16rem_1fr]">
          <PredictionImage imageUrl={image_url} alt={`${crop} leaf photo`} />
          <div className="min-w-0">
            <p className="text-sm font-medium text-neutral-600">{crop}</p>
            <h1 className="mt-1 break-words text-3xl font-bold">{disease}</h1>
            {isHealthyDisease(disease) && (
              <span className="mt-2 inline-block rounded-full bg-primary-100 px-3 py-1 text-sm font-medium text-primary-800">Healthy plant</span>
            )}
            <div className="mt-4">
              <p className="mb-1 text-sm text-neutral-600">Confidence</p>
              <ConfidenceBar confidence={confidence} trackClassName="w-full max-w-xs" />
            </div>
            <p className="mt-4 text-sm text-neutral-600">Scanned on {formatDate(created_at)}</p>
            <p className="mt-4 text-neutral-700">{disease_info.description}</p>
          </div>
        </div>
      </Card>

      <div className="space-y-3">
        <Accordion title="Symptoms" defaultOpen>
          <BulletList items={disease_info.symptoms} />
        </Accordion>
        <Accordion title="Prevention">
          <BulletList items={disease_info.prevention} />
        </Accordion>
        <Accordion title="Management">
          <BulletList items={disease_info.management} />
        </Accordion>
      </div>
    </div>
  )
}
