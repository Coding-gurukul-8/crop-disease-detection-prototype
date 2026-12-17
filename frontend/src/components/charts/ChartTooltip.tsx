

import type { ReactNode } from 'react'

export interface ChartTooltipProps {
  active?: boolean
  label?: ReactNode
  payload?: readonly {
    name?: string | number
    value?: string | number | readonly (string | number)[]
    color?: string
  }[]
}

export default function ChartTooltip({
  active,
  payload,
  label,
}: ChartTooltipProps) {
  if (!active || !payload?.length) return null

  return (
    <div className="rounded-xl border border-line bg-surface p-3 shadow-lg">
      {label != null && (
        <p className="mb-2 text-xs font-semibold text-ink-muted">
          {String(label)}
        </p>
      )}

      {payload.map((entry, index) => (
        <div
          key={`${String(entry.name ?? 'value')}-${index}`}
          className="flex items-center gap-2 text-sm"
        >
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: entry.color ?? 'currentColor' }}
          />
          <span className="text-ink-muted">
            {String(entry.name ?? 'Scans')}
          </span>
          <strong className="ml-auto tabular-nums text-ink">
            {Array.isArray(entry.value)
              ? entry.value.join(', ')
              : String(entry.value ?? 0)}
          </strong>
        </div>
      ))}
    </div>
  )
}
