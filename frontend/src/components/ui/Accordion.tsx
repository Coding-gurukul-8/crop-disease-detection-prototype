import { motion } from 'framer-motion'
import { useId, useState, type ReactNode } from 'react'
import { ChevronDownIcon } from '@/components/icons'
import Button from '@/components/ui/Button'
import { usePrefersReducedMotion } from '@/utils/motion'

interface AccordionProps {
  title: string
  defaultOpen?: boolean
  children: ReactNode
}

/** Independent disclosure section (each instance keeps its own open state). */
export default function Accordion({ title, defaultOpen = false, children }: AccordionProps) {
  const [open, setOpen] = useState(defaultOpen)
  const panelId = useId()
  const reduced = usePrefersReducedMotion()

  return (
    <div className="rounded-lg border border-line">
      <Button
        variant="ghost"
        fullWidth
        ariaExpanded={open}
        ariaControls={panelId}
        className="!justify-start pr-10 font-semibold !text-ink"
        onClick={() => setOpen((value) => !value)}
      >
        {title}
        <ChevronDownIcon className={`absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 transition-transform ${open ? 'rotate-180' : ''}`} />
      </Button>
      {/* data-accordion-panel lets the print stylesheet expand every section. */}
      <motion.div
        id={panelId}
        data-accordion-panel
        className="overflow-hidden"
        initial={false}
        animate={open ? { height: 'auto', visibility: 'visible' } : { height: 0, transitionEnd: { visibility: 'hidden' } }}
        transition={{ duration: reduced ? 0 : 0.2 }}
      >
        <div className="border-t border-line px-4 py-3">{children}</div>
      </motion.div>
    </div>
  )
}
