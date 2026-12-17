import type { ReactNode } from 'react'
import { cn } from '@/utils/cn'

interface ArtProps {
  className?: string
}

function Art({ className, children }: ArtProps & { children: ReactNode }) {
  return (
    <svg viewBox="0 0 120 96" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn('h-24 w-32 text-primary-600 dark:text-primary-300', className)}>
      <ellipse cx="60" cy="86" rx="44" ry="6" className="fill-line" stroke="none" />
      {children}
    </svg>
  )
}

const LEAF = 'M38 68C34 40 52 22 86 22c0 34-20 52-48 46Zm0 0 28-28'

export const EmptyScans = (p: ArtProps) => (
  <Art {...p}><path d={LEAF} /><path d="M20 26V14h12M88 14h12v12M100 66v12H88M32 78H20V66" /></Art>
)
export const NoResults = (p: ArtProps) => (
  <Art {...p}><circle cx="54" cy="42" r="26" /><path d="m73 61 18 18M45 42h18" /></Art>
)
export const ErrorLeaf = (p: ArtProps) => (
  <Art {...p}><path d={LEAF} /><circle cx="88" cy="64" r="14" className="fill-surface" /><path d="M88 57v8M88 71v.5" /></Art>
)
export const NotFoundField = (p: ArtProps) => (
  <Art {...p}><path d="M12 78q48-18 96 0M36 72V54m0 8q-12 0-14-12 14 0 14 12M84 72V54m0 8q12 0 14-12-14 0-14 12" /><path d="M50 22q10-12 20 0c0 10-10 9-10 20M60 52v.5" /></Art>
)
export const OfflineCloud = (p: ArtProps) => (
  <Art {...p}><path d="M36 66a16 16 0 0 1 2-32 22 22 0 0 1 42 4 14 14 0 0 1 2 28ZM28 14l64 64" /></Art>
)
export const ScanLeaf = (p: ArtProps) => (
  <Art {...p}><path d={LEAF} /><path d="M18 46h84" strokeDasharray="6 6" /></Art>
)
export const SuccessCheckLeaf = (p: ArtProps) => (
  <Art {...p}><path d={LEAF} /><circle cx="88" cy="64" r="14" className="fill-surface" /><path d="m81 64 5 5 9-10" /></Art>
)
