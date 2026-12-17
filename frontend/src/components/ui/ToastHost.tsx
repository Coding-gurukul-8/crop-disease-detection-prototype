import { AnimatePresence, motion } from 'framer-motion'
import { CircleAlert, CircleCheck, Info, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import Button from '@/components/ui/Button'
import Icon from '@/components/ui/Icon'
import { useToastStore, type Toast, type ToastType } from '@/store/toastStore'
import { cn } from '@/utils/cn'
import { slideInRight } from '@/utils/motion'

const tones: Record<ToastType, { icon: typeof Info; color: string }> = {
  success: { icon: CircleCheck, color: 'text-primary-700 dark:text-primary-300' },
  error: { icon: CircleAlert, color: 'text-danger-700 dark:text-danger-500' },
  info: { icon: Info, color: 'text-info dark:text-ink' },
  loading: { icon: LoaderCircle, color: 'text-ink-muted' },
}

function ToastItem({ toast }: { toast: Toast }) {
  const { dismissToast, pauseToast, resumeToast } = useToastStore.getState()
  const [paused, setPaused] = useState(false)
  const tone = tones[toast.type]
  const pause = () => {
    setPaused(true)
    pauseToast(toast.id)
  }
  const resume = () => {
    setPaused(false)
    resumeToast(toast.id)
  }

  return (
    <motion.div layout variants={slideInRight} initial="hidden" animate="visible" exit="exit" onMouseEnter={pause} onMouseLeave={resume} onFocus={pause} onBlur={resume} className="pointer-events-auto relative flex items-center gap-3 overflow-hidden rounded-card border border-line bg-surface-overlay py-1 pl-4 pr-1 text-ink shadow-lift">
      <Icon icon={tone.icon} className={cn(tone.color, toast.type === 'loading' && 'motion-safe:animate-spin')} />
      <p className="flex-1 py-2.5 text-sm font-medium">{toast.message}</p>
      {toast.action && (
        <Button variant="secondary" size="sm" onClick={() => { toast.action?.onClick(); dismissToast(toast.id) }}>
          {toast.action.label}
        </Button>
      )}
      <Button variant="ghost" size="sm" ariaLabel="Dismiss notification" onClick={() => dismissToast(toast.id)}>×</Button>
      {toast.duration > 0 && (
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 origin-left bg-primary-500 motion-safe:animate-toast-progress motion-reduce:hidden" style={{ animationDuration: `${toast.duration}ms`, animationPlayState: paused ? 'paused' : 'running' }} />
      )}
    </motion.div>
  )
}

/** Mounted exactly once in App.tsx. The live region stays in the DOM so new toasts are announced. */
export default function ToastHost() {
  const toasts = useToastStore((state) => state.toasts)
  return (
    <div role="status" aria-live="polite" className="no-print pointer-events-none fixed inset-x-4 top-4 z-toast mx-auto flex max-w-sm flex-col gap-2 sm:inset-x-auto sm:right-4 sm:mx-0 sm:w-96">
      <AnimatePresence>
        {toasts.map((item) => (
          <ToastItem key={item.id} toast={item} />
        ))}
      </AnimatePresence>
    </div>
  )
}
