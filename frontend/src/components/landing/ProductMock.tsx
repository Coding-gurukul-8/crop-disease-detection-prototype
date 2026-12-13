/**
 * Hero art: a CSS phone frame around an inline-SVG leaf, with the scan-line sweep and a floating
 * result chip. ILLUSTRATIVE ONLY (not a real scan). Animations switch off under reduced motion.
 */
export default function ProductMock() {
  return (
    <figure className="mx-auto w-fit">
      <div className="relative">
        <div className="relative mx-auto h-[26rem] w-52 overflow-hidden rounded-[2.5rem] border-4 border-ink bg-primary-50 shadow-lift dark:bg-primary-900 sm:h-[30rem] sm:w-60">
          <div aria-hidden="true" className="absolute left-1/2 top-2 h-4 w-16 -translate-x-1/2 rounded-pill bg-ink" />
          <svg viewBox="0 0 200 240" className="absolute inset-0 h-full w-full p-6 pt-12" aria-hidden="true">
            <path d="M100 18C46 40 24 110 56 180c14 30 30 42 44 48 14-6 30-18 44-48 32-70 10-140-44-162Z" className="fill-primary-500" />
            <path d="M100 30v196M100 90 66 66M100 90l34-24M100 130 62 104M100 130l38-26M100 170 72 148M100 170l28-22" className="fill-none stroke-primary-800" strokeWidth="3" strokeLinecap="round" />
            <circle cx="78" cy="112" r="9" className="fill-warning-700" />
            <circle cx="122" cy="146" r="11" className="fill-warning-700" />
            <circle cx="96" cy="64" r="6" className="fill-warning-700" />
          </svg>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-5 bottom-8 top-12 rounded-xl2 border-2 border-dashed border-primary-600/60" />
          <div aria-hidden="true" className="absolute inset-x-5 top-12 bottom-8 overflow-hidden">
            <div className="absolute inset-x-0 top-1/2 h-0.5 rounded-pill bg-primary-300 shadow-glow motion-safe:animate-scan-line motion-safe:top-0" />
          </div>
        </div>

        <div className="absolute -right-4 bottom-20 flex items-center gap-2 rounded-pill border border-line bg-surface px-3 py-2 shadow-lift motion-safe:animate-float sm:-right-10">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-warning-500" />
          <span className="text-sm font-semibold text-ink">Early Blight</span>
          <span className="text-sm text-ink-muted">93%</span>
        </div>
      </div>
      <figcaption className="mt-4 text-center text-xs text-ink-subtle">Illustration, not a real scan</figcaption>
    </figure>
  )
}
