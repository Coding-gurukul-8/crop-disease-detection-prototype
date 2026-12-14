import { lazy, Suspense } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { useNavigationType } from 'react-router-dom'
import { AlertIcon } from '@/components/icons'
const HeatmapOverlay = lazy(() => import('@/components/result/HeatmapOverlay'))
import TreatmentPlanner from '@/components/result/TreatmentPlanner'
import RadialGauge from '@/components/RadialGauge'
import SeverityMeter from '@/components/SeverityMeter'
import Accordion from '@/components/ui/Accordion'
import Card from '@/components/ui/Card'
import type { Prediction } from '@/types'
import { formatDate, formatPercent } from '@/utils/format'
import { isHealthyDisease } from '@/utils/prediction'
import { CheckCircle2, Sparkles } from 'lucide-react'

function BulletList({ items }: { items: string[] }) {
  if (items.length === 0) return <p className="text-sm text-ink-muted">No information available.</p>
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm text-ink-muted">
      {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
  )
}

interface PredictionDetailProps {
  prediction: Prediction
}

export default function PredictionDetail({ prediction }: PredictionDetailProps) {
  const navigationType = useNavigationType()
  const prefersReducedMotion = useReducedMotion()
  const shouldAnimate = navigationType !== 'POP' && !prefersReducedMotion

  const {
    crop, disease, confidence, is_confident, image_url,
    created_at, disease_info, severity, alternatives = [],
  } = prediction
  const healthy = isHealthyDisease(disease)

  const reveal = (delay: number) => ({
    initial: shouldAnimate ? { opacity: 0, y: 14 } : false,
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.45, delay: shouldAnimate ? delay : 0 },
  })

  return (
    <div className="space-y-5">
      {!is_confident && (
        <div role="alert" className="flex gap-3 rounded-card border border-warning-500 bg-warning-50 dark:bg-warning-500/15 p-4 text-warning-700 dark:text-warning-500">
          <AlertIcon className="mt-0.5 h-5 w-5 shrink-0" />
          <p className="text-sm font-medium">
            This result has lower confidence than usual. Consider retaking the photo in better lighting, from a closer angle,
            or consulting an agricultural expert for confirmation.
          </p>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <motion.div {...reveal(0)} className="lg:sticky lg:top-24">
          <Card className="space-y-3">
            <Suspense
              fallback={
                <div className="h-64 animate-pulse rounded-xl bg-surface-muted" />
              }
            >
              <HeatmapOverlay imageUrl={image_url} predictionId={prediction.id} />
            </Suspense>
            <p className="text-center text-xs text-ink-muted">Scroll or pinch to zoom Â· Double-click to zoom</p>
          </Card>
        </motion.div>

        <motion.div {...reveal(0.18)} className="min-w-0 space-y-5">
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary-100 px-3 py-1 text-xs font-semibold text-primary-800 dark:bg-primary-500/20 dark:text-primary-200">
                {crop}
              </span>
              {healthy && (
                <span className="flex items-center gap-1 rounded-full bg-success-50 px-3 py-1 text-xs font-semibold text-success-700 dark:bg-success-500/10">
                  <CheckCircle2 size={14} /> Healthy plant
                </span>
              )}
            </div>

            <div>
              <h1 className="break-words text-3xl font-bold tracking-tight">{disease}</h1>
              <p className="mt-2 text-sm text-ink-muted">Scanned on {formatDate(created_at)}</p>
            </div>

            {healthy ? (
              <div className="relative overflow-hidden rounded-xl bg-success-50 p-4 dark:bg-success-500/10">
                <Sparkles className="absolute right-4 top-4 h-5 w-5 text-success-600 motion-safe:animate-pulse" />
                <div className="flex items-center gap-3">
                  <span className="text-4xl" aria-hidden="true">??</span>
                  <div>
                    <p className="font-semibold text-success-700 dark:text-success-300">Your plant looks healthy!</p>
                    <p className="text-sm text-ink-muted">No disease detected in this scan.</p>
                  </div>
                </div>
              </div>
            ) : (
              <SeverityMeter severity={severity} />
            )}

            <motion.div {...reveal(0.32)} className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
              <div className="min-w-0 flex-1">
                <p className="mb-1 text-sm font-semibold">Detection confidence</p>
                <p className="text-sm text-ink-muted">{formatPercent(confidence)} confidence for this prediction.</p>
              </div>
              <RadialGauge confidence={confidence} animate={shouldAnimate} />
            </motion.div>

            <p className="text-sm leading-relaxed text-ink-muted">{disease_info.description}</p>
          </Card>

          {alternatives.length > 0 && (
            <Card className="space-y-4">
              <div>
                <h2 className="font-semibold">Other possibilities</h2>
                <p className="mt-1 text-sm text-ink-muted">Consider these if symptoms do not match.</p>
              </div>
              <div className="space-y-3">
                {alternatives.map((alternative) => (
                  <div key={alternative.disease} className="space-y-1">
                    <div className="flex justify-between gap-3 text-sm">
                      <span className="font-medium">{alternative.disease}</span>
                      <span className="shrink-0 text-ink-muted">{formatPercent(alternative.confidence)}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-surface-muted">
                      <div className="h-full rounded-full bg-primary-600" style={{ width: `${Math.max(0, Math.min(100, alternative.confidence * 100))}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </motion.div>
      </div>

      <motion.div {...reveal(0.38)} className="space-y-3">
        <Accordion title="Symptoms" defaultOpen>
          <BulletList items={disease_info.symptoms} />
        </Accordion>
        <Accordion title="Prevention">
          <BulletList items={disease_info.prevention} />
        </Accordion>
        <Accordion title="Management">
          <BulletList items={disease_info.management} />
        </Accordion>
        <TreatmentPlanner prediction={prediction} />
      </motion.div>
    </div>
  )
}



