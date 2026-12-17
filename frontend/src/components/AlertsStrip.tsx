import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import { AlertTriangle, X, UserRound, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { fetchAdvisory, fetchHistory } from '@/services/api'
import type { Prediction } from '@/types'
import Button from '@/components/ui/Button'

type AlertItem = {
  id: string
  title: string
  message: string
  href: string
  icon: 'risk' | 'scan' | 'profile'
}

const DAY = 24 * 60 * 60 * 1000

function getDismissed(userId: number): Record<string, number> {
  try {
    const raw = localStorage.getItem(`cropcare-alert-dismissals:${userId}`)
    const parsed = raw ? JSON.parse(raw) as Record<string, number> : {}
    return Object.fromEntries(Object.entries(parsed).filter(([, expiry]) => expiry > Date.now()))
  } catch {
    return {}
  }
}

export default function AlertsStrip() {
  const { t } = useTranslation('dashboard')
  const { user } = useAuth()
  const [alerts, setAlerts] = useState<AlertItem[]>([])
  const [dismissed, setDismissed] = useState<Record<string, number>>({})

  useEffect(() => {
    if (!user) return
    let active = true
    setDismissed(getDismissed(user.id))

    const tasks: Promise<unknown>[] = [
      fetchHistory({ page: 1, page_size: 30, sort_by: 'created_at', sort_order: 'desc' }),
    ]
    if (user.location?.trim()) tasks.push(fetchAdvisory(user.location))

    Promise.all(tasks).then(([historyResult, advisoryResult]) => {
      if (!active) return
      const history = historyResult as { items: Prediction[] }
      const next: AlertItem[] = []

      const lowConfidence = history.items.find((scan) =>
        !scan.is_confident && Date.now() - new Date(scan.created_at).getTime() < 30 * DAY
      )
      if (lowConfidence) {
        next.push({
          id: `low-confidence-${lowConfidence.id}`,
          title: t('alerts.lowTitle'),
          message: t('alerts.lowMessage', { crop: lowConfidence.crop, disease: lowConfidence.disease }),
          href: '/scan',
          icon: 'scan',
        })
      }

      const advisory = advisoryResult as Awaited<ReturnType<typeof fetchAdvisory>> | undefined
      const highRisk = advisory?.disease_risk?.find((risk) => risk.level === 'high')
      if (highRisk) {
        next.push({
          id: `high-risk-${highRisk.id}`,
          title: t('alerts.highTitle'),
          message: highRisk.reason,
          href: '/advisory',
          icon: 'risk',
        })
      }

      if (!user.location || !user.phone || user.preferred_crops.length === 0) {
        next.push({
          id: 'incomplete-profile',
          title: t('alerts.profileTitle'),
          message: t('alerts.profileMessage'),
          href: '/profile',
          icon: 'profile',
        })
      }

      setAlerts(next)
    }).catch(() => {
      if (active) setAlerts([])
    })

    return () => { active = false }
  }, [user])

  function dismiss(id: string) {
    if (!user) return
    const next = { ...dismissed, [id]: Date.now() + DAY }
    setDismissed(next)
    try {
      localStorage.setItem(`cropcare-alert-dismissals:${user.id}`, JSON.stringify(next))
    } catch {
      // Dismissal remains active for this page session if storage is unavailable.
    }
  }

  const visible = alerts.filter((alert) => !dismissed[alert.id] || dismissed[alert.id] <= Date.now())
  if (!visible.length) return null

  return (
    <section aria-label={t('alerts.label')} className="space-y-2">
      {visible.map((alert) => {
        const Icon = alert.icon === 'profile' ? UserRound : alert.icon === 'scan' ? RefreshCw : AlertTriangle
        return (
          <div key={alert.id} className="flex items-start gap-3 rounded-xl border border-warning-300/70 bg-warning-50 p-3 text-warning-800 dark:border-warning-500/30 dark:bg-warning-500/10 dark:text-warning-50">
            <Icon size={19} className="mt-0.5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{alert.title}</p>
              <p className="mt-0.5 text-xs">{alert.message}</p>
              <Link to={alert.href} className="mt-2 inline-block text-xs font-semibold underline underline-offset-2 focus-visible:outline focus-visible:outline-2">
                {t('alerts.review')}
              </Link>
            </div>
            <Button variant="bare" type="button" onClick={() => dismiss(alert.id)} ariaLabel={t('alerts.dismiss', { title: alert.title })} className="rounded p-1 hover:bg-warning-300/70 dark:hover:bg-warning-500/20 focus-visible:outline focus-visible:outline-2">
              <X size={16} />
            </Button>
          </div>
        )
      })}
    </section>
  )
}