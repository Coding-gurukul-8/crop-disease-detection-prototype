
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useReducedMotion } from 'framer-motion'
import type { AnalyticsConfidenceBucket } from '@/types'
import { useChartColors } from '@/hooks/useChartColors'
import ChartTooltip, { type ChartTooltipProps } from './ChartTooltip'

interface Props {
  data: AnalyticsConfidenceBucket[]
}

export default function ConfidenceHistogram({ data }: Props) {
  const colors = useChartColors()
  const reduceMotion = useReducedMotion()

  return (
    <figure className="min-w-0">
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 12, right: 8, left: -20, bottom: 4 }}>
            <CartesianGrid stroke={colors.line} strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="bucket"
              tick={{ fill: colors.muted, fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: colors.muted, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              content={(props) => (
                <ChartTooltip {...(props as unknown as ChartTooltipProps)} />
              )}
            />
            <Bar
              dataKey="count"
              name="Predictions"
              fill={colors.blue}
              radius={[5, 5, 0, 0]}
              isAnimationActive={reduceMotion !== true}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <figcaption className="sr-only">
        Prediction confidence distribution grouped into ten-percent buckets.
      </figcaption>
    </figure>
  )
}
