import { AnimatePresence, motion, useDragControls } from 'framer-motion'
import { useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import Button from '@/components/ui/Button'
import { useOverlay } from '@/hooks/useOverlay'
import { cn } from '@/utils/cn'
import { fadeIn } from '@/utils/motion'

interface DrawerProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  side?: 'left' | 'right' | 'bottom'
}

const positions = {
  left: 'inset-y-0 left-0 w-80 max-w-full border-r',
  right: 'inset-y-0 right-0 w-80 max-w-full border-l',
  bottom: 'inset-x-0 bottom-0 max-h-sheet rounded-t-xl2 border-t',
}
const offscreen = { left: { x: '-100%' }, right: { x: '100%' }, bottom: { y: '100%' } }

export default function Drawer({ open, onClose, title, children, side = 'right' }: DrawerProps) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const drag = useDragControls()
  useOverlay(open, ref, onClose)
  // Phones always get a bottom sheet.
  const placement = window.matchMedia('(max-width: 639px)').matches ? 'bottom' : side
  const sheet = placement === 'bottom'

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div key="drawer" variants={fadeIn} initial="hidden" animate="visible" exit="exit" className="fixed inset-0 z-modal">
          <div className="absolute inset-0 bg-primary-900/60" onClick={onClose} />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            variants={{ hidden: offscreen[placement], visible: { x: 0, y: 0 }, exit: offscreen[placement] }}
            drag={sheet ? 'y' : false}
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 100) onClose()
            }}
            className={cn('absolute overflow-y-auto border-line bg-surface-overlay p-5 text-ink shadow-lift', positions[placement])}
          >
            {sheet && (
              <div aria-hidden="true" onPointerDown={(e) => drag.start(e)} className="-mt-3 mb-2 flex cursor-grab touch-none justify-center py-3">
                <span className="h-1.5 w-12 rounded-pill bg-line-strong" />
              </div>
            )}
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
              <Button variant="ghost" size="sm" onClick={onClose}>Close</Button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
