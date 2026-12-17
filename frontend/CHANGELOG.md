# Changelog

## v1.0.0-prototype (P55)

Frontend prototype with the advanced UI edition. All data comes from the in-browser mock unless `VITE_USE_MOCK=false`.

### Features (P1–P54)
Theming (light/dark, accents, density), motion, landing page, auth and onboarding, dashboard, insights/analytics, weather advisory, scan wizard with image editor and quality meter, result page with severity, alternatives, heatmap, treatment planner, sharing and printing, compare, history with URL-driven filters, disease library, fields, notifications, AI assistant (mock), command palette, product tour, i18n (English, Hindi, Bengali), PWA with offline scan queue, demo tooling (mock builds only).

### Release pass (P55)
- **Fixed:** duplicate React keys on the Result page; classes that were not design tokens and produced no CSS (`border-border`, `ring-primary`, `bg-primary`); chart primary colour now reads the theme token.
- **Design system:** named z-index scale; size/layout tokens replace arbitrary values; ~158 off-palette colour classes mapped to tokens; ~50 raw `<button>` elements migrated to `<Button>` (new `bare` variant, `title`, event-aware `onClick`).
- **Tooling:** `audit:colors` v2, `check:i18n`, `qa:matrix` + `qa:report`, `check` and `verify` scripts.
- **Docs:** regenerated `API_CONTRACT.md` (v1 + v2, status/error codes, backend checklist), README, `QA_MATRIX.md`, `CREDITS.md`, updated `KNOWN_ISSUES.md`, z-index scale in `src/DESIGN_TOKENS.md`.
- **Deployment:** `vercel.json` (SPA rewrite, immutable `/assets` cache) and `netlify.toml`.
