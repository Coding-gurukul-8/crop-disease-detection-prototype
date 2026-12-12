import type { ReactNode } from 'react'
import Card from '@/components/ui/Card'

interface StatsCardProps {
  label: string
  value: number
  icon?: ReactNode
}

export default function StatsCard({ label, value, icon }: StatsCardProps) {
  return (
    <Card className="flex items-center gap-4">
      {icon && <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-50 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300">{icon}</div>}
      <div>
        <p className="text-sm text-ink-muted">{label}</p>
        <p className="text-3xl font-bold text-ink">{value}</p>
      </div>
    </Card>
  )
}
