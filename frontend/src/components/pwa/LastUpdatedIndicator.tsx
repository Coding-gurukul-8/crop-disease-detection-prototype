import { useEffect, useState } from 'react'
import { useAuthStore } from '@/store/authStore'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { getLatestOfflineCacheTime } from '@/services/offlineApiCache'

export default function LastUpdatedIndicator() {
  const userId = useAuthStore((state) => state.user?.id)
  const isOnline = useOnlineStatus()
  const [updatedAt, setUpdatedAt] = useState<number | null>(null)

  useEffect(() => {
    if (userId === undefined || userId === null || isOnline) {
      setUpdatedAt(null)
      return
    }

    setUpdatedAt(getLatestOfflineCacheTime(String(userId)))
  }, [userId, isOnline])

  if (isOnline || !updatedAt) return null

  const formatted = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(updatedAt))

  return (
    <div
      role="status"
      className="mx-auto w-full max-w-6xl px-4 pb-2 text-xs text-ink-muted sm:px-6"
    >
      Showing saved data · Last updated: {formatted}
    </div>
  )
}
