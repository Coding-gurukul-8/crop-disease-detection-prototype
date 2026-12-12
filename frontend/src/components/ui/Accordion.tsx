import { useId, useState, type ReactNode } from 'react'
import { ChevronDownIcon } from '@/components/icons'
import Button from '@/components/ui/Button'

interface AccordionProps {
  title: string
  defaultOpen?: boolean
  children: ReactNode
}

/** Independent disclosure section (each instance keeps its own open state). */
export default function Accordion({ title, defaultOpen = false, children }: AccordionProps) {
  const [open, setOpen] = useState(defaultOpen)
  const panelId = useId()

  return (
    <div className="rounded-lg border border-neutral-200">
      <Button
        variant="ghost"
        fullWidth
        ariaExpanded={open}
        ariaControls={panelId}
        className="!justify-start pr-10 font-semibold !text-neutral-900"
        onClick={() => setOpen((value) => !value)}
      >
        {title}
        <ChevronDownIcon className={`absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 transition-transform ${open ? 'rotate-180' : ''}`} />
      </Button>
      {/* data-accordion-panel lets the print stylesheet expand every section. */}
      <div id={panelId} hidden={!open} data-accordion-panel className="border-t border-neutral-200 px-4 py-3">
        {children}
      </div>
    </div>
  )
}
