import {
  onCLS,
  onFCP,
  onINP,
  onLCP,
  onTTFB,
} from 'web-vitals'

export function reportWebVitals() {
  if (!import.meta.env.DEV) return

  const report = (metric: {
    name: string
    value: number
    rating: string
    id: string
  }) => {
    console.info(
      `[Web Vitals] ${metric.name}: ${metric.value.toFixed(2)} (${metric.rating})`,
      { id: metric.id },
    )
  }

  onCLS(report)
  onFCP(report)
  onINP(report)
  onLCP(report)
  onTTFB(report)
}
