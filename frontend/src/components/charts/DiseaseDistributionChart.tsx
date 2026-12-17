
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { useReducedMotion } from 'framer-motion'
import type { AnalyticsDistributionPoint } from '@/types'
import { useChartColors } from '@/hooks/useChartColors'
import ChartTooltip from './ChartTooltip'

interface Props {
  data: AnalyticsDistributionPoint[]
}

export default function DiseaseDistributionChart({ data }: Props) {
  const colors = useChartColors()
  const reduceMotion = useReducedMotion()
  const total = data.reduce((sum, item) => sum + item.count, 0)

  return (
    <figure className="min-w-0">
      <div className="relative h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="count"
              nameKey="label"
              innerRadius={68}
              outerRadius={96}
              paddingAngle={3}
              stroke="none"
              isAnimationActive={reduceMotion !== true}
            >
              {data.map((item, index) => (
                <Cell key={`${item.label}-${index}`} fill={colors.palette[index % colors.palette.length]} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold tabular-nums text-ink">{total}</span>
          <span className="text-xs text-ink-muted">Total scans</span>
        </div>
      </div>
      <figcaption className="sr-only">
        Disease distribution across {total} scans, grouped by disease label.
      </figcaption>
    </figure>
  )
}
