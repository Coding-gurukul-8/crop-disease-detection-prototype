# CropCare — Frontend (v1.0.0-prototype)

CropCare is a crop disease detection web app: upload a leaf photo, get the predicted crop, disease, confidence and treatment guidance. This folder is the **frontend prototype** (Vite + React 18 + TypeScript strict + Tailwind 3.4 + React Router 6 + Zustand). All data comes from an in-browser mock unless you point it at a backend.

## Features

Auth and onboarding wizard · dashboard · insights (analytics) · weather advisory · scan wizard with image editor and quality meter · result page (severity, alternatives, heatmap, treatment planner, share/print, feedback) · compare scans · history with URL-driven filters · disease library · fields · notifications · assistant (mock LLM) · command palette · product tour · light/dark, accents, density · English/Hindi/Bengali · installable PWA with offline scan queue · mock-only demo tooling.

Screenshots (from the Playwright smoke test; captured before the P55 polish, regenerate with `npm run test:e2e`):

| Desktop 1280 | Phone 375 |
|---|---|
| ![desktop-02-dashboard](e2e/screenshots/desktop-02-dashboard.png) | ![mobile-375-02-dashboard](e2e/screenshots/mobile-375-02-dashboard.png) |
| ![desktop-04-result](e2e/screenshots/desktop-04-result.png) | ![mobile-375-04-result](e2e/screenshots/mobile-375-04-result.png) |
| ![desktop-05-history-filtered](e2e/screenshots/desktop-05-history-filtered.png) | ![mobile-375-05-history-filtered](e2e/screenshots/mobile-375-05-history-filtered.png) |

## Architecture

```mermaid
flowchart LR
  Pages["pages/ + components/"] --> Hooks["hooks/ (useFetch, usePrediction, useHistoryQuery, ...)"]
  Pages --> Stores["store/ (Zustand, persisted)"]
  Hooks --> API["services/api.ts (single chokepoint)"]
  Stores --> API
  API -->|VITE_USE_MOCK=true| Mock["services/mock/mockApi.ts + localStorage"]
  API -->|VITE_USE_MOCK=false| Real["FastAPI at VITE_API_BASE_URL"]
```

Pages and components never import mock code. The contract both sides honour is `API_CONTRACT.md`.

## Folder map

```
src/
  pages/          route components (lazy-loaded via routes/pageLoaders.ts)
  components/     feature components; ui/ = primitives (Button, Modal, Select, ...)
  hooks/          data and behaviour hooks
  services/       api.ts, offline cache/queue, mock/ (mockApi, seed, assistant, advisory, notifications)
  store/          Zustand stores (auth, theme, language, toast, tour, assistant, scan UI)
  utils/          format.ts (confidence/dates), validation, image quality, share card, ...
  locales/        en, hi, bn JSON (9 namespaces)
  content/        About, Help and legal copy
  types/          API contract types (snake_case)
e2e/              Playwright: smoke, a11y (axe), qa-matrix
scripts/          audit-colors, check-i18n, qa-matrix-report, generate-samples
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `preview` | dev server (5173) / typecheck + production build / serve build (4173) |
| `npm run lint` / `typecheck` | oxlint / `tsc -b` |
| `npm run audit:colors` | token and consistency audit (colours, arbitrary values, z-index, icons, buttons, overlays) |
| `npm run check:i18n` | hi/bn keys and placeholders match en |
| `npm test` | Vitest (139 tests) |
| `npm run test:e2e` | Playwright smoke + axe (needs Chromium) |
| `npm run qa:matrix` then `qa:report` | 19 pages x 2 themes x 3 widths x 3 languages |
| `npm run check` | lint + typecheck + audit + i18n + unit tests |
| `npm run verify` | `check` + build + e2e |
| `npm run analyze` | bundle treemap in `dist/stats.html` |

## Environment variables

Copy `.env.example` to `.env`. Vite inlines these at **build** time.

| Variable | Default | Meaning |
|---|---|---|
| `VITE_USE_MOCK` | `true` | `true`: in-browser mock, no backend. `false`: real backend |
| `VITE_API_BASE_URL` | `http://localhost:8000` | Backend origin when the mock is off |
| `VITE_MAX_UPLOAD_SIZE_MB` | `10` | Client-side upload limit |

## Testing

Unit and integration tests run in jsdom against the mock (`npm test`). Browser tests need Chromium: `npx playwright install chromium` (or set `PW_CHROMIUM_PATH`). `e2e/smoke.spec.ts` replays `DEMO_SCRIPT.md`; `e2e/a11y.spec.ts` runs axe including colour contrast; `e2e/qa-matrix.spec.ts` is the visual-QA runner. Status and gaps: `QA_MATRIX.md`, `KNOWN_ISSUES.md`.

## Deployment

The app is a static SPA using `BrowserRouter`, so the host must rewrite every path to `/index.html`. Both configs are in the repo.

**Vercel:** import the repo, set root directory `frontend`, framework Vite (picked up from `vercel.json`). Environment variable `VITE_USE_MOCK=true` for the demo deployment. `vercel.json` adds the rewrite and long-lived immutable caching for `/assets`; `sw.js` and `index.html` are always revalidated.

**Netlify:** base directory `frontend`; `netlify.toml` sets build command, `dist`, the redirect, cache headers and `VITE_USE_MOCK=true`.

Verify locally with `npm run build && npm run preview`. A deployed preview URL has not been produced yet.

## Browser support

Built with Vite's default "baseline widely available" target (current evergreen Chrome, Edge, Firefox and Safari). Tested only in headless Chromium; not tested on Safari, Firefox or real iOS/Android devices. The service worker and install prompt need HTTPS (or localhost).

## Conventions

### Auth, layout and toasts

- **Forms:** plain `useState` + validators in `src/utils/validation.ts` (client-side UX only; the server is authoritative). Server errors show `ApiError.detail` in an `ErrorBanner` and clear on edit.
- **Auth flow:** register/login → token kept in a local variable → `GET /users/me` with that token → `authStore.login(user, token)` → redirect to the originally requested page (else `/dashboard`). If `/users/me` fails nothing is stored and the user can retry.
- **Layouts:** authenticated pages are `ProtectedRoute → Layout (single Navbar) → page`. `/about` uses `PublicLayout`: the full Navbar when logged in, a simplified logo + "Log in" / "Sign up" bar when logged out. Login/Signup render no navbar. Pages never render their own navbar or `<main>`.
- **Toasts:** `useToastStore().showToast({ type, message })` from any component; `ToastHost` is mounted once in `App.tsx`.
- **Prototype only:** `src/components/DemoAccountHint.tsx` (the "Use demo account" box on Login, shown only in mock mode) can be deleted together with its one use in `Login.tsx`.

### Dashboard and scan page conventions

- **Tables:** always wrapped in `overflow-x-auto` with a min width on the `<table>` (see `RecentScansTable`); History reuses it. Row click goes to the dedicated `/history/:id` route (no modal).
- **Loading / empty / error:** `Skeleton` (+ labelled `role="status"` wrapper), `EmptyState`, `ErrorState` ("Try again"); data is loaded with `useFetch` and an `api.ts` helper.
- **Confidence colours** (`ConfidenceBar`) are presentational only; logic uses the API's `is_confident`.
- **Upload validation** (`utils/fileValidation.ts`) is UX only; the backend is authoritative. Preview object URLs are revoked on replace, clear and unmount.

### Scan → result → feedback flow

- **Analyze:** `NewScan` posts `FormData` (`file`) to `/predict`, shows `Analyzing` for the real request duration, then navigates to `/scan/result/:id` with the prediction in router state. A failure shows the backend `detail` with "Try again" / "Start over". Leaving the page mid-request does not redirect on completion.
- **Result:** `pages/Result.tsx` is shared by `/scan/result/:id` and `/history/:id`. `usePrediction` uses router state when it matches the id, otherwise fetches (so refresh works). The low-confidence banner keys only off `is_confident`. "Healthy plant" is derived from `disease === "Healthy"` because the Prediction contract has no `is_healthy` field.
- **Feedback:** `FeedbackControl` posts to `/predictions/:id/feedback`; a 409 (already submitted) locks the control.
- **Print:** `@media print` in `index.css` hides the navbar and `.no-print` elements and expands every accordion.
- **Demo tools** (`components/DemoTools.tsx`, mock mode only) toggle a simulated server error for the next scan. Delete the file and its one use in `NewScan.tsx` to remove it.

### History, Profile and About

- **History state is in the URL** (`/history?page=2&crop=Tomato&sort_by=confidence&sort_order=asc`, see `hooks/useHistoryQuery.ts`), so Back from `/history/:id` returns to the same view. Changing a filter or sort resets to page 1. Updates replace the history entry.
- **Empty states:** when filters return nothing, an unfiltered request decides between "No scans yet" and "No scans match your current filters".
- **Profile:** name is required; phone and location are optional. A non-empty phone must match `^[0-9+\-\s]{7,15}$`. Save and photo upload are never allowed to run at the same time.
- **About:** copy lives in `src/content/aboutContent.ts`. Replace the `PLACEHOLDER_*` values after training and the prototype notice hides itself.

## Reference docs

`API_CONTRACT.md` (backend contract and checklist) · `src/DESIGN_TOKENS.md` (tokens, z-index scale, audit rules) · `QA_MATRIX.md` · `KNOWN_ISSUES.md` · `CHANGELOG.md` · `CREDITS.md` · `DEMO_SCRIPT.md` · `PERFORMANCE.md` · `A11Y_REPORT.md` · `I18N_NOTES.md` · `RESPONSIVE_NOTES.md`.
