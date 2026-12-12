/** Shown whenever the API says `is_confident: false`. */
export default function LowConfidenceBadge() {
  return (
    <span className="inline-block rounded-full bg-warning-50 px-2 py-0.5 text-xs font-medium text-warning-700">Low confidence</span>
  )
}
