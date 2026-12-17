# Performance notes (Prompt 52)

All numbers below were measured on a production build (`npm run build`, Vite 8 / Rolldown) in this repo.
Nothing here is estimated.

## Budget

Initial JavaScript < 200 KB gzip (target from P52).

## Measured: initial load (JS referenced by `dist/index.html`)

| Chunk | Raw | Gzip |
|---|---|---|
| motion-vendor (framer-motion) | 150.5 KB | 51.9 KB |
| react-vendor | 136.1 KB | 43.7 KB |
| index (app shell) | 55.0 KB | 17.0 KB |
| i18n-vendor | 53.4 KB | 17.2 KB |
| cn (clsx + tailwind-merge) | 29.0 KB | 9.0 KB |
| other small shared chunks | ~36 KB | ~18 KB |
| **Total initial JS** | **~470 KB** | **~158 KB (under budget)** |

Initial CSS: 62.9 KB raw / 11.6 KB gzip.

## What is already split out (not in the initial load)

- Every page is `React.lazy` (`src/routes/pageLoaders.ts`) with a route-shaped skeleton fallback (`RouteSkeleton`).
- Nav links prefetch the next route's chunk on hover/focus.
- Recharts (~360 KB raw / ~105 KB gzip, `ChartTooltip-*.js` plus per-chart chunks) loads only when a chart mounts.
- ImageEditor, HeatmapOverlay, AssistantWidget, CommandPalette, ProductTour are separate lazy chunks.
- Manual vendor groups: `react-vendor`, `motion-vendor`, `i18n-vendor`.

## Decision: no manual `recharts` chunk group

P52 suggests a manual chunk for recharts. It was tried and measured: forcing recharts into a named group made the
entry `index.html` add a `modulepreload` for it (+~130 KB gzip on every first load). It was reverted. Rolldown's
automatic splitting keeps recharts lazy, which is better for first load.

## Decision: no list virtualization

History is server-paginated (10/20/50 rows) and the dashboard shows 5 rows, so virtualization adds complexity
with no measurable benefit.

## Tooling

- `npm run analyze` writes `dist/stats.html` (rollup-plugin-visualizer treemap, gzip + brotli sizes).
- `web-vitals` (CLS, FCP, INP, LCP, TTFB) logs to the console in **dev only** (`src/utils/reportWebVitals.ts`).
- Build limit: `build.chunkSizeWarningLimit = 500`.

## Not measured (honest gaps)

- **Lighthouse (mobile) scores for Landing / Dashboard / Result have NOT been recorded.** No Chrome/Lighthouse was
  available in the environment used for this pass. Run `npm run build && npm run preview`, then Lighthouse in
  Chrome DevTools (mobile, throttled) and paste the scores here.
- No "before" bundle size was captured prior to the P52 work, so a before/after delta cannot be stated truthfully.

## Likely top fixes to verify with Lighthouse

1. framer-motion is the largest initial dependency (~52 KB gzip); consider `LazyMotion` + `domAnimation` features.
2. Pre-load only the Inter weights actually used; Devanagari/Bengali fonts should load only for hi/bn.
3. Ensure LCP element on Landing (hero art) is inline SVG/CSS so it is not blocked by chunk loading.

## P55 re-measurement (production build, gzip)

Initial JS referenced by `dist/index.html`: 16 files, 471.7 KB raw / **157.8 KB gzip** (budget 200 KB). Initial CSS: 58.9 KB raw / 11.1 KB gzip. PWA precache: 159 entries, 1,520 KiB. `vite preview` serves `/`, `/dashboard`, `/scan/result/1` and unknown paths with 200 `text/html` (SPA fallback).

### Lighthouse (mobile) — NOT RECORDED
| Page | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| Landing | not run | not run | not run | not run |
| Dashboard | not run | not run | not run | not run |
| Result | not run | not run | not run | not run |

To record: `npm run build && npm run preview`, open Chrome DevTools > Lighthouse > Mobile. For Dashboard and Result, log in with the demo account first (Lighthouse "Navigation" keeps storage if you untick "Clear storage"), then paste the scores above.

