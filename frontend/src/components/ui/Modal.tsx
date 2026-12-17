import { AnimatePresence, motion } from 'framer-motion'
import { useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useOverlay } from '@/hooks/useOverlay'
import { cn } from '@/utils/cn'
import { fadeIn, scaleIn } from '@/utils/motion'

const sizes = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-3xl', full: 'h-full max-w-none' } as const

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  size?: keyof typeof sizes
  closeOnEscape?: boolean
  closeOnBackdrop?: boolean
}

export default function Modal({ open, onClose, title, children, size = 'md', closeOnEscape = true, closeOnBackdrop = true }: ModalProps) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useOverlay(open, ref, onClose, closeOnEscape)

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div key="modal" variants={fadeIn} initial="hidden" animate="visible" exit="exit" className="fixed inset-0 z-modal flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-primary-900/60 backdrop-blur-sm" onClick={closeOnBackdrop ? onClose : undefined} />
          <motion.div ref={ref} variants={scaleIn} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className={cn('relative max-h-full w-full overflow-y-auto rounded-xl2 border border-line bg-surface-overlay p-5 text-ink shadow-lift', sizes[size])}>
            <h2 id={titleId} className="mb-3 text-lg font-semibold">{title}</h2>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
