import { formatPercent } from '@/utils/format'

interface ConfidenceBarProps {
  /** 0.0–1.0 fraction (the only place it becomes a percentage is formatPercent). */
  confidence: number
  /** Tailwind width class for the bar track. */
  trackClassName?: string
}

/**
 * Colour thresholds (presentational only):
 *   >= 0.85        primary-600  (high)
 *   0.70 – < 0.85  warning-500  (medium)
 *   <  0.70        danger-500   (low)
 * 0.70 mirrors the mock model's threshold, but the real `is_confident` flag from the API always
 * wins for logic (badges, wording). Never derive behaviour from this colour.
 */
function barColor(confidence: number): string {
  if (confidence >= 0.85) return 'bg-primary-600'
  if (confidence >= 0.7) return 'bg-warning-500'
  return 'bg-danger-500'
}

export default function ConfidenceBar({ confidence, trackClassName = 'w-24' }: ConfidenceBarProps) {
  const fraction = Math.min(1, Math.max(0, confidence))
  const label = formatPercent(fraction)
  return (
    <div className="flex items-center gap-2">
      <div
        role="progressbar"
        aria-label="Confidence"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(fraction * 100)}
        className={`h-2 overflow-hidden rounded-full bg-line ${trackClassName}`}
      >
        <div className={`h-full rounded-full ${barColor(fraction)}`} style={{ width: label }} />
      </div>
      <span className="w-10 text-sm font-medium text-ink-muted">{label}</span>
    </div>
  )
}
