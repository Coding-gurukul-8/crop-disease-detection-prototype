import { useEffect, useState } from 'react'
import { formatPercent } from '@/utils/format'

interface RadialGaugeProps {
  confidence: number
  animate?: boolean
}

export default function RadialGauge({ confidence, animate = true }: RadialGaugeProps) {
  const [visible, setVisible] = useState(!animate)
  const value = Math.max(0, Math.min(1, confidence))
  const radius = 43
  const circumference = 2 * Math.PI * radius

  useEffect(() => {
    if (!animate) {
      setVisible(true)
      return
    }
    setVisible(false)
    const frame = window.requestAnimationFrame(() => setVisible(true))
    return () => window.cancelAnimationFrame(frame)
  }, [animate, confidence])

  const progress = visible ? value * circumference : 0

  return (
    <div className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 108 108" className="h-32 w-32" role="img" aria-label={`Confidence ${formatPercent(value)}`}>
        <circle cx="54" cy="54" r={radius} fill="none" stroke="currentColor" className="text-surface-muted" strokeWidth="9" />
        <circle
          cx="54"
          cy="54"
          r={radius}
          fill="none"
          stroke="currentColor"
          className="text-primary-600"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${progress} ${circumference}`}
          transform="rotate(-90 54 54)"
          style={{ transition: 'stroke-dasharray 900ms ease-out' }}
        />
        <text x="54" y="59" textAnchor="middle" className="fill-current text-ink" fontSize="19" fontWeight="700">
          {formatPercent(value)}
        </text>
      </svg>
      <span className="text-sm font-medium text-ink-muted">Confidence</span>
    </div>
  )
}
