/** Initials from a display name: first letter of first and last word, uppercased. */
export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const first = words[0]
  if (!first) return '?'
  const last = words.length > 1 ? words[words.length - 1] : undefined
  const initials = last ? first.charAt(0) + last.charAt(0) : first.charAt(0)
  return initials.toUpperCase()
}

/** Confidence is a 0.0–1.0 fraction in data; this is the only place it becomes a percentage. */
export function formatPercent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`
}

/** "12 Dec 2026" */
export function formatDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

const UNITS: { unit: Intl.RelativeTimeFormatUnit; seconds: number }[] = [
  { unit: 'year', seconds: 31_536_000 },
  { unit: 'month', seconds: 2_592_000 },
  { unit: 'day', seconds: 86_400 },
  { unit: 'hour', seconds: 3_600 },
  { unit: 'minute', seconds: 60 },
]

/** "2 hours ago" */
export function timeAgo(iso: string, now: Date = new Date()): string {
  const then = new Date(iso)
  if (Number.isNaN(then.getTime())) return '—'
  const diff = Math.round((then.getTime() - now.getTime()) / 1000)
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'always' })
  const abs = Math.abs(diff)
  for (const { unit, seconds } of UNITS) {
    if (abs >= seconds) return rtf.format(Math.trunc(diff / seconds), unit)
  }
  return 'just now'
}

/** "1.4 MB" / "320 KB" */
export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}
