
import { useId } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useReducedMotion } from 'framer-motion'
import type { AnalyticsDailyPoint } from '@/types'
import { useChartColors } from '@/hooks/useChartColors'
import ChartTooltip from './ChartTooltip'

interface Props {
  data: AnalyticsDailyPoint[]
}

export default function ScansOverTimeChart({ data }: Props) {
  const colors = useChartColors()
  const reduceMotion = useReducedMotion()
  const gradientId = `scan-gradient-${useId().replace(/:/g, '')}`

  const chartData = data.map((item) => ({
    ...item,
    day: new Date(`${item.date}T00:00:00`).toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
    }),
  }))

  return (
    <figure className="min-w-0">
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 12, right: 8, left: -20, bottom: 4 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={colors.primary} stopOpacity={0.3} />
                <stop offset="95%" stopColor={colors.primary} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={colors.line} strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="day" tick={{ fill: colors.muted, fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={18} />
            <YAxis allowDecimals={false} tick={{ fill: colors.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip content={<ChartTooltip />} />
            <Area
              type="monotone"
              dataKey="count"
              name="Scans"
              stroke={colors.primary}
              strokeWidth={2.5}
              fill={`url(#${gradientId})`}
              isAnimationActive={reduceMotion !== true}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">
        Daily crop scans over the selected date range. Missing days are shown as zero.
      </figcaption>
    </figure>
  )
}
