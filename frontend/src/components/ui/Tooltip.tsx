import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/utils/cn'

interface TooltipProps {
  content: string
  children: ReactNode
  /** Set when the child is disabled, so keyboard users can still reach the tip. */
  focusable?: boolean
}

export default function Tooltip({ content, children, focusable = false }: TooltipProps) {
  const id = useId()
  const wrap = useRef<HTMLSpanElement>(null)
  const tip = useRef<HTMLSpanElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const [open, setOpen] = useState(false)

  const show = () => {
    window.clearTimeout(timer.current)
    // Presenter mode (demo) removes the hover delay so tips appear instantly on a projector.
    const delay = document.documentElement.dataset.presenter === 'true' ? 0 : 300
    timer.current = window.setTimeout(() => setOpen(true), delay)
  }
  const hide = () => {
    window.clearTimeout(timer.current)
    setOpen(false)
  }

  useEffect(() => {
    const target = focusable ? wrap.current : (wrap.current?.querySelector('button,a,input') ?? wrap.current)
    target?.setAttribute('aria-describedby', id)
    return () => window.clearTimeout(timer.current)
  }, [id, focusable])

  // Flip below when there is no room above, and nudge back inside the side edges.
  useLayoutEffect(() => {
    const el = tip.current
    const anchor = wrap.current
    if (!open || !el || !anchor) return
    const a = anchor.getBoundingClientRect()
    const below = a.top < el.offsetHeight + 8
    el.style.top = below ? '100%' : 'auto'
    el.style.bottom = below ? 'auto' : '100%'
    el.style.marginLeft = '0px'
    const box = el.getBoundingClientRect()
    const shift = Math.max(8 - box.left, 0) + Math.min(document.documentElement.clientWidth - 8 - box.right, 0)
    el.style.marginLeft = `${shift}px`
  }, [open])

  return (
    <span
      ref={wrap}
      tabIndex={focusable ? 0 : undefined}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      onKeyDown={(e) => {
        if (e.key === 'Escape') hide()
      }}
      className="relative inline-flex rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 [&>:disabled]:pointer-events-none"
    >
      {children}
      <span ref={tip} id={id} role="tooltip" className={cn('absolute left-0 z-dropdown my-1 w-max max-w-60 rounded-lg bg-ink px-3 py-1.5 text-xs text-ink-inverse shadow-soft', !open && 'invisible')}>
        {content}
      </span>
    </span>
  )
}
