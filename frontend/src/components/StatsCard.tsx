import { useTranslation } from 'react-i18next'

import { useEffect, useState, type ReactNode } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  Minus,
} from 'lucide-react'
import Card from '@/components/ui/Card'
import AnimatedNumber from '@/components/AnimatedNumber'
import type { Density } from '@/hooks/useDensity'
import { fetchAnalytics } from '@/services/api'

interface StatsCardProps {
  label: string
  metric: 'totalScans' | 'diseasesDetected' | 'healthyConfirmed'
  value: number
  icon?: ReactNode
  density?: Density
}

interface Comparison {
  current: number
  previous: number
}

export default function StatsCard({
  label,
  metric,
  value,
  icon,
  density = 'comfortable',
}: StatsCardProps) {
  const { t } = useTranslation('dashboard')
  const [comparison, setComparison] = useState<Comparison | null>(null)
  const padding = density === 'compact' ? '!p-4' : '!p-5'

  useEffect(() => {
    let active = true

    fetchAnalytics('7d')
      .then((data) => {
        if (!active) return

        if (metric === 'totalScans') {
          setComparison({
            current: data.total_scans,
            previous: data.previous_total_scans,
          })
        } else if (metric === 'diseasesDetected') {
          setComparison({
            current: data.diseases_detected,
            previous: data.previous_diseases_detected,
          })
        } else if (metric === 'healthyConfirmed') {
          setComparison({
            current: data.healthy_confirmed,
            previous: data.previous_healthy_confirmed,
          })
        }
      })
      .catch(() => {
        if (active) setComparison(null)
      })

    return () => {
      active = false
    }
  }, [metric])

  const percentage =
    comparison && comparison.previous > 0
      ? ((comparison.current - comparison.previous) /
          comparison.previous) *
        100
      : null

  const noChange =
    comparison !== null &&
    comparison.current === comparison.previous

  return (
    <Card className={`flex min-w-0 items-center gap-4 ${padding}`}>
      {icon && (
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
          {icon}
        </div>
      )}

      <div className="min-w-0">
        <p className="text-sm text-ink-muted">{label}</p>

        <AnimatedNumber
          value={value}
          className="mt-1 block text-3xl font-bold tabular-nums text-ink"
        />

        {comparison && (
          <div className="mt-1 flex items-center gap-1 text-xs text-ink-muted">
            {percentage !== null ? (
              <>
                {percentage > 0 ? (
                  <ArrowUpRight
                    size={14}
                    className="text-primary-600 dark:text-primary-400"
                  />
                ) : percentage < 0 ? (
                  <ArrowDownRight
                    size={14}
                    className="text-danger-600 dark:text-danger-500"
                  />
                ) : (
                  <Minus size={14} />
                )}

                <span>
                  {Math.abs(percentage).toFixed(1)}% {t('stats.previous')}
                </span>
              </>
            ) : noChange ? (
              <span>{t('stats.noChange')}</span>
            ) : comparison.previous === 0 && comparison.current > 0 ? (
              <span>{t('stats.newActivity')}</span>
            ) : (
              <span>{t('stats.noPrevious')}</span>
            )}
          </div>
        )}
      </div>
    </Card>
  )
}


