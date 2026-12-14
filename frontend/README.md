# CropCare — Frontend

CropCare is a crop disease detection web app: a user uploads a leaf photo and gets the predicted crop, disease, confidence and treatment guidance. This folder is the **frontend prototype** (Vite + React 18 + TypeScript strict + Tailwind 3.4 + React Router 6 + Zustand).

## Commands

```bash
npm install     # install dependencies
npm run dev     # start dev server (http://localhost:5173)
npm run build   # type-check + production build
```

Copy `.env.example` to `.env` before first run.

## Mock mode (`VITE_USE_MOCK`)

The backend and ML model are not built yet, so with `VITE_USE_MOCK=true` every request made through `src/services/api.ts` is answered by `src/services/mock/mockApi.ts` using the same endpoints and response shapes as the planned FastAPI backend. Pages and components never import mock code directly; they only call `api.ts`. Setting `VITE_USE_MOCK=false` (and `VITE_API_BASE_URL` to the real server) switches to the real backend with no page changes.

Other variables: `VITE_API_BASE_URL` (backend URL), `VITE_MAX_UPLOAD_SIZE_MB` (client-side upload limit).

Design tokens are documented in `src/DESIGN_TOKENS.md`.

## Auth, layout and toasts

- **Forms:** plain `useState` + validators in `src/utils/validation.ts` (client-side UX only; the server is authoritative). Server errors show `ApiError.detail` in an `ErrorBanner` and clear on edit.
- **Auth flow:** register/login → token kept in a local variable → `GET /users/me` with that token → `authStore.login(user, token)` → redirect to the originally requested page (else `/dashboard`). If `/users/me` fails nothing is stored and the user can retry.
- **Layouts:** authenticated pages are `ProtectedRoute → Layout (single Navbar) → page`. `/about` uses `PublicLayout`: the full Navbar when logged in, a simplified logo + "Log in" / "Sign up" bar when logged out. Login/Signup render no navbar. Pages never render their own navbar or `<main>`.
- **Toasts:** `useToastStore().showToast({ type, message })` from any component; `ToastHost` is mounted once in `App.tsx`.
- **Prototype only:** `src/components/DemoAccountHint.tsx` (the "Use demo account" box on Login, shown only in mock mode) can be deleted together with its one use in `Login.tsx`.

## Dashboard and scan page conventions

- **Tables:** always wrapped in `overflow-x-auto` with a min width on the `<table>` (see `RecentScansTable`); History reuses it. Row click goes to the dedicated `/history/:id` route (no modal).
- **Loading / empty / error:** `Skeleton` (+ labelled `role="status"` wrapper), `EmptyState`, `ErrorState` ("Try again"); data is loaded with `useFetch` and an `api.ts` helper.
- **Confidence colours** (`ConfidenceBar`) are presentational only; logic uses the API's `is_confident`.
- **Upload validation** (`utils/fileValidation.ts`) is UX only; the backend is authoritative. Preview object URLs are revoked on replace, clear and unmount.

## Scan → result → feedback flow

- **Analyze:** `NewScan` posts `FormData` (`file`) to `/predict`, shows `Analyzing` for the real request duration, then navigates to `/scan/result/:id` with the prediction in router state. A failure shows the backend `detail` with "Try again" / "Start over". Leaving the page mid-request does not redirect on completion.
- **Result:** `pages/Result.tsx` is shared by `/scan/result/:id` and `/history/:id`. `usePrediction` uses router state when it matches the id, otherwise fetches (so refresh works). The low-confidence banner keys only off `is_confident`. "Healthy plant" is derived from `disease === "Healthy"` because the Prediction contract has no `is_healthy` field.
- **Feedback:** `FeedbackControl` posts to `/predictions/:id/feedback`; a 409 (already submitted) locks the control.
- **Print:** `@media print` in `index.css` hides the navbar and `.no-print` elements and expands every accordion.
- **Demo tools** (`components/DemoTools.tsx`, mock mode only) toggle a simulated server error for the next scan. Delete the file and its one use in `NewScan.tsx` to remove it.

## History, Profile and About

- **History state is in the URL** (`/history?page=2&crop=Tomato&sort_by=confidence&sort_order=asc`, see `hooks/useHistoryQuery.ts`), so Back from `/history/:id` returns to the same view. Changing a filter or sort resets to page 1. Updates replace the history entry.
- **Empty states:** when filters return nothing, an unfiltered request decides between "No scans yet" and "No scans match your current filters".
- **Profile:** name is required; phone and location are optional. A non-empty phone must match `^[0-9+\-\s]{7,15}$`. Save and photo upload are never allowed to run at the same time.
- **About:** copy lives in `src/content/aboutContent.ts`. Replace the `PLACEHOLDER_*` values after training and the prototype notice hides itself.

## Demo and QA

See `DEMO_SCRIPT.md`, `KNOWN_ISSUES.md`, `RESPONSIVE_NOTES.md` and `API_CONTRACT.md`.

Production build (gzip): JS 71.9 kB, CSS 4.7 kB, plus mock chunks of 6.1 kB.

## Environment

Copy `.env.example` to `.env` before running (`copy .env.example .env` in PowerShell). `VITE_USE_MOCK=true` runs the app on built-in sample data with no backend. If `.env` is missing the app tries to reach a real backend at `VITE_API_BASE_URL` and requests to `localhost:8000` will fail. Restart `npm run dev` after editing `.env`.
