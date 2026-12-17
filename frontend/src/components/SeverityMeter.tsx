import type { PredictionSeverity } from '@/types'
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react'

interface SeverityMeterProps {
  severity?: PredictionSeverity
}

const levels = [
  { key: 'low', label: 'Low', description: 'Minor symptoms detected.', icon: Info },
  { key: 'moderate', label: 'Moderate', description: 'Symptoms need attention.', icon: AlertCircle },
  { key: 'high', label: 'High', description: 'Significant symptoms detected.', icon: AlertTriangle },
  { key: 'severe', label: 'Severe', description: 'Prompt expert assessment is recommended.', icon: AlertTriangle },
] as const

export default function SeverityMeter({ severity = 'none' }: SeverityMeterProps) {
  if (severity === 'none') {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-success-50 p-3 text-sm dark:bg-success-500/10">
        <CheckCircle2 className="h-6 w-6 shrink-0 text-success-600" />
        <div>
          <p className="font-semibold">No disease severity detected</p>
          <p className="text-ink-muted">The plant is classified as healthy.</p>
        </div>
      </div>
    )
  }

  const activeIndex = levels.findIndex((level) => level.key === severity)
  const active = levels[activeIndex] ?? levels[0]
  const Icon = active.icon

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">Disease severity</span>
        <span className="flex items-center gap-1 text-sm font-semibold">
          <Icon className="h-4 w-4" />
          {active.label}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1.5" role="img" aria-label={`Severity: ${active.label}`}>
        {levels.map((level, index) => (
          <div
            key={level.key}
            className={`h-2 rounded-full ${index <= activeIndex ? 'bg-primary-600' : 'bg-surface-muted'}`}
          />
        ))}
      </div>
      <p className="text-sm text-ink-muted">{active.description}</p>
    </div>
  )
}
