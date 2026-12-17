
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useReducedMotion } from 'framer-motion'
import type { AnalyticsDistributionPoint } from '@/types'
import { useChartColors } from '@/hooks/useChartColors'
import ChartTooltip from './ChartTooltip'

interface Props {
  data: AnalyticsDistributionPoint[]
}

export default function CropBreakdownChart({ data }: Props) {
  const colors = useChartColors()
  const reduceMotion = useReducedMotion()

  return (
    <figure className="min-w-0">
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 8, right: 12, left: 8, bottom: 4 }}>
            <CartesianGrid stroke={colors.line} strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={{ fill: colors.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="label" width={100} tick={{ fill: colors.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip content={<ChartTooltip />} />
            <Bar
              dataKey="count"
              name="Scans"
              fill={colors.primary}
              radius={[0, 6, 6, 0]}
              isAnimationActive={reduceMotion !== true}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">
        Number of scans grouped by crop type.
      </figcaption>
    </figure>
  )
}
