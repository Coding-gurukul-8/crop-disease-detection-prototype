import i18n from '@/i18n'

const locale = () => ({ en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN' }[i18n.language.split('-')[0]] ?? 'en-IN')
const number = (value: number, options?: Intl.NumberFormatOptions) => new Intl.NumberFormat(locale(), options).format(value)

/** Initials from a display name: first letter of first and last word, uppercased. */
export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const first = words[0]
  if (!first) return '?'
  const last = words.length > 1 ? words[words.length - 1] : undefined
  return (last ? first.charAt(0) + last.charAt(0) : first.charAt(0)).toLocaleUpperCase(locale())
}
/** Confidence is a 0.0–1.0 fraction in data; this is the only place it becomes a percentage. */
export function formatPercent(fraction: number): string {
  return `${number(Math.round(fraction * 100))}%`
}
/** Date formatted using the active UI locale. */
export function formatDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}
const UNITS: { unit: Intl.RelativeTimeFormatUnit; seconds: number }[] = [
  { unit: 'year', seconds: 31_536_000 }, { unit: 'month', seconds: 2_592_000 },
  { unit: 'day', seconds: 86_400 }, { unit: 'hour', seconds: 3_600 }, { unit: 'minute', seconds: 60 },
]
/** Relative time formatted using the active UI locale. */
export function timeAgo(iso: string, now: Date = new Date()): string {
  const then = new Date(iso)
  if (Number.isNaN(then.getTime())) return '—'
  const diff = Math.round((then.getTime() - now.getTime()) / 1000)
  const abs = Math.abs(diff)
  const rtf = new Intl.RelativeTimeFormat(locale(), { numeric: 'always' })
  for (const { unit, seconds } of UNITS) if (abs >= seconds) return rtf.format(Math.trunc(diff / seconds), unit)
  return ({ hi: 'अभी', bn: 'এইমাত্র' } as Record<string,string>)[i18n.language.split('-')[0]] ?? 'just now'
}
/** "1.4 MB" / "320 KB" */
export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${number(bytes / (1024 * 1024), { maximumFractionDigits: 1 })} MB`
  return `${number(Math.max(1, Math.round(bytes / 1024)))} KB`
}
