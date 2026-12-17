/** Shown whenever the API says `is_confident: false`. */
export default function LowConfidenceBadge() {
  return (
    <span className="inline-block rounded-full bg-warning-50 dark:bg-warning-500/15 px-2 py-0.5 text-xs font-medium text-warning-700 dark:text-warning-500">Low confidence</span>
  )
}
