import { motion } from 'framer-motion'
import { Bell } from 'lucide-react'
import { useState } from 'react'
import Button from '@/components/ui/Button'
import Drawer from '@/components/ui/Drawer'
import EmptyState from '@/components/ui/EmptyState'
import ErrorState from '@/components/ui/ErrorState'
import Icon from '@/components/ui/Icon'
import { SkeletonText } from '@/components/ui/Skeleton'
import { useNotifications } from '@/hooks/useNotifications'
import { cn } from '@/utils/cn'
import { timeAgo } from '@/utils/format'
import { springSnappy } from '@/utils/motion'

export default function NotificationBell() {
  const { items, error, unread, reload, markRead, markAllRead } = useNotifications()
  const [open, setOpen] = useState(false)

  const body = () => {
    if (!items) return error ? <ErrorState message={error} onRetry={() => void reload()} /> : <SkeletonText lines={5} />
    if (items.length === 0) return <EmptyState title="No notifications yet" />
    return (
      <>
        <Button variant="ghost" size="sm" disabled={unread === 0} onClick={() => void markAllRead()}>Mark all read</Button>
        <ul className="mt-2 space-y-2">
          {items.map((n) => (
            <li key={n.id}>
              <Button variant="ghost" fullWidth ariaLabel={`${n.read ? '' : 'Unread: '}${n.title}. ${n.body}`} onClick={() => { if (!n.read) void markRead(n.id) }} className={cn('!justify-start border-line text-left', !n.read && 'bg-primary-500/15')}>
                <span className="block w-full">
                  <span className={cn('block text-ink', !n.read && 'font-semibold')}>{n.title}</span>
                  <span className="block text-ink-muted">{n.body}</span>
                  <span className="block text-xs text-ink-muted">{timeAgo(n.created_at)}</span>
                </span>
              </Button>
            </li>
          ))}
        </ul>
      </>
    )
  }

  return (
    <>
      <Button variant="ghost" size="sm" className="relative" ariaLabel={`Notifications, ${unread} unread`} ariaExpanded={open} onClick={() => { setOpen(true); void reload() }}>
        <Icon icon={Bell} />
        {unread > 0 && (
          <motion.span key={unread} initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={springSnappy} className="absolute right-0 top-0 min-w-5 rounded-pill bg-danger-700 px-1 text-xs font-semibold leading-5 text-white">
            {unread}
          </motion.span>
        )}
      </Button>
      <Drawer open={open} onClose={() => setOpen(false)} title="Notifications">{body()}</Drawer>
    </>
  )
}
