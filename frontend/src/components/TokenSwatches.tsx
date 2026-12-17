import ThemeToggle from '@/components/ui/ThemeToggle'

const SWATCHES = [
  'bg-surface', 'bg-surface-muted', 'bg-surface-raised', 'bg-surface-overlay', 'bg-line-strong',
  'bg-hero-gradient', 'bg-leaf-gradient', 'bg-mesh', 'shadow-soft', 'shadow-lift', 'shadow-glow',
  'shadow-inner-line', 'animate-shimmer bg-line', 'animate-float bg-surface', 'animate-pulse-ring bg-surface',
]

export default function TokenSwatches() {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">v2 tokens</h2>
      <ThemeToggle variant="segmented" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {SWATCHES.map((s) => (
          <div key={s} className={`rounded-xl2 border border-line p-4 text-xs text-ink-muted ${s}`}>{s}</div>
        ))}
      </div>
    </section>
  )
}
