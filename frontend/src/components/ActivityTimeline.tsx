import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Bell, CheckCircle2, Leaf, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import Card from '@/components/ui/Card'
import { fetchHistory, fetchNotifications } from '@/services/api'
import type { AppNotification, Prediction } from '@/types'

type TimelineEvent = {
  id: string
  title: string
  detail: string
  date: string
  href: string
  kind: 'scan' | 'notification' | 'profile'
}

function dayLabel(date: string, todayLabel: string, yesterdayLabel: string, locale: string) {
  const value = new Date(date)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (value.toDateString() === today.toDateString()) return todayLabel
  if (value.toDateString() === yesterday.toDateString()) return yesterdayLabel
  return value.toLocaleDateString(locale, { day: 'numeric', month: 'short' })
}

function makeEvents(scans: Prediction[], notifications: AppNotification[], scanTitle: string): TimelineEvent[] {
  const scanEvents: TimelineEvent[] = scans.map((scan) => ({
    id: `scan-${scan.id}`,
    title: scanTitle,
    detail: `${scan.crop}: ${scan.disease} (${Math.round(scan.confidence * 100)}% confidence)`,
    date: scan.created_at,
    href: `/history/${scan.id}`,
    kind: 'scan',
  }))

  const notificationEvents: TimelineEvent[] = notifications.map((item) => ({
    id: `notification-${item.id}`,
    title: item.title,
    detail: item.body,
    date: item.created_at,
    href: item.type === 'scan' ? '/history' : item.type === 'weather' ? '/advisory' : '/profile',
    kind: 'notification',
  }))

  return [...scanEvents, ...notificationEvents]
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter((event, index, all) => all.findIndex((item) => item.id === event.id) === index)
    .slice(0, 10)
}

export default function ActivityTimeline() {
  const { t, i18n } = useTranslation('dashboard')
  const locale = i18n.language === 'hi' ? 'hi-IN' : i18n.language === 'bn' ? 'bn-IN' : 'en-IN'
  const [events, setEvents] = useState<TimelineEvent[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([
      fetchHistory({ page: 1, page_size: 10, sort_by: 'created_at', sort_order: 'desc' }),
      fetchNotifications(),
    ]).then(([history, notifications]) => {
      if (active) setEvents(makeEvents(history.items, notifications, t('timeline.scanCompleted')))
    }).catch(() => {
      if (active) setEvents([])
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [])

  return (
    <Card className="space-y-4" data-slot="timeline">
      <div>
        <h3 className="font-semibold text-ink">{t('timeline.title')}</h3>
        <p className="text-xs text-ink-muted">{t('timeline.subtitle')}</p>
      </div>

      {loading ? (
        <p role="status" className="text-sm text-ink-muted">Loading activity…</p>
      ) : events.length === 0 ? (
        <p className="text-sm text-ink-muted">{t('timeline.empty')}</p>
      ) : (
        <ol className="space-y-4">
          {events.map((event, index) => {
            const previous = events[index - 1]
            const showDay = !previous || dayLabel(previous.date, t('timeline.today'), t('timeline.yesterday'), locale) !== dayLabel(event.date, t('timeline.today'), t('timeline.yesterday'), locale)
            const Icon = event.kind === 'scan' ? Leaf : event.kind === 'profile' ? UserRound : event.title.toLowerCase().includes('feedback') ? CheckCircle2 : Bell

            return (
              <li key={event.id}>
                {showDay && <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">{dayLabel(event.date, t('timeline.today'), t('timeline.yesterday'), locale)}</p>}
                <Link
                  to={event.href}
                  className="group flex gap-3 rounded-lg p-2 transition-colors hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-500"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
                    <Icon size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-ink group-hover:text-primary-700">{event.title}</span>
                    <span className="mt-0.5 block text-xs text-ink-muted">{event.detail}</span>
                    <span className="mt-1 block text-[11px] text-ink-muted">{new Date(event.date).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}</span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
      )}
    </Card>
  )
}