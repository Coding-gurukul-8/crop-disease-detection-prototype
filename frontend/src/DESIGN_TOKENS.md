# Design Tokens

Single source of truth for CropCare's look. Defined in `tailwind.config.js`; use these names only (no arbitrary hex in components). Green anchors (`#1B4332`, `#2D6A4F`, `#95D5B2`) come from the project report palette.

## Primary (green)
| Token | Hex | Purpose |
|---|---|---|
| primary-50 | #ECF8F1 | Subtle tinted backgrounds, hover on ghost items |
| primary-100 | #D8F3DC | Selected rows, chips background |
| primary-200 | #B7E4C7 | Borders on tinted areas, drag-over fill |
| primary-300 | #95D5B2 | Report anchor; decorative accents, focus ring tint |
| primary-400 | #74C69D | Progress fill (mid), illustrations |
| primary-500 | #52B788 | Progress fill (high), icons |
| primary-600 | #40916C | Large text / icons / links on white only |
| primary-700 | #2D6A4F | **Primary button background**, active nav link, report anchor |
| primary-800 | #1B4332 | Button hover/pressed, navbar/dark surfaces, report anchor |
| primary-900 | #081C15 | Darkest text on light-green surfaces |

## Neutral (greys, green-tinted)
| Token | Hex | Purpose |
|---|---|---|
| neutral-50 | #F8FAF9 | Page background |
| neutral-100 | #F1F4F2 | Table header, skeleton base |
| neutral-200 | #E3E8E5 | Borders, dividers |
| neutral-300 | #CDD5D0 | Input borders, disabled borders |
| neutral-400 | #9AA5A0 | Placeholder text, disabled text |
| neutral-500 | #6B7771 | Muted/secondary text (large only on white) |
| neutral-600 | #4B5650 | Secondary text |
| neutral-700 | #36403B | Body text on white (minimum for body) |
| neutral-800 | #232B27 | Default body text colour |
| neutral-900 | #151A17 | Headings |

## Semantic
| Token | Hex | Purpose |
|---|---|---|
| success | #2D6A4F | Success toasts, "healthy" badges |
| warning-50 | #FFF8E1 | **Uncertain-result banner** background |
| warning-500 | #F59E0B | Warning icon / low-confidence bar |
| warning-700 | #B45309 | **Uncertain-result banner** text/border |
| danger-50 | #FEF2F2 | Error banner background |
| danger-500 | #EF4444 | Input error border |
| danger-700 | #B91C1C | Error text |
| info | #2563EB | Informational notes, links in prose |

## Typography
- `font-sans`: Inter (400/500/600/700) → `ui-sans-serif`, `system-ui`, `sans-serif`. Loaded via Google Fonts `<link>` in `index.html`.
- Headings use `text-neutral-900`; body is `text-neutral-800`.

## Radius & shadow
- `rounded-card` = 0.75rem; `shadow-card` = `0 1px 3px rgba(8,28,21,.08), 0 1px 2px rgba(8,28,21,.04)`.
- Spacing uses Tailwind's default scale (unchanged).

## Contrast rule
White text is allowed on **primary-700 / 800 / 900 only**. `primary-600` is for large text and icons. Body text on white uses **neutral-700 or darker**.

## v2

- `surface`, `surface-muted`, `surface-raised`, `surface-overlay`: card, page, raised and popover backgrounds.
- `ink`, `ink-muted`, `ink-subtle`, `ink-inverse`: primary, secondary, hint and reversed text.
- `line`, `line-strong`: borders and dividers. All of the above swap values under `.dark`.
- `shadow-soft`, `shadow-lift`, `shadow-glow`, `shadow-inner-line`: resting, hover, focus emphasis, inset border.
- `bg-hero-gradient`, `bg-leaf-gradient`, `bg-mesh`: hero, light wash, decorative backdrop.
- `animate-shimmer`, `float`, `scan-line`, `pulse-ring`, `marquee`, `fade-up`, `gauge-fill`: loading, decoration, scan effect, attention, ticker, entrance, gauge.
- `rounded-xl2`, `rounded-pill`, `max-w-page`.

## Motion

- framer-motion only, via presets in `utils/motion.ts`. Durations 150-300 ms, ease-out.
- No looping animation except spinners and scan effects.
- Reduced motion: `MotionConfig` removes transforms; CSS movement uses `motion-safe:`.
- Lists animate at most 8 rows.
