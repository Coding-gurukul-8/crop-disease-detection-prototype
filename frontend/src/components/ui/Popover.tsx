import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useId, useRef, useState, type ReactNode } from 'react'
import Button from '@/components/ui/Button'
import { useDismiss } from '@/hooks/useDismiss'
import { scaleIn } from '@/utils/motion'

interface PopoverProps {
  trigger: ReactNode
  children: ReactNode
  arrow?: boolean
}

export default function Popover({ trigger, children, arrow = false }: PopoverProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const id = useId()
  const close = useCallback(() => setOpen(false), [])
  useDismiss(ref, open, close)

  return (
    <div ref={ref} className="relative inline-block">
      <Button variant="secondary" ariaExpanded={open} ariaControls={id} onClick={() => setOpen((v) => !v)}>
        {trigger}
      </Button>
      <AnimatePresence>
        {open && (
          <motion.div key="panel" id={id} variants={scaleIn} initial="hidden" animate="visible" exit="exit" className="absolute left-0 z-dropdown mt-3 w-64 max-w-popover rounded-card border border-line bg-surface-overlay p-4 text-sm text-ink shadow-lift">
            {arrow && <span aria-hidden="true" className="absolute -top-1.5 left-5 h-3 w-3 rotate-45 border-l border-t border-line bg-surface-overlay" />}
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
