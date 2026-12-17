import { motion } from 'framer-motion'
import { useId, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import Button from '@/components/ui/Button'
import { cn } from '@/utils/cn'
import { springSnappy } from '@/utils/motion'

interface TabsProps {
  label: string
  tabs: { id: string; label: string; content: ReactNode }[]
  value?: string
  defaultValue?: string
  onChange?: (id: string) => void
  /** Keeps the active tab in this query-string key. */
  urlKey?: string
}

export default function Tabs({ label, tabs, value, defaultValue, onChange, urlKey }: TabsProps) {
  const uid = useId()
  const [params, setParams] = useSearchParams()
  const [inner, setInner] = useState(defaultValue)
  const wanted = value ?? (urlKey ? (params.get(urlKey) ?? defaultValue) : inner)
  const active = tabs.find((t) => t.id === wanted) ?? tabs[0]

  const select = (id: string) => {
    setInner(id)
    onChange?.(id)
    if (urlKey) {
      setParams((prev) => {
        const next = new URLSearchParams(prev)
        next.set(urlKey, id)
        return next
      }, { replace: true })
    }
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const i = tabs.findIndex((t) => t.id === active?.id)
    const to: Record<string, number> = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }
    const index = to[event.key]
    if (index === undefined) return
    event.preventDefault()
    const tab = tabs[(index + tabs.length) % tabs.length]
    if (!tab) return
    select(tab.id)
    document.getElementById(`${uid}-${tab.id}`)?.focus()
  }

  return (
    <div>
      <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className="flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map((tab) => {
          const selected = tab.id === active?.id
          return (
            <div key={tab.id} className="relative pb-1">
              <Button variant="ghost" role="tab" id={`${uid}-${tab.id}`} tabIndex={selected ? 0 : -1} ariaSelected={selected} ariaControls={`${uid}-panel`} className={cn('focus-visible:ring-inset focus-visible:ring-offset-0', selected && 'text-ink')} onClick={() => select(tab.id)}>
                {tab.label}
              </Button>
              {selected && <motion.span layoutId={`${uid}-indicator`} transition={springSnappy} className="absolute inset-x-0 bottom-0 h-0.5 bg-primary-600" />}
            </div>
          )
        })}
      </div>
      <div role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-${active?.id}`} tabIndex={0} className="py-3 text-sm text-ink">
        {active?.content}
      </div>
    </div>
  )
}
