import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { fetchNotifications, markAllNotificationsRead, markNotificationRead } from '@/services/api'
import { useToastStore } from '@/store/toastStore'
import type { AppNotification } from '@/types'
import { toFormError } from '@/utils/errors'

const POLL_MS = 30_000

export function useNotifications() {
  const { pathname } = useLocation()
  const [items, setItems] = useState<AppNotification[]>()
  const [error, setError] = useState<string>()

  const reload = useCallback(async () => {
    try {
      setItems(await fetchNotifications())
      setError(undefined)
    } catch (caught) {
      setError(toFormError(caught).message)
    }
  }, [])

  // Also refreshes on navigation, so a finished scan shows up right away.
  useEffect(() => {
    const first = window.setTimeout(() => void reload(), 0)
    const timer = window.setInterval(() => void reload(), POLL_MS)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(timer)
    }
  }, [reload, pathname])

  const update = async (request: () => Promise<unknown>) => {
    try {
      await request()
      await reload()
    } catch (caught) {
      useToastStore.getState().showToast({ type: 'error', message: toFormError(caught).message })
    }
  }

  return {
    items,
    error,
    reload,
    unread: items?.filter((n) => !n.read).length ?? 0,
    markRead: (id: number) => update(() => markNotificationRead(id)),
    markAllRead: () => update(markAllNotificationsRead),
  }
}
