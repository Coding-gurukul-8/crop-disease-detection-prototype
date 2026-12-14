# Crop Disease Detection — Frontend Prototype Prompt Library

> **EDITION 2 — 55 PROMPTS.** Prompts P1–P20 below are unchanged. P21–P55 (Advanced UI Edition) start at the "ADVANCED EDITION" heading further down. Run order: P1–P19 → P21–P55 → P20 (only when the backend exists).

**Goal:** a complete, demo-ready frontend (all of Phase 3, Prompts 111–165) that runs **without** the backend or ML model, using a mock API layer. When the real FastAPI backend and model exist, flip one environment flag and nothing else changes.

**How to use:** paste ONE prompt at a time into Claude (Claude Code / Claude chat with ZIP). Each prompt is cumulative: it builds on the previous prompt's output. Do not skip or reorder. After each prompt, run the Acceptance Criteria checks before moving on.

**Coverage map (old → new):** 111–112 → P1 · 113 → P2 · 114–116 → P3 · 118 → P4 · 119 → P5 · 117, 124 → P6 · 120–123, 125–126 → P7 · 160, 162 → P8 · 127–134 → P9 · 135–137, 141 → P10 · 138–140, 142 → P11 · 143–147 → P12 · 148, 158 (toast) → P13 · 149–153 → P14 · 154–159 → P15 · 161 → P16 · 163 → P17 · 164 → P18 · 165 → P19 · swap-over → P20

---

## GLOBAL CONVENTIONS (paste once at the start of every new Claude session)

```
PROJECT: CropCare — crop disease detection web app (frontend prototype, mock data).
STACK: Vite + React 18 + TypeScript (strict) + Tailwind CSS 3.4 + React Router v6 (BrowserRouter/Routes, used consistently) + Zustand (persist).
FOLDER: all work inside frontend/. Source in frontend/src/{components/, components/ui/, pages/, services/, services/mock/, store/, hooks/, assets/, types/, utils/}.
MOCK MODE: VITE_USE_MOCK=true means every call in services/api.ts is answered by services/mock/mockApi.ts. Pages and components NEVER import mock code directly — they only call api.ts helpers. This is the single rule that makes the later backend swap a one-line change.
CONTRACT: the mock must return EXACTLY the shapes in the API CONTRACT below. Field names are snake_case exactly as written.
CONFIDENCE: always a 0.0–1.0 fraction in data; multiply by 100 only at display time via utils/format.ts.
DATES: ISO strings in data; display via one helper formatDate()/timeAgo() in utils/format.ts, used everywhere.
STYLING: only design-token classes (primary-*, neutral-*, etc). No arbitrary hex values in components. Every clickable action uses <Button>.
RULES: TypeScript strict, no `any`, no unused code, no leftover Vite boilerplate. Return complete files, not snippets. After finishing, list every file created/changed and the commands to run it.

API CONTRACT (mock now, FastAPI later)
POST /auth/register   {name,email,password,phone?,location?}            -> {access_token, token_type}
POST /auth/login      {email,password}                                  -> {access_token, token_type}
GET  /users/me                                                          -> UserProfile
PUT  /users/me        {name?,phone?,location?,preferred_crops?}         -> UserProfile
POST /users/me/photo  multipart field "file"                            -> UserProfile
GET  /users/me/stats                                                    -> {total_scans, diseases_detected, healthy_confirmed}
POST /predict         multipart field "file"                            -> Prediction
GET  /predictions/history?page&page_size&crop&disease&sort_by&sort_order-> {items: Prediction[], total, page, page_size, total_pages}
GET  /predictions/{id}                                                  -> Prediction
POST /predictions/{id}/feedback {is_correct, actual_disease?, comment?} -> {id, prediction_id, is_correct}
GET  /diseases                                                          -> Disease[]   (public)
Errors (non-2xx): {detail: string, error_code: string}

UserProfile: {id, name, email, phone|null, location|null, profile_photo_url|null, preferred_crops: string[], created_at, last_login_at|null}
Prediction:  {id, crop, disease, confidence, is_confident, image_url|null, created_at, disease_info: {description, symptoms: string[], prevention: string[], management: string[]}}
Disease:     {id, crop, disease, is_healthy, description, symptoms: string[], prevention: string[], management: string[]}
```

---

# PHASE A — FOUNDATION

## Prompt 1 — Initialize the Frontend Project (Vite + React + TS + Tailwind + Router + Zustand)

**Do:** Create the `frontend/` project, install the full toolchain, set up the folder structure, environment files, and verify everything renders.

**Context & Why:** Every later prompt assumes this exact toolchain. Tailwind is pinned to v3.4 so `tailwind.config.js` and `npx tailwindcss init -p` work exactly as the rest of this library expects (Tailwind v4 has no config file by default and would break Prompt 2). Strict TypeScript catches API-contract mismatches at compile time, which matters because the mock layer and the future real backend must share one contract.

**Requirements:**
1. Run from the repo root:
   ```
   npm create vite@latest frontend -- --template react-ts
   cd frontend
   npm install
   npm install react-router-dom zustand
   npm install -D tailwindcss@3.4 postcss autoprefixer
   npx tailwindcss init -p
   ```
2. `tailwind.config.js`: set `content: ["./index.html", "./src/**/*.{ts,tsx}"]`. (Colors/fonts are added in Prompt 2.)
3. Replace the contents of `src/index.css` with only:
   ```
   @tailwind base;
   @tailwind components;
   @tailwind utilities;
   ```
   and make sure `src/main.tsx` imports `./index.css`.
4. Confirm `tsconfig.app.json` (or `tsconfig.json`) has `"strict": true`. Also add path alias `@/*` → `src/*` in both `tsconfig` and `vite.config.ts` (`resolve.alias`) and use it for imports from now on.
5. Create these folders (empty is fine, add `.gitkeep`): `src/components/ui`, `src/pages`, `src/services/mock`, `src/store`, `src/hooks`, `src/assets`, `src/types`, `src/utils`.
6. Delete all Vite starter boilerplate: `App.css`, `src/assets/react.svg`, `public/vite.svg`, the counter example in `App.tsx`. `App.tsx` should become a minimal component rendering `<h1 className="text-2xl font-bold text-red-500">CropCare setup OK</h1>` (temporary smoke test, removed in Prompt 6).
7. Create `frontend/.env.example` and a copy `frontend/.env`:
   ```
   VITE_USE_MOCK=true
   VITE_API_BASE_URL=http://localhost:8000
   VITE_MAX_UPLOAD_SIZE_MB=10
   ```
   Add `.env` to `.gitignore` (keep `.env.example` committed). Create `src/vite-env.d.ts` typings for these three variables via `interface ImportMetaEnv`.
8. Update `index.html`: `<title>CropCare — Crop Disease Detection</title>`, `lang="en"`, viewport meta tag present.
9. Add `README.md` inside `frontend/` with: what the project is, `npm install` / `npm run dev` / `npm run build` commands, and a one-paragraph explanation of mock mode (`VITE_USE_MOCK`).
10. Run `npm run build` and fix every TypeScript/ESLint error before finishing.

**Acceptance Criteria:**
- [ ] `npm run dev` starts and the page shows the red-500 heading (proves Tailwind works).
- [ ] `npm run build` passes with zero errors.
- [ ] `strict: true` confirmed in tsconfig; `@/` alias imports work.
- [ ] `react-router-dom`, `zustand`, `tailwindcss@3.4` visible in `package.json`.
- [ ] `src/` contains only the intentional folders plus `main.tsx`, `App.tsx`, `index.css`, `vite-env.d.ts`.

**Must Not Break:** N/A — new subproject. It must live in `frontend/` at the repo root. Output the full tree and every config file's final contents.

---

## Prompt 2 — Design Tokens (Tailwind theme + Fonts + DESIGN_TOKENS.md)

**Do:** Configure the project's visual identity as Tailwind tokens and document them.

**Context & Why:** This is the single source of truth for the look of the app. Every later component pulls from these names. The green anchors reuse the project report's palette (`#1B4332`, `#2D6A4F`, `#95D5B2`) so the app, report and presentation look like one product.

**Requirements:**
1. In `tailwind.config.js` → `theme.extend.colors` add:
   - `primary`: `50 #ECF8F1, 100 #D8F3DC, 200 #B7E4C7, 300 #95D5B2, 400 #74C69D, 500 #52B788, 600 #40916C, 700 #2D6A4F, 800 #1B4332, 900 #081C15`
   - `neutral` scale (extend, don't replace): `50 #F8FAF9, 100 #F1F4F2, 200 #E3E8E5, 300 #CDD5D0, 400 #9AA5A0, 500 #6B7771, 600 #4B5650, 700 #36403B, 800 #232B27, 900 #151A17`
   - semantic: `success #2D6A4F`, `warning` (50 `#FFF8E1`, 500 `#F59E0B`, 700 `#B45309`), `danger` (50 `#FEF2F2`, 500 `#EF4444`, 700 `#B91C1C`), `info #2563EB`.
2. `fontFamily.sans`: `["Inter", "ui-sans-serif", "system-ui", "sans-serif"]`; load Inter (weights 400/500/600/700) via Google Fonts `<link>` in `index.html` with `preconnect`.
3. Keep Tailwind's default spacing scale. Add `borderRadius.card: "0.75rem"` and `boxShadow.card: "0 1px 3px rgba(8,28,21,0.08), 0 1px 2px rgba(8,28,21,0.04)"`.
4. In `index.css` (inside `@layer base`): `body` gets `bg-neutral-50 text-neutral-800 font-sans antialiased`; headings get `text-neutral-900`.
5. Contrast rule (write it in the doc): white text is allowed on `primary-700/800/900` only; `primary-600` is for large text/icons; body text on white uses `neutral-700+`.
6. Create `src/DESIGN_TOKENS.md` listing every token: name, hex, and purpose (e.g. `primary-700` = primary button background; `warning-50/700` = uncertain-result banner).
7. Temporarily render a swatch grid in `App.tsx` showing all primary/neutral/semantic tokens and the Inter font sample to verify visually (removed in Prompt 6).

**Acceptance Criteria:**
- [ ] `bg-primary-700` renders `#2D6A4F`; `bg-primary-800` renders `#1B4332`.
- [ ] Inter font is actually applied (check in devtools Computed → font-family).
- [ ] `DESIGN_TOKENS.md` lists every custom token.
- [ ] Default Tailwind utilities (e.g. `p-4`, `text-red-500`) still work.

**Must Not Break:** Prompt 1's build and aliases.

---

## Prompt 3 — UI Primitives: Button, Card, Input, Avatar, Spinner

**Do:** Build the five reusable components in `src/components/ui/`, plus a temporary `/__ui` showcase route/section to verify them.

**Context & Why:** Every screen is composed from these. Building them once, with no page-specific logic, keeps the whole app consistent and lets the college demo look polished.

**Requirements:**
1. `Spinner.tsx` — `{ size?: "sm"|"md"|"lg"; className?: string }`, pure Tailwind `animate-spin` ring in `primary-600`, `role="status"` and `aria-label="Loading"` (plus `sr-only` text).
2. `Button.tsx` — `{ variant?: "primary"|"secondary"|"ghost"; size?: "sm"|"md"|"lg"; disabled?: boolean; loading?: boolean; onClick?: () => void; children; type?: "button"|"submit"; className?: string; fullWidth?: boolean }`.
   - primary: `bg-primary-700 hover:bg-primary-800 text-white`; secondary: outlined `border-primary-700 text-primary-700 hover:bg-primary-50`; ghost: text-only `text-neutral-600 hover:bg-neutral-100`.
   - `loading` shows `<Spinner size="sm">` inside the button, blocks clicks, **keeps the same width/height** (render the label invisible with `invisible` and overlay the spinner absolutely, so there is no layout shift).
   - `disabled`: `opacity-50 cursor-not-allowed`, and the handler must truly not fire. Minimum touch height 44px for `md`/`lg`. Visible focus ring (`focus-visible:ring-2 ring-primary-500 ring-offset-2`).
3. `Card.tsx` — `{ children; className?: string }`, `bg-white rounded-card shadow-card border border-neutral-200 p-5`.
4. `Input.tsx` — `{ label: string; type?: string; value: string; onChange: (value: string) => void; error?: string; placeholder?: string; required?: boolean; name?: string; autoComplete?: string }`. Label linked with `htmlFor`/`useId`, red border + `text-danger-700` message below when `error` is set, `aria-invalid` and `aria-describedby` wired. For `type="password"` add a show/hide toggle.
5. `Avatar.tsx` — `{ photoUrl?: string | null; name: string; size?: "sm"|"md"|"lg" }`. Non-empty `photoUrl` → `<img alt={name}>` rounded-full object-cover; otherwise initials in a `bg-primary-700 text-white` circle. Initials: first letter of first and last word, uppercased; a single-word name gives one letter; empty/whitespace name gives `?`. Never crash on `split(" ")[1]` being undefined. Put this logic in `utils/format.ts` as `getInitials(name)`.
6. Create `src/utils/format.ts` now with: `getInitials`, `formatPercent(fraction)` → `"87%"` (rounded), `formatDate(iso)` → `"12 Dec 2026"` (en-IN), `timeAgo(iso)` → `"2 hours ago"` (use `Intl.RelativeTimeFormat`).
7. Add a temporary `src/pages/UiShowcase.tsx` at route `/__ui` showing every variant/size/state. (Wire the route in `App.tsx` with a minimal `<BrowserRouter>`; Prompt 6 does the real router.)

**Acceptance Criteria:**
- [ ] All 3 button variants look distinct; loading doesn't change button size; disabled never calls onClick.
- [ ] Input shows/clears error as the prop changes.
- [ ] Avatar handles: valid URL, `null`, `""`, one-word name, two-word name, empty name.
- [ ] `npm run build` passes.

**Must Not Break:** Uses only Prompt 2 tokens, no arbitrary hex.

---

## Prompt 4 — Types, Mock Database, Mock API & the `api.ts` Wrapper

**Do:** Create the shared TypeScript types, the seeded mock data, the in-browser mock backend, and the single `api.ts` chokepoint that routes to mock or real.

**Context & Why:** This is the heart of the prototype strategy. `api.ts` is the only place pages call. In mock mode it dispatches to `mockApi.ts`, which behaves like the future FastAPI (delays, auth, validation, pagination, error shapes). The real-network branch is also fully written now, so the swap in Prompt 20 is just `VITE_USE_MOCK=false`.

**Requirements:**
1. `src/types/index.ts`: `UserProfile`, `Token`, `DiseaseInfo`, `Disease`, `Prediction`, `PaginatedPredictions`, `UserStats`, `FeedbackCreate`, `ApiErrorBody`, exactly matching the API CONTRACT.
2. `src/services/api.ts`:
   - `export class ApiError extends Error { status: number; detail: string; errorCode: string }`.
   - `apiRequest<T>(path, options?)`: reads token from `useAuthStore.getState().token` (Prompt 5 creates the store; until then read `localStorage["crop-disease-auth"]` and add a `// TODO` to switch). Adds `Authorization: Bearer` only when a token exists. Sets `Content-Type: application/json` **only** when body is not `FormData`. Parses JSON; non-2xx throws `ApiError` with `detail`/`error_code`. A network failure (fetch throws `TypeError`) throws `ApiError` with `status: 0`, `errorCode: "NETWORK_ERROR"`, detail `"Unable to reach the server. Please check your connection and try again."`.
   - Helpers: `apiGet<T>`, `apiPost<T>`, `apiPut<T>`, `apiPostFormData<T>`.
   - If `import.meta.env.VITE_USE_MOCK === "true"`, `apiRequest` calls `mockRequest(method, path, body, token)` instead of `fetch`.
3. `src/services/mock/seed.ts` — **placeholder** disease data (clearly commented "replace with ml/models/class_names.json + real descriptions later"). 8 classes: Tomato (Early Blight, Late Blight, Healthy), Potato (Early Blight, Late Blight, Healthy), Corn (Common Rust, Healthy). Each has a realistic description and 3–4 item arrays for symptoms/prevention/management. Also seed a demo user `demo@cropcare.app` / `Demo@1234` ("Demo Farmer", location "Kolkata, West Bengal", preferred_crops `["Tomato","Potato"]`) and ~14 past predictions spread over the last 30 days with mixed crops, a few `is_confident:false`, image_url `null` (placeholder graphic shown) .
4. `src/services/mock/mockDb.ts` — a tiny persistent store over `localStorage` (keys `cropcare-mock-users`, `cropcare-mock-predictions`, `cropcare-mock-feedback`), `resetMockDb()` re-seeds, auto-seeds on first run. Tokens are fake: `mock.<userId>.<timestamp>`.
5. `src/services/mock/mockApi.ts` — `mockRequest(method, path, body, token)`:
   - Artificial latency 350–800 ms (predict: 1800–2800 ms so the Analyzing screen is visible).
   - Implement every route in the CONTRACT with the real behaviours: register (409 `EMAIL_ALREADY_EXISTS`, "Email is already registered"), login (401 `INVALID_CREDENTIALS`, **identical** message "Incorrect email or password" for unknown email and wrong password), 401 `NOT_AUTHENTICATED` when a protected route has no/invalid token, `/users/me` update (email can never change), photo (validate type/size → 400/413; resize to ≤ 320px via canvas and store as data URL), stats computed from the user's predictions (`diseases_detected` = non-healthy, `healthy_confirmed` = healthy), history with `page`, `page_size`, `crop`, `disease`, `sort_by ∈ {created_at, confidence}`, `sort_order ∈ {asc, desc}` (invalid values → 422), 404 for another user's or missing prediction id, feedback (one per prediction, else 409), `/diseases` public.
   - `POST /predict`: validate file type (jpeg/png/webp → else 415 `UNSUPPORTED_MEDIA_TYPE`) and size (→ 413). Pick the result deterministically from the filename for demos: filename containing `uncertain` → confidence 0.41–0.62 and `is_confident:false`; containing `healthy` → a Healthy class; containing `tomato`/`potato`/`corn` → that crop; otherwise a random class with confidence 0.78–0.98. `CONFIDENCE_THRESHOLD = 0.70` lives in one constant. Resize the uploaded image to ≤ 480px and store as data URL in `image_url`. Persist the prediction and return it with a real `id`.
   - Optional demo toggle: `localStorage["cropcare-mock-fail-next"] = "true"` makes the next predict throw 500 `INFERENCE_FAILED` once (used to demo error handling).
6. Passwords in the mock may be stored as plain strings but add a comment `// MOCK ONLY — the real backend hashes passwords`.

**Acceptance Criteria:**
- [ ] From the browser console / a temporary test button, `apiPost('/auth/login', {email:'demo@cropcare.app', password:'Demo@1234'})` returns a Token; wrong password returns the 401 with the generic message.
- [ ] `GET /predictions/history?page=1&page_size=5&sort_by=created_at&sort_order=desc` returns 5 items, newest first, with correct `total`/`total_pages`.
- [ ] FormData upload through `apiPostFormData('/predict', fd)` works and sends no forced JSON content type in real mode.
- [ ] `npm run build` passes with no `any`.

**Must Not Break:** No page or component may import from `services/mock/*`; only `api.ts` does.

---

## Prompt 5 — Zustand Auth Store

**Do:** Create `src/store/authStore.ts` with persisted auth state and connect `api.ts` to it.

**Requirements:**
1. Shape: `{ user: UserProfile | null; token: string | null; isAuthenticated: boolean; login(user, token); logout(); setUser(user) }`.
2. `persist` middleware, storage key `"crop-disease-auth"`, persisting only `user`, `token`, `isAuthenticated`.
3. `login` sets all three in one action; `logout` resets all three and also clears the mock-independent state (use `useAuthStore.persist.clearStorage()` after reset); `setUser` changes only `user`.
4. Update `api.ts` to read the token from `useAuthStore.getState().token` and delete the temporary localStorage read and TODO from Prompt 4. If any API call returns 401 `NOT_AUTHENTICATED` while a token exists, call `logout()` automatically (expired/invalid session).
5. Add a small `useAuth()` hook in `src/hooks/useAuth.ts` returning `{ user, isAuthenticated }` with individual selectors (avoid re-rendering on unrelated store changes).

**Acceptance Criteria:**
- [ ] After `login()` a page refresh keeps the user logged in.
- [ ] After `logout()` `localStorage["crop-disease-auth"]` no longer holds a user/token.
- [ ] `setUser()` leaves `token` and `isAuthenticated` untouched.

**Must Not Break:** `UserProfile` type from Prompt 4 stays the only definition.

---

## Prompt 6 — Routing, ProtectedRoute & Page Stubs

**Do:** Build the real app routing with route guards and placeholder pages.

**Requirements:**
1. `App.tsx` with `<BrowserRouter><Routes>` (remove the Prompt 1–3 smoke-test content and the `/__ui` route is kept only when `import.meta.env.DEV`).
2. Routes: `/login`, `/signup`, `/dashboard`, `/scan`, `/scan/result/:id`, `/history`, `/history/:id`, `/profile`, `/about`, `/` (redirect to `/dashboard` when authenticated else `/login`), `*` → `NotFound` page with a link home.
3. `/history/:id` and `/scan/result/:id` must both render the same `Result` page component (Prompt 12 builds it; stub now).
4. `ProtectedRoute.tsx` as a layout route using `<Outlet />`: unauthenticated → `<Navigate to="/login" replace state={{ from: location }} />`. Decision (document in a comment): preserve the originally requested URL and return the user there after login.
5. A `PublicOnlyRoute` for `/login` and `/signup`: authenticated users get redirected to `/dashboard`.
6. `/about` is public. Create all page files as minimal stubs (`pages/Login.tsx`, `Signup.tsx`, `Dashboard.tsx`, `NewScan.tsx`, `Result.tsx`, `History.tsx`, `Profile.tsx`, `About.tsx`, `NotFound.tsx`).

**Acceptance Criteria:**
- [ ] Logged out: `/dashboard`, `/scan`, `/history`, `/profile` redirect to `/login`; `/about`, `/login`, `/signup` load.
- [ ] Logged in (set manually via devtools/store): protected pages render; `/login` redirects to `/dashboard`.
- [ ] Unknown path shows the Not Found page.

**Must Not Break:** Prompt 5 store and Prompt 3 components.

---

# PHASE B — AUTH & LAYOUT

## Prompt 7 — Signup, Login, Validation, Server Errors, Redirect & Logout Logic

**Do:** Build both auth pages end-to-end against the (mock) API.

**Requirements:**
1. `Signup.tsx`: fields name, email, password, confirm password (client-only), phone (optional), location (optional) using `Input`; link "Already have an account? Log in". `Login.tsx`: email, password; link "Don't have an account? Sign up". Centered card layout with the CropCare logo/wordmark and a short tagline. Show a small "Demo account: demo@cropcare.app / Demo@1234" hint box on the login page, with a "Use demo account" button that fills the fields (prototype convenience, easy to remove).
2. Pick **one** form approach and use it for all forms in the app: plain `useState` + a `validate()` function in `src/utils/validation.ts` (`validateEmail`, `validatePassword`, `validateName`). Rules: required, email regex, password ≥ 8 chars with at least one letter and one number (mirror the backend rule; comment that the server is authoritative).
3. Invalid input → field-level errors via `Input.error`, **no API call**.
4. Submit calls `/auth/register` or `/auth/login` with exactly the contract field names. On success: store the token temporarily in a local variable, call `GET /users/me` with it, then `authStore.login(user, token)`, then `navigate(from ?? "/dashboard", { replace: true })`. If `GET /users/me` fails, do **not** call `login()`; show an error and let the user retry.
5. Server errors: show `ApiError.detail` in a red banner above the submit button. For `EMAIL_ALREADY_EXISTS` also show a "Log in instead" link. For login failures show only the backend's generic message — never add hints distinguishing wrong email vs wrong password. Error clears as soon as the user edits any field.
6. Buttons use `loading` while submitting; Enter key submits.
7. `src/hooks/useLogout.ts`: `useLogout()` returns `handleLogout` which calls `authStore.logout()` then `navigate("/login", { replace: true })`. (Navbar uses it in Prompt 8; add a temporary Logout button on the Dashboard stub to test now.)

**Acceptance Criteria:**
- [ ] Sign up a new user → lands on `/dashboard`, store holds token and full profile.
- [ ] Duplicate email shows "Email is already registered" (from the mock backend).
- [ ] Wrong password and unknown email show the identical message.
- [ ] Empty/malformed fields make no network request (verify in the Network tab / console).
- [ ] Logout clears storage and `/dashboard` redirects back to `/login`.

**Must Not Break:** Prompt 6 guards; uses only `api.ts`.

---

## Prompt 8 — Navbar, Layout Wrapper & Toast System

**Do:** Build the persistent navigation, the shared layout, and the app-wide toast notifications.

**Requirements:**
1. `Navbar.tsx`: logo/name left; `NavLink`s (Dashboard, Scan, History, Profile, About) with active-state styling; right side `Avatar` (clickable) opening a dropdown with "Profile" and "Logout" (uses `useLogout`). Dropdown closes on outside click and `Escape`. On mobile (< `md`) the links collapse into a hamburger menu panel; touch targets ≥ 44px.
2. `Layout.tsx`: `Navbar` + `<main className="mx-auto max-w-6xl px-4 sm:px-6 py-6">` with `<Outlet />`. Nest it inside `ProtectedRoute` for dashboard/scan/history/profile.
3. `/about` decision (document it): about uses a `PublicLayout` that shows the full Navbar when logged in and a simplified bar (logo + "Log in" / "Sign up") when logged out. Login/Signup render **no** navbar.
4. Remove the temporary logout button from Prompt 7.
5. Toast system: `src/store/toastStore.ts` (Zustand, no persistence) with `showToast({ type: "success"|"error"|"info", message })`, auto-dismiss after 4 s, and `src/components/ui/ToastHost.tsx` mounted once in `App.tsx` (fixed top-right on desktop, top-center on mobile, `role="status"`/`aria-live="polite"`, manual dismiss "×"). This is THE toast pattern for the whole app.

**Acceptance Criteria:**
- [ ] One navbar on every authenticated page, correct active link highlight, working dropdown + logout.
- [ ] Mobile hamburger works.
- [ ] `showToast` from any component displays and auto-dismisses.
- [ ] No page renders its own navbar.

**Must Not Break:** ProtectedRoute composition (no duplicate navbars).

---

# PHASE C — CORE SCREENS

## Prompt 9 — Personalized Dashboard

**Do:** Build the full Dashboard: greeting, avatar, stats, recent scans, CTA, states, responsive layout.

**Requirements:**
1. Header: `Welcome back, {user.name}!` with `Avatar` (props straight from the store) and a prominent `+ New Scan` primary `Button` linking to `/scan`. No redundant `/users/me` call on mount (store is the source).
2. `components/StatsCard.tsx` `{ label; value: number; icon?: ReactNode }` on `Card`. Three cards (Total Scans, Diseases Detected, Healthy Confirmed) from `GET /users/me/stats`. Grid `grid-cols-1 sm:grid-cols-3`.
3. `components/ConfidenceBar.tsx` `{ confidence: number }` (0–1 fraction): horizontal bar + `%` label; color thresholds documented in a comment — `>= 0.85` primary-600, `0.70–0.85` warning-500, `< 0.70` danger-500 (use the same 0.70 meaning as the mock's threshold but note the real `is_confident` flag always wins in logic; color is presentational only).
4. `components/RecentScansTable.tsx`: `GET /predictions/history?page=1&page_size=5&sort_by=created_at&sort_order=desc`; columns thumbnail (placeholder icon when `image_url` is null), crop, disease, `ConfidenceBar`, `timeAgo(created_at)`; rows with `is_confident:false` get a small amber "Low confidence" badge. Each row is clickable → `/history/:id` (decision: dedicated route, documented). Table wrapped in `overflow-x-auto` on narrow screens (this is the app-wide table rule: horizontal-scroll wrapper, used again in History).
5. States: skeleton/spinner while loading (stats + table separately), empty state "No scans yet — start your first scan" with a CTA button, error state with a "Try again" button (shared `components/ui/ErrorState.tsx` and `EmptyState.tsx` — create them here and reuse everywhere).
6. Responsive at 375/414/768/1280: no horizontal page overflow, CTA stays visible near the top.

**Acceptance Criteria:**
- [ ] Demo user sees real stats and 5 recent scans; a brand-new user sees zeros and the empty state.
- [ ] Two different users see two different greetings/data.
- [ ] Clicking a row navigates to `/history/<that id>`.

**Must Not Break:** Layout/Navbar from Prompt 8.

---

## Prompt 10 — NewScan: Picker, Preview, Validation & Camera Placeholder

**Do:** Build the scan page's pre-upload experience.

**Requirements:**
1. `NewScan.tsx` large drop zone ("Drag and drop a leaf photo here, or click to browse") with native `onDragOver/onDragLeave/onDrop`, hidden `<input type="file" accept="image/jpeg,image/png,image/webp">`, keyboard accessible (Enter/Space opens the picker), visible drag-over styling. **On mobile the primary button is a big "Choose a photo" `Button`** (drag/drop text hidden below `md`), so touch users get a first-class path.
2. Validation (`utils/fileValidation.ts`): allowed types jpeg/png/webp; max size from `VITE_MAX_UPLOAD_SIZE_MB`. Specific messages: "Please upload a JPEG, PNG, or WEBP image" / "File is too large — please upload an image under 10MB". Invalid file → show error, no preview, no upload. Comment: UX convenience only; the backend is authoritative.
3. Preview via `URL.createObjectURL`; revoke on clear, on replacement, and on unmount (`useEffect` cleanup). "Choose a different photo" clears everything.
4. Tips card beside/below: "Take a clear photo of a single leaf", "Use natural light", "Fill the frame", "Avoid blur".
5. Disabled secondary `Button` "Open Camera" with tooltip/caption "Camera capture coming soon" (no functionality).
6. An "Analyze" primary `Button` is shown only when a valid file is selected (wired in Prompt 11).

**Acceptance Criteria:**
- [ ] Drag-drop and click-to-browse both select; drag-over styling works.
- [ ] A PDF and an oversized image are rejected with clear messages; a valid image previews.
- [ ] No object-URL leak across repeated select/clear cycles.

**Must Not Break:** Prompts 3, 8 components.

---

## Prompt 11 — Predict Flow: Analyzing Screen, Errors & Redirect

**Do:** Wire "Analyze" to `POST /predict` with the loading screen, error handling and navigation.

**Requirements:**
1. On submit build `FormData` with field name `file`, call `apiPostFormData<Prediction>("/predict", fd)`.
2. `components/Analyzing.tsx`: full content-area state with large `Spinner`, "Analyzing your photo…" and a rotating sub-message every 2 s ("Checking leaf texture…", "Comparing with known diseases…", "Preparing recommendations…"). No navigation controls during the request; the real in-flight time drives the screen (no fake timers beyond the mock's own latency). Controlled by an `isAnalyzing` boolean in `NewScan`.
3. Success → `navigate("/scan/result/" + prediction.id, { state: { prediction } })` (Result uses the state if present, else fetches by id — refresh must work).
4. Error → leave Analyzing, show `ErrorState`-style banner on the NewScan page with the backend `detail`; network errors show the NETWORK_ERROR message. Provide "Try again" (re-submit the same file) and "Start over" (clear selection) buttons. Handle double-submit (ignore clicks while analyzing).
5. Demo hook: add a small, discreet "Demo tools" `<details>` at the bottom of NewScan, visible only when `VITE_USE_MOCK === "true"`: a checkbox "Simulate server error on next scan" that sets `localStorage["cropcare-mock-fail-next"]`, plus a hint "Tip: name your file `uncertain.jpg` to see the low-confidence result".

**Acceptance Criteria:**
- [ ] A scan shows Analyzing for the full mock latency, then lands on the result URL.
- [ ] Refreshing the result URL still shows the same prediction.
- [ ] Simulated failure shows a clear error and Try again works without a page reload.

**Must Not Break:** Prompt 10 selection/validation logic.

---

## Prompt 12 — Result Page: Detail, Confidence, Guidance & Uncertain State

**Do:** Build the payoff screen as one shared component used by the post-scan result and history detail.

**Requirements:**
1. `hooks/usePrediction.ts(id, initial?)` → `{ prediction, loading, error, refetch }` (uses router-state data immediately when it matches `id`, otherwise `GET /predictions/{id}`).
2. `components/PredictionDetail.tsx` renders: image (fallback illustration + "No image available" if `image_url` is null — never a broken image), crop, disease, `ConfidenceBar` + `formatPercent`, `formatDate`, a green "Healthy plant" badge when applicable.
3. Guidance: `description` shown first, then three independent accordions — Symptoms (open by default), Prevention, Management — rendering `string[]` as bullet lists. Accordion is a small custom component (`components/ui/Accordion.tsx`, buttons with `aria-expanded`).
4. Uncertain state: when `is_confident === false` render a prominent warning banner at the top (`warning-50` bg, `warning-700` text, icon): "This result has lower confidence than usual. Consider retaking the photo in better lighting, from a closer angle, or consulting an agricultural expert for confirmation." The rest still renders. Key strictly off the `is_confident` boolean — never recompute a threshold on the frontend.
5. Actions: "Scan Another" secondary `Button` → `/scan` (NewScan must start empty); "Back to History" ghost link when arriving via `/history/:id` (use `navigate(-1)` fallback to `/history`).
6. `Result.tsx` page = `usePrediction` + `PredictionDetail` + states (loading `Spinner`, `ErrorState` for 404/other with "Back to dashboard"). Also set `document.title`.
7. A "Print / Save as PDF" ghost button calling `window.print()` with a small `@media print` stylesheet hiding the navbar and buttons (great for demos).

**Acceptance Criteria:**
- [ ] Confident result shows no banner; `uncertain.jpg` result shows the banner with content beneath.
- [ ] Null image shows the fallback.
- [ ] Opening another user's/missing id shows a clear error, not a blank page.
- [ ] Same component is used from `/scan/result/:id` and `/history/:id`.

**Must Not Break:** Prompt 11 navigation state flow.

---

## Prompt 13 — Feedback Control

**Do:** Add the "Was this correct?" control to the Result page using the shared toast.

**Requirements:**
1. `components/FeedbackControl.tsx` `{ predictionId }`: "Yes" / "No".
2. Yes → `POST /predictions/{id}/feedback` `{is_correct:true}`; toast "Thanks for the feedback!".
3. No → reveal a small form: optional `<select>` of actual disease (options from `GET /diseases`, grouped by crop, plus "Not listed"), optional comment textarea (max 300 chars with counter); submit `{is_correct:false, actual_disease?, comment?}`.
4. After success the control is replaced by a confirmation state; duplicate submission is blocked (a 409 from the API is shown as "You've already given feedback for this scan" and also locks the control).
5. Errors show an inline message + error toast; the rest of the page is unaffected.

**Acceptance Criteria:**
- [ ] Yes and No paths each create one feedback record in the mock DB.
- [ ] Control locks after submit and after reload (409 handled).

**Must Not Break:** Prompt 12 layout.

---

## Prompt 14 — History Page

**Do:** Build the full History with pagination, filters, sorting, states and detail navigation.

**Requirements:**
1. `History.tsx` calls `GET /predictions/history` with `page`, `page_size=10`, `crop`, `disease`, `sort_by`, `sort_order`. Table columns: thumbnail, crop, disease, `ConfidenceBar`, date, "Low confidence" badge when applicable. Same `overflow-x-auto` rule as Dashboard.
2. Pagination controls driven by the response `total_pages` (Previous disabled on page 1, Next disabled on last page, "Page X of Y", total count shown).
3. Filters: Crop and Disease dropdowns populated from `GET /diseases` (unique crops; diseases filtered by selected crop), each with "All"; both AND-combined; changing a filter resets to page 1. "Clear filters" button.
4. Sorting: clickable "Date" and "Confidence" headers toggling asc/desc with arrow indicator; default Date desc; sort changes reset to page 1; sort/filter/page persist while paginating.
5. Keep page/filter/sort in the URL query string (`useSearchParams`) so back-navigation from `/history/:id` returns to the same state (document this).
6. Row click → `/history/:id`.
7. States: loading skeleton on every data-changing interaction; two distinct empty states — (a) user has zero predictions at all → "No scans yet" + CTA, (b) filters match nothing → "No scans match your current filters" + "Clear filters". Decide (a) vs (b) using the real total from an unfiltered check, not UI guesswork. Avoid flashing a stale empty state while loading (keep previous data dimmed or show skeleton).

**Acceptance Criteria:**
- [ ] Pagination, crop+disease filter, both sorts work against the mock and survive browser back from a detail page.
- [ ] Both empty states show in the right situation; loading appears for each interaction.

**Must Not Break:** Prompt 9 table styling (reuse shared pieces where possible).

---

## Prompt 15 — Profile Page (View, Edit, Photo, Crops, Metadata)

**Do:** Build the entire Profile page.

**Requirements:**
1. Read-only view from `authStore.user`: `Avatar` (large), name, email (no edit affordance anywhere, with a small "Email cannot be changed" note), phone, location (`"Not set"` placeholder in muted italic), preferred crops as chips, and a muted metadata section: "Member since {formatDate(created_at)}" and "Last login: {formatDate(last_login_at)}" or "This is your first login".
2. "Edit Profile" toggles an edit form (name, phone, location, preferred crops) with Save/Cancel. Validation: name required; phone/location optional (decision documented; optionally allow a simple phone pattern `^[0-9+\-\s]{7,15}$` when non-empty). Save → `PUT /users/me` → `setUser(response)` → success toast → back to read mode. Cancel discards changes without any API call. Disable Save while saving.
3. Preferred crops: tag-style multi-select (`components/CropMultiSelect.tsx`) with options = unique crops from `GET /diseases` (not free text); add/remove chips; included in the same single `PUT /users/me` call.
4. Photo upload: "Change photo" button/camera overlay on the Avatar opens a file picker; reuse `fileValidation.ts`; call `POST /users/me/photo`; spinner overlay during upload; on success `setUser(response)` and a success toast; failure → error toast and no stuck state. Optionally a "Remove photo" is out of scope.
5. Navbar avatar must update immediately after a profile/photo change (same store).

**Acceptance Criteria:**
- [ ] Editing name/phone/location/crops persists across reload and updates the navbar instantly.
- [ ] Invalid/oversized photo is rejected client-side; valid one appears in Profile + Navbar.
- [ ] Empty name blocked client-side with a field error.

**Must Not Break:** Uses `setUser`, never `login`.

---

## Prompt 16 — About Page

**Do:** Build the public transparency page.

**Requirements:**
1. Sections with clear headings: "About This Project", "The Dataset", "The Model", "Supported Crops & Diseases", "Known Limitations".
2. Supported crops/diseases are fetched live from `GET /diseases` and grouped by crop (cards with the healthy ones tagged), with loading, error, and empty states.
3. Content for Dataset/Model/Limitations goes in one file `src/content/aboutContent.ts` so it can be updated in one place. **Honesty rule:** do not invent accuracy numbers or dataset names. Use clearly-labelled placeholders such as `PLACEHOLDER_DATASET_NAME`, `PLACEHOLDER_ACCURACY` and show a visible "Prototype — figures will be updated after model training" notice on the page until real values exist. Write sensible generic limitations (lab-style images vs. field images, single-leaf photos only, limited crop coverage, not a replacement for an agronomist).
4. Public: works logged in and logged out (per Prompt 8's `PublicLayout`).

**Acceptance Criteria:**
- [ ] Opens without login; supported list comes from the API layer; no fabricated metrics.

**Must Not Break:** Prompt 8 layouts.

---

# PHASE D — POLISH, DEMO HARDENING & HANDOVER

## Prompt 17 — Full Responsive Pass

**Do:** Review and fix every page at ~375px, ~768px and ~1280px.

**Requirements:**
1. Check Login, Signup, Dashboard, NewScan, Result, History, Profile, About, NotFound, and the Navbar dropdown/hamburger at all three widths. Fix overflow, wrapping, tiny text, and touch targets (≥ 44px).
2. NewScan on touch: the "Choose a photo" button is the primary action; drag/drop copy hidden on mobile.
3. All tables follow the same `overflow-x-auto` rule; confirm there is no page-level horizontal scroll anywhere.
4. Forms: inputs ≥ 16px font on mobile (prevents iOS zoom), keyboard doesn't hide the submit button.
5. Create `frontend/RESPONSIVE_NOTES.md` listing any non-obvious decisions.

**Acceptance Criteria:**
- [ ] No horizontal overflow or broken layout on any page at the three widths.
- [ ] Styling/layout changes only — no logic changes.

---

## Prompt 18 — Consistent Loading / Error / Empty States Sweep

**Do:** Audit every API-calling surface.

**Requirements:**
1. Audit Dashboard, NewScan/Analyzing, Result, History, Profile (diseases fetch, photo upload), About, FeedbackControl, CropMultiSelect.
2. Each must use the shared `Spinner`, `ErrorState` (with retry), `EmptyState` and the toast pattern — remove any one-off variants.
3. Add a root `ErrorBoundary.tsx` in `App.tsx` with a friendly "Something went wrong" screen and "Reload" button.
4. Confirm the Result page handles invalid/nonexistent/other-user ids clearly and `/history/abc` (non-numeric id) too.
5. Add `useDocumentTitle` hook and set a title on every page.

**Acceptance Criteria:**
- [ ] Simulated failures (throttle network, stop-after-first-load via the mock fail toggle) produce consistent, clear states everywhere; no blank screens.

---

## Prompt 19 — Visual QA, Demo Hardening & Documentation

**Do:** Final consistency pass and make the prototype safe to demo live.

**Requirements:**
1. Token audit: grep for raw hex values or arbitrary Tailwind values (`[#...]`) outside `tailwind.config.js` and fix; every `<button>` is the shared `Button` (except menu items/accordion headers, which are semantically buttons but styled consistently); consistent vertical rhythm (`space-y-6` between page sections), consistent page titles (`text-2xl font-bold`).
2. Accessibility quick pass: all images have `alt`, form controls labelled, focus rings visible, color contrast per Prompt 2 rule, keyboard navigation works through navbar dropdown, accordions and dropzone.
3. Demo hardening: a slim top banner "Prototype demo — running on sample data" (shown only when `VITE_USE_MOCK === "true"`, dismissible per session); a "Reset demo data" ghost button inside the Demo tools area on the Profile page that calls `resetMockDb()` then logs out; confirm the app never crashes if `localStorage` is full or disabled (try/catch around mock storage, fall back to in-memory).
4. Add the demo script to `frontend/DEMO_SCRIPT.md`: a 5-minute click path — log in with demo account → dashboard → new scan with `tomato.jpg` → result → feedback → scan `uncertain.jpg` to show the warning → history filter/sort → profile edit + photo → about → logout; plus 3 fallback tips if something fails.
5. Add 6–8 sample leaf images guidance in the DEMO_SCRIPT (where to download legal sample images, how to rename them: `tomato_healthy.jpg`, `potato.jpg`, `corn.jpg`, `uncertain.jpg`).
6. `npm run build` and `npm run preview` must pass and be smoke-tested; produce a production build summary (bundle size).
7. Document any known issues explicitly in `frontend/KNOWN_ISSUES.md` instead of leaving them silent.
8. Commit message: `feat: complete frontend prototype (Phase 3) — auth, dashboard, scan flow, history, profile (mock API)`.

**Acceptance Criteria:**
- [ ] A full click-through of the demo script works with no console errors.
- [ ] No stray hex values; no raw unstyled buttons; build passes.

---

## Prompt 20 — Backend Swap-Over Readiness (Do this later, when FastAPI exists)

**Do:** Switch the frontend from mock to the real backend without changing any page.

**Requirements:**
1. Generate `frontend/API_CONTRACT.md` from the CONTRACT block above plus the mock's real behaviours (status codes, error codes) so the backend developer can implement to it.
2. Set `VITE_USE_MOCK=false` and `VITE_API_BASE_URL` to the FastAPI URL; confirm CORS allows the Vite origin and `Authorization` header.
3. Walk through each route in order: register → login → `/users/me` → stats → predict (multipart field `file`) → history (query names exact) → feedback → diseases. For every mismatch, fix the **backend** to match the contract, or if the contract itself must change, update types, mock and `API_CONTRACT.md` together.
4. Keep the mock available behind the flag for offline demos; do not delete it.
5. Confirm confidence is still a 0–1 fraction, `symptoms/prevention/management` are `string[]`, and `profile_photo_url` is `null` (never `""`) when unset.

**Acceptance Criteria:**
- [ ] With the flag off, the full demo script passes against the real backend with zero page code changes.
- [ ] With the flag on, the app still works offline.

---

---

# ADVANCED EDITION — PROMPTS 21–55 (Advanced UI Upgrade)

> **Prompts 1–20 above are unchanged.** Prompts 21–55 upgrade the finished prototype into an advanced, presentation-grade product: dark mode, motion, charts, command palette, explainability heatmap, fields, assistant, i18n, PWA, tests.
>
> **RUN ORDER:** `P1 → P19`, then `P21 → P55`, and run **P20 (backend swap-over) last**, only when FastAPI exists (also apply the updated `API_CONTRACT.md` produced in P55).
>
> **Override note:** P29 intentionally supersedes P6 item 2 for the `/` route (logged-out visitors now see the landing page instead of a redirect to `/login`). Nothing else in P1–P20 is overridden.

## ADDENDUM TO GLOBAL CONVENTIONS (paste together with the original block from P21 onward)

```
ADVANCED UI RULES (P21+):
- Icons: lucide-react only, via components/ui/Icon.tsx wrapper. Class merging: cn() from utils/cn.ts (clsx + tailwind-merge).
- Motion: framer-motion only, always through presets in utils/motion.ts; every animation must respect prefers-reduced-motion (useReducedMotion).
- Theming: light/dark/system via Tailwind darkMode:"class". Never hardcode colors; use semantic tokens (bg-surface, bg-surface-muted, text-ink, text-ink-muted, border-line, etc. from P21/P22). Every new component must look correct in BOTH themes.
- Mock-first: new data comes from NEW mock endpoints (below) behind api.ts. Pages never import mock code.
- Every new page: loading (Skeleton), error (ErrorState+retry), empty (EmptyState), useDocumentTitle, responsive at 375/768/1280, keyboard accessible.
- Lazy loading: new pages are imported with React.lazy from P52 onward; until then write them as default exports so lazy conversion is trivial.
- Honesty: anything illustrative (heatmap, weather, costs, translations) carries a visible "Prototype/Illustrative" label or a code comment marking what must be replaced by real data.

CONTRACT v2 ADDITIONS (mock now, FastAPI later; all new fields are OPTIONAL so the v1 contract stays valid):
Prediction += { severity?: "none"|"low"|"moderate"|"high"; alternatives?: {crop:string; disease:string; confidence:number}[]; is_bookmarked?: boolean; note?: string|null; tags?: string[]; field_id?: number|null; treatment_completed?: string[] }
UserProfile += { settings?: {theme:"light"|"dark"|"system"; language:"en"|"hi"|"bn"; density:"comfortable"|"compact"; accent:"forest"|"emerald"|"teal"; notifications:{scan_results:boolean; weather_alerts:boolean; tips:boolean}}; onboarded?: boolean }
PATCH /predictions/{id}   {note?, tags?, is_bookmarked?, field_id?, treatment_completed?}            -> Prediction
GET   /users/me/analytics?range=7d|30d|90d  -> {scans_over_time:[{date,count}], disease_distribution:[{label,count}], crop_breakdown:[{crop,count}], confidence_histogram:[{bucket,count}], health_score:number}
GET   /advisory?location=...                -> {location, current:{temp_c,humidity,condition}, forecast:[{date,temp_c,humidity,rain_chance}], disease_risk:[{disease,level:"low"|"moderate"|"high",reason}]}
GET/POST /fields ; GET/PUT/DELETE /fields/{id} -> Field {id,name,crop,area_acres,location,created_at,last_scan_at|null,health_status:"healthy"|"attention"|"critical"|"unknown"}
POST  /assistant/chat {messages:[{role:"user"|"assistant",content}], context?:{prediction_id?:number}} -> {reply}
GET   /notifications -> Notification[] {id,type,title,body,created_at,read}; POST /notifications/{id}/read ; POST /notifications/read-all
POST  /users/me/password {current_password,new_password} -> {ok:true} ; DELETE /users/me -> {ok:true} ; GET /users/me/export -> JSON
```

---

# PHASE E — DESIGN SYSTEM v2 & MOTION

## Prompt 21 — Advanced UI Dependencies & Token Pack v2

**Do:** Install the advanced UI libraries and extend the Tailwind theme with v2 tokens (surfaces, gradients, glows, animations) without breaking v1 tokens.

**Context & Why:** All later prompts rely on one icon set, one motion library, one chart library and semantic surface tokens. Doing this once, centrally, prevents mixed icon packs and ad hoc shadows.

**Requirements:**
1. Run: `npm install framer-motion lucide-react recharts clsx tailwind-merge`.
2. Create `src/utils/cn.ts` exporting `cn(...inputs)` = `twMerge(clsx(inputs))`. Create `src/components/ui/Icon.tsx` — a typed wrapper that takes a lucide icon component, `size` ("sm"|"md"|"lg"), optional `label` (adds `aria-label`, else `aria-hidden`).
3. In `tailwind.config.js` set `darkMode: "class"` and extend (do **not** remove v1 tokens):
   - `colors.surface` (`DEFAULT`, `muted`, `raised`, `overlay`), `colors.ink` (`DEFAULT`, `muted`, `subtle`, `inverse`), `colors.line` (`DEFAULT`, `strong`) — each defined as CSS variables (`rgb(var(--surface) / <alpha-value>)`) so P22 can swap values per theme.
   - `boxShadow`: `soft`, `lift`, `glow` (green glow `0 0 0 4px rgba(82,183,136,.25)`), `inner-line`.
   - `backgroundImage`: `hero-gradient` (primary-800 → primary-600), `leaf-gradient` (primary-50 → white), `mesh` (layered radial-gradients in primary-300/100 at low alpha).
   - `keyframes` + `animation`: `shimmer`, `float`, `scan-line`, `pulse-ring`, `marquee`, `fade-up`, `gauge-fill` with sensible durations.
   - `borderRadius`: `xl2: "1.25rem"`, `pill: "9999px"`. `maxWidth.page: "80rem"`.
4. In `index.css` define `:root` CSS variables for the light values of surface/ink/line (dark values come in P22). Keep body defaults from P2 but switch them to `bg-surface-muted text-ink`.
5. Update `DESIGN_TOKENS.md` with a "v2" section documenting every new token and its purpose.
6. Extend the temporary `/__ui` showcase with a swatch section for the new tokens.

**Acceptance Criteria:**
- [ ] `npm run build` passes; v1 pages look identical in light mode.
- [ ] `bg-surface`, `text-ink-muted`, `shadow-glow`, `animate-shimmer` all resolve in the browser.
- [ ] `cn()` correctly merges conflicting Tailwind classes (e.g. `cn("p-2","p-4")` → `p-4`).

**Must Not Break:** All P1–P20 tokens and components.

---

## Prompt 22 — Theme System (Light / Dark / System)

**Do:** Add a persisted theme engine with a flash-free first paint and a theme toggle.

**Requirements:**
1. `src/store/themeStore.ts` (Zustand, persist key `cropcare-theme`): `{ mode: "light"|"dark"|"system"; resolved: "light"|"dark"; setMode(mode) }`. `system` follows `prefers-color-scheme` live (listen to `matchMedia` changes and update `resolved`).
2. An inline script in `index.html` `<head>` that reads `cropcare-theme` and sets/removes the `dark` class on `<html>` **before** React loads (no white flash). Also set `<meta name="color-scheme">` and update `<meta name="theme-color">` dynamically.
3. Dark values for the CSS variables in `index.css` under `.dark` (deep green-black surfaces such as `#0B1410`/`#101C16`/`#16251E`, ink `#E8F1EC`/`#9FB3A8`, line `#24352C`) with documented contrast; primary buttons stay readable in dark.
4. `components/ui/ThemeToggle.tsx`: a three-state control (sun / moon / monitor icons) as a compact segmented control and an icon-only variant; animated icon swap; accessible labels. Place the icon variant in the Navbar and the public bars.
5. Add a short CSS transition on `background-color` and `color` for theme changes (disabled for reduced-motion).
6. Sync with the signed-in user's `settings.theme` later (P49); for now persist locally.

**Acceptance Criteria:**
- [ ] Toggling works, persists on reload with **no flash**, and `system` reacts to OS theme change.
- [ ] `<html>` gets `dark` class correctly in all three modes.

**Must Not Break:** Navbar layout from P8.

---

## Prompt 23 — Dark Mode Migration of Every Existing Component & Page

**Do:** Make every P1–P20 component and page correct in dark mode using semantic tokens.

**Requirements:**
1. Migrate in this order, replacing hard-coded `bg-white`, `bg-neutral-*`, `text-neutral-*`, `border-neutral-*` with semantic tokens (`bg-surface`, `bg-surface-muted`, `text-ink`, `text-ink-muted`, `border-line`) or `dark:` variants where a semantic token doesn't fit: Button, Card, Input, Avatar, Spinner, Toast, Navbar/hamburger/dropdown, Layout/PublicLayout, auth pages, StatsCard, ConfidenceBar, RecentScansTable/History tables, Dropzone/preview, Analyzing, PredictionDetail/Accordion/warning banner, FeedbackControl, Profile, CropMultiSelect, About, EmptyState/ErrorState, NotFound.
2. Status colors (`warning-*`, `danger-*`, `success`) need dark variants with sufficient contrast (e.g. `dark:bg-warning-500/15 dark:text-warning-500`).
3. Images/avatars/thumbnails get a subtle `ring-1 ring-line`; placeholder illustrations adapt to theme.
4. Scrollbars, selection color, focus rings, `::placeholder` and date/file inputs are themed (`color-scheme` handled).
5. Add a script `npm run audit:colors` (simple node script) that fails if raw `bg-white`/`text-black`/`bg-neutral-`/`#hex` classes remain in `src/components` and `src/pages` (allow-list the `/__ui` showcase).

**Acceptance Criteria:**
- [ ] Walk every page in dark and light mode: no unreadable text, no white boxes, no invisible borders.
- [ ] `npm run audit:colors` passes.

**Must Not Break:** Light-mode appearance and all logic.

---

## Prompt 24 — Motion Foundation & Page Transitions

**Do:** Introduce a consistent animation language with framer-motion.

**Requirements:**
1. `src/utils/motion.ts` exporting reusable presets: `fadeUp`, `fadeIn`, `scaleIn`, `slideInRight`, `staggerContainer(stagger = 0.06)`, `springSoft`, `springSnappy`, and `usePrefersReducedMotion()` — when reduced motion is on, all presets collapse to opacity-only/instant.
2. `components/motion/PageTransition.tsx` wrapping route content in `Layout` with `AnimatePresence mode="wait"` keyed by `location.pathname` (short 200 ms fade + 8 px rise). No layout jump, no double scrollbar, scroll restored to top on route change (add a `ScrollToTop` component).
3. `components/motion/Reveal.tsx` (scroll-triggered fade-up via `whileInView`, `once: true`) and `components/motion/Stagger.tsx` for lists/grids.
4. Micro-interactions: Button press (`whileTap` scale .98), Card hover lift (`hover:shadow-lift` + translate), Avatar dropdown scale-in, Accordion height animation (`AnimatePresence` + `height:"auto"`), Toast slide/fade in/out.
5. Apply `Stagger`/`Reveal` to Dashboard stat cards and History/Recent rows (subtle; max 8 rows animated).
6. Document the motion rules (durations 150–300 ms, ease, no looping animations except spinners/scan effects) in `DESIGN_TOKENS.md`.

**Acceptance Criteria:**
- [ ] Route changes animate smoothly; with OS "reduce motion" enabled, animations are effectively off.
- [ ] No console warnings (e.g. AnimatePresence keys), no layout shift on navigation.

**Must Not Break:** ProtectedRoute/Layout composition.

---

## Prompt 25 — Brand Identity: Logo, Illustrations & Empty-State Art

**Do:** Create the brand mark and a small custom SVG illustration set so the app doesn't look like a template.

**Requirements:**
1. `components/brand/Logo.tsx`: leaf-in-viewfinder mark + "CropCare" wordmark; variants `full | mark`, themes-aware, with a subtle hover animation. Replace every earlier text-only logo (Navbar, auth pages, public bar).
2. `public/favicon.svg`, `public/apple-touch-icon.png` (generate from the SVG if tooling available, else document how), and update `index.html`.
3. `components/illustrations/`: hand-written, theme-aware inline SVG components with `currentColor` + token classes: `EmptyScans`, `NoResults`, `ErrorLeaf`, `NotFoundField`, `OfflineCloud`, `ScanLeaf`, `SuccessCheckLeaf`. Each accepts `className`.
4. Integrate them into `EmptyState`/`ErrorState` (new optional `illustration` prop), the NotFound page, the offline banner (P51 will use `OfflineCloud`), and the dashboard/history empty states.
5. Add `components/brand/LeafPattern.tsx` — a subtle repeating SVG background pattern usable as a decorative layer (opacity 4–6%).

**Acceptance Criteria:**
- [ ] Every empty/error/404 state shows an appropriate illustration in both themes.
- [ ] Logo renders crisply at 24/32/48 px and in dark mode.

**Must Not Break:** EmptyState/ErrorState props used by existing pages (new props are optional).

---

## Prompt 26 — UI Primitives Pack 1: Modal, Drawer, Tooltip, Popover, Tabs

**Do:** Build accessible, animated overlay primitives in `components/ui/`.

**Requirements:**
1. `Modal.tsx`: portal, backdrop blur, focus trap, `Escape`/backdrop-click close (configurable), scroll lock, `aria-modal`, return focus on close, sizes `sm|md|lg|full`, animated scale-in. `ConfirmDialog` helper built on it (title, message, `tone: "default"|"danger"`, async `onConfirm` with loading state).
2. `Drawer.tsx` (side `left|right|bottom`, bottom-sheet behavior on mobile with drag-to-dismiss handle via framer-motion).
3. `Tooltip.tsx` (hover + focus, delay 300 ms, auto-flip near viewport edges, `aria-describedby`) and `Popover.tsx` (click-triggered, outside-click close, arrow optional).
4. `Tabs.tsx` (controlled/uncontrolled, keyboard arrows/Home/End, animated active indicator with `layoutId`, optional URL-synced via `useSearchParams` key).
5. Replace: the P10 "Open Camera" caption with `Tooltip`; Profile "Reset demo data" with `ConfirmDialog`; History filters on mobile later use `Drawer` (P27).
6. Showcase each in `/__ui`.

**Acceptance Criteria:**
- [ ] Tab key stays inside an open Modal; Esc closes; focus returns to the trigger.
- [ ] Tooltips work with keyboard focus; Tabs navigable by arrow keys.
- [ ] Works in both themes with motion reduced.

**Must Not Break:** Existing buttons/menus.

---

## Prompt 27 — UI Primitives Pack 2: Select, Skeleton, Badge, Switch, Progress, DataTable

**Do:** Build the second primitives pack and upgrade existing tables.

**Requirements:**
1. `Select.tsx` (custom listbox, keyboard, typeahead, searchable `Combobox` mode, grouped options, clearable) — replace native selects in History filters, FeedbackControl, onboarding later.
2. `Skeleton.tsx` with shimmer (`animate-shimmer`) + presets `SkeletonText`, `SkeletonCard`, `SkeletonTableRow`, `SkeletonAvatar`; replace spinner-only loading on Dashboard, History, Result, Profile, About with layout-matching skeletons (keep Spinner for buttons/uploads).
3. `Badge.tsx` (tones: neutral/success/warning/danger/info, `dot`, `soft|solid`), `Switch.tsx` (accessible `role="switch"`), `Progress.tsx` (linear + indeterminate), `SegmentedControl.tsx`, `Breadcrumbs.tsx`, `Kbd.tsx` (keyboard hint chips).
4. `Pagination.tsx` extracted from History (page numbers with ellipsis, prev/next, page-size selector 10/20/50).
5. `DataTable.tsx` generic: `columns` config (header, cell renderer, `sortable`, `hideBelow` breakpoint), sticky header, row hover, row click, optional row selection (checkbox) with `onSelectionChange`, responsive "card mode" under `sm`. Migrate History to it (keeping filters/sorting/URL state logic intact) and RecentScansTable.

**Acceptance Criteria:**
- [ ] History behaves exactly as P14 but uses `DataTable` + `Pagination` + `Select`; rows selectable.
- [ ] Skeletons match final layout (no content jump when data arrives).

**Must Not Break:** P14 URL-query state, filters, sorting, empty states.

---

## Prompt 28 — Toast v2, Notification Center & Global Feedback Patterns

**Do:** Upgrade notifications into a polished, app-wide system.

**Requirements:**
1. Extend the P8 toast store (keep `showToast` API backward compatible): variants with icons, optional `action` button (e.g. "Undo", "View"), progress bar for auto-dismiss, pause on hover, max 3 visible with stacking animation, `promise` helper `toast.promise(fn, {loading, success, error})`.
2. Notifications backend (mock): extend types + `mockApi` for `GET /notifications`, `POST /notifications/{id}/read`, `POST /notifications/read-all`. Seed 6 notifications (scan completed, weather alert, tip of the week, etc.). Generate a new notification in the mock after each successful `/predict`.
3. `components/NotificationBell.tsx` in Navbar: unread count badge (animated), `Popover`/`Drawer` panel listing notifications with relative time, mark-as-read on click, "Mark all read", empty state; poll every 30 s (mock) via a `useNotifications` hook.
4. A global `OfflineBanner`/`StatusBar` slot in Layout reserved for P51.
5. Replace all earlier ad hoc confirmations (profile save, feedback, photo) with the upgraded toasts; use `toast.promise` for photo upload.

**Acceptance Criteria:**
- [ ] After a scan, the bell shows +1 unread; reading it updates the badge.
- [ ] Old `showToast` calls compile unchanged.

**Must Not Break:** P13/P15 flows.

---

# PHASE F — PUBLIC EXPERIENCE & ONBOARDING

## Prompt 29 — Marketing Landing Page

**Do:** Build a high-impact public landing page at `/` for logged-out visitors (authenticated visitors still go to `/dashboard`).

**Context & Why:** This is the first thing a college audience sees; it must look like a real product launch page.

**Requirements:**
1. `pages/Landing.tsx`, public. Update routing: `/` → Landing when logged out; redirect to `/dashboard` when logged in (this supersedes P6 item 2 for `/` only).
2. Sections (each with `Reveal` animation): sticky translucent header (Logo, links, ThemeToggle, Log in / Get started) → Hero (headline "Spot crop disease early. Protect your harvest.", subcopy, primary + secondary CTA, animated product mock: a phone/laptop frame showing a leaf with the `scan-line` animation and a floating result chip) → Trust strip ("Built for farmers in {placeholder region}") → How it works (3 animated steps: Snap, Analyze, Act) → Feature grid (6 cards: instant diagnosis, treatment plans, scan history, field tracking, multilingual, works offline) → Supported crops marquee (from `GET /diseases`) → Live-style stats band (count-up numbers, labelled "Prototype sample data") → FAQ (Accordion) → Final CTA with `hero-gradient` + `LeafPattern` → Footer.
3. Fully responsive, dark-mode correct, accessible landmarks (`header/main/section/footer`, headings in order), `useDocumentTitle`, meta description.
4. Performance: hero art is inline SVG/CSS (no heavy images); images, if any, lazy-loaded with width/height.
5. "Try the demo" button logs in with the demo account in one click (only shown when `VITE_USE_MOCK==="true"`).

**Acceptance Criteria:**
- [ ] Looks polished at 375/768/1280 in both themes; animations respect reduced motion.
- [ ] "Try the demo" lands on the dashboard; logged-in users never see Landing.

**Must Not Break:** ProtectedRoute, `/login`, `/signup`, `/about`.

---

## Prompt 30 — Auth Pages v2 (Split-Screen, Strength Meter, Polish)

**Do:** Redesign Login/Signup visuals while keeping all P7 logic untouched.

**Requirements:**
1. `components/auth/AuthShell.tsx`: split layout — left brand panel (hero-gradient, `LeafPattern`, animated floating leaf cards with quotes/benefits, hidden below `lg`), right form panel on `surface`. Mobile: single column with compact brand header.
2. `PasswordStrengthMeter` (4 segments + label: Weak/Fair/Good/Strong, rules checklist: length, letter, number, symbol) shown on Signup; purely visual — validation rules from P7 stay authoritative.
3. Add "Remember me" (checkbox; if unchecked, use `sessionStorage` persistence for the auth store via a custom `storage` adapter), "Forgot password?" link to a new mock-only `/forgot-password` page (email form → success state "If an account exists, a reset link was sent" — no enumeration, no real email).
4. Disabled "Continue with Google" button with tooltip "Coming soon" (placeholder).
5. Staggered input entrance animations, shake animation on failed submit (reduced-motion safe), success micro-celebration before redirect (check-leaf illustration for 600 ms).

**Acceptance Criteria:**
- [ ] All P7 acceptance criteria still pass; the generic login error message is unchanged.
- [ ] "Remember me" off + closing the tab logs out; on keeps the session.

**Must Not Break:** P7 validation, redirect-to-`from`, error-clearing behavior.

---

## Prompt 31 — First-Run Onboarding Wizard & Guided Product Tour

**Do:** Welcome new users with a 3-step wizard, then a spotlight tour.

**Requirements:**
1. Extend `UserProfile` (`onboarded?: boolean`, `settings?`) in types and mock; `PUT /users/me` accepts them. Newly registered mock users start `onboarded:false`; the demo user starts `true`.
2. `pages/Onboarding.tsx` (route `/welcome`, protected, shown automatically after signup/login when `onboarded === false`): Step 1 choose preferred crops (illustrated selectable chips), Step 2 location + farm size (optional), Step 3 language + theme. Progress dots, Back/Next/Skip, animated step transitions, saves via `PUT /users/me` then sets `onboarded:true` and goes to `/dashboard`.
3. `components/tour/ProductTour.tsx`: lightweight custom spotlight (no heavy library): dims the page, highlights target elements by `data-tour="..."` attribute with a popover (Next/Back/Skip, step counter), focus management, `Escape` to close. Steps: New Scan button → stats → recent scans → notification bell → theme toggle → command palette hint. Runs once after onboarding (flag in `localStorage`), re-launchable from Profile/Settings ("Replay tour") and from the Help page.
4. Add `data-tour` attributes to the relevant elements.

**Acceptance Criteria:**
- [ ] A fresh signup is routed through `/welcome`, then the dashboard tour; refresh never repeats it.
- [ ] "Skip" works at every step; tour is fully keyboard operable.

**Must Not Break:** Redirect logic from P7 (`from` handling) — onboarding only intercepts when `onboarded === false`.

---

## Prompt 32 — Help Center, FAQ, Legal Pages & Footer

**Do:** Add the trust/support pages every real product has.

**Requirements:**
1. `pages/Help.tsx` (`/help`, public): searchable FAQ (client-side filter) with categories (Getting started, Scanning tips, Understanding results, Account), `Accordion`, "Photo tips" illustrated cards, a contact form (name, email, message → mock `POST /support/contact` that returns `{ok:true}` and shows a success state), and "Replay tour" button.
2. `pages/Privacy.tsx`, `pages/Terms.tsx`: realistic placeholder content clearly marked `PLACEHOLDER — review before launch`; table-of-contents sidebar with scroll-spy on desktop.
3. `components/Footer.tsx`: brand, link columns (Product, Resources, Legal), language + theme controls, copyright; used in public layout and at the bottom of authenticated Layout (compact).
4. Add routes (all public) and links in Navbar overflow ("More" menu) / footer; update `/about` to link to Help.

**Acceptance Criteria:**
- [ ] FAQ search filters live; contact form validates and shows success.
- [ ] Legal pages carry the placeholder notice; footer appears on all layouts without overlapping content.

**Must Not Break:** Existing routes; no navbar duplication.

---

# PHASE G — ADVANCED DASHBOARD & ANALYTICS

## Prompt 33 — Dashboard v2: Bento Layout, Count-Up Stats, Sparklines

**Do:** Redesign the Dashboard into a modern bento grid without changing data logic.

**Requirements:**
1. Time-aware greeting ("Good morning/afternoon/evening, {firstName}") with date, `Avatar`, and quick actions row (New Scan, Open Camera [disabled], View Fields, Ask AgriBot [wired later]).
2. `components/AnimatedNumber.tsx` (count-up with spring, respects reduced motion, `Intl.NumberFormat`). Upgrade `StatsCard` with icon chips, delta vs previous period (computed from the analytics endpoint in P34; until then hide), and a tiny sparkline (SVG path from last 7 days of counts).
3. Bento grid (`grid-cols-12` desktop, stacked mobile): Hero scan CTA card (gradient + `ScanLeaf` illustration + `float` animation) · 3 stat cards · Recent scans · placeholders reserved for Analytics (P34), Weather (P35), Health score + Timeline (P36). Render those placeholders as lightweight `Skeleton` cards for now with `data-slot` attributes.
4. All cards keep skeletons/errors/empties from P9; hover-lift, staggered entrance.
5. Customizable density (uses `settings.density` later, from P49): create a `useDensity()` hook returning `"comfortable"|"compact"` (defaults to comfortable) and apply to card padding via a CSS variable.

**Acceptance Criteria:**
- [ ] Layout is balanced at 375/768/1280; all P9 acceptance criteria still hold.
- [ ] Numbers animate once on mount and not on every re-render.

**Must Not Break:** P9 data fetching and click-through behavior.

---

## Prompt 34 — Analytics Charts (Recharts) & Mock Analytics Endpoint

**Do:** Add interactive charts for scan analytics.

**Requirements:**
1. Mock `GET /users/me/analytics?range=7d|30d|90d` computed from the user's predictions (fill missing days with 0). Add types. Invalid range → 422.
2. `components/charts/`: `ScansOverTimeChart` (area chart with gradient fill), `DiseaseDistributionChart` (donut with center label = total), `CropBreakdownChart` (horizontal bars), `ConfidenceHistogram` (bars, 10% buckets). All theme-aware (read colors from CSS variables/tokens via a `useChartColors()` hook), responsive (`ResponsiveContainer`), custom tooltips matching the design system, accessible text summary (`<figcaption className="sr-only">`), animation off for reduced motion.
3. `components/AnalyticsPanel.tsx`: a `SegmentedControl` for 7/30/90 days, `Tabs` for chart groups, loading skeleton, error + retry, and an empty state when the user has no scans ("Scan your first leaf to see insights").
4. Place on Dashboard (bento slot) and also expose as `/insights` page (protected, full-width version with all four charts and a "Key insights" text block: most common disease, busiest day, average confidence — computed client-side).
5. Fill in the `StatsCard` delta indicators from P33 using the previous-period comparison.

**Acceptance Criteria:**
- [ ] Charts render correctly with demo data in both themes; range switching refetches and animates.
- [ ] New user sees empty state, not broken charts.

**Must Not Break:** Dashboard performance (charts only mount when visible).

---

## Prompt 35 — Field Advisory: Weather & Disease-Risk Widget

**Do:** Add a (mock) weather-and-risk advisory feature.

**Requirements:**
1. Mock `GET /advisory?location=...`: deterministic pseudo-forecast based on the location string hash (current temp/humidity/condition, 5-day forecast) plus `disease_risk` rules: high humidity (>80%) + warm → Late Blight risk high; dry/hot → low fungal risk; etc., each with a human-readable `reason`. Document in code: `MOCK — replace with a real weather API behind the backend`.
2. `components/AdvisoryCard.tsx`: current conditions with animated weather icon (lucide), 5-day mini forecast, and risk chips colored by level with tooltips showing `reason`. Location comes from the user profile; if unset, show a prompt "Set your location" linking to Profile.
3. A visible `Badge` "Sample data" while in mock mode.
4. `components/CropCalendarCard.tsx`: static seasonal guidance for the user's `preferred_crops` (sowing / growing / harvest windows as a mini horizontal timeline) — clearly labelled as general guidance.
5. Slot both into the Dashboard bento; add a full `/advisory` page version with a location override input (session only).
6. If any risk is `high`, create a notification (reuse P28) once per day per risk.

**Acceptance Criteria:**
- [ ] Changing the location changes the forecast deterministically; unset location shows the CTA.
- [ ] Risk chips are accessible (not color-only: icon + text).

**Must Not Break:** Dashboard grid.

---

## Prompt 36 — Farm Health Score, Activity Timeline & Alerts

**Do:** Add gamified insight widgets.

**Requirements:**
1. `components/HealthScoreGauge.tsx`: semicircular animated gauge (SVG, `gauge-fill`) showing `health_score` (0–100) from analytics (mock formula: weighted share of healthy scans in last 30 days, adjusted by confident-detection rate), color bands, label ("Excellent / Good / Needs attention / Critical"), and a short explanation tooltip of how it's computed. Honest copy: "Based on your recent scans — not a field-wide measurement."
2. `components/ActivityTimeline.tsx`: vertical timeline of the last 10 events (scan completed, feedback given, profile updated, field added) built from predictions + notifications; day grouping ("Today", "Yesterday"), icons per type, click-through to the relevant page.
3. `components/AlertsStrip.tsx`: dismissible banner stack at the top of the Dashboard for important items (high disease risk, unresolved low-confidence scans needing a re-scan, incomplete profile). Dismissals persist per user for 24 h.
4. Place in the bento slots reserved in P33.

**Acceptance Criteria:**
- [ ] Gauge animates once and updates when range/data changes; timeline is keyboard-navigable (links).
- [ ] Dismissed alerts stay dismissed after reload for 24 h.

**Must Not Break:** Dashboard data flow.

---

## Prompt 37 — Command Palette, Keyboard Shortcuts & Global Search

**Do:** Add a Cmd/Ctrl+K command palette and shortcut system.

**Requirements:**
1. `components/CommandPalette.tsx` (Modal-based, `Ctrl/Cmd+K` and `/`): fuzzy search across Pages (Dashboard, Scan, History, Insights, Fields, Library, Settings, Help), Actions (New scan, Toggle theme, Change language, Log out, Replay tour), Diseases (from `GET /diseases`, cached), and recent Scans (last 20). Grouped results with icons, highlighted matches, arrow-key navigation, Enter to run, recent searches remembered (max 5).
2. `hooks/useHotkeys.ts` + a global registry: `g d` (go dashboard), `g s` (scan), `g h` (history), `n` (new scan), `t` (toggle theme), `?` (show shortcuts sheet). Ignore when typing in inputs; disabled in modals except Esc.
3. `components/ShortcutsSheet.tsx` (Modal listing all shortcuts with `Kbd`).
4. A search button with `Kbd` hint ("Ctrl K") in the Navbar (icon-only on mobile).
5. Fully accessible (`role="combobox"`/`listbox`, live region announcing result count).

**Acceptance Criteria:**
- [ ] Palette opens/closes via keyboard anywhere in the authenticated app; every action works.
- [ ] No hotkey fires while typing in a form field.

**Must Not Break:** Existing focus management in Modal/Tooltip.

---

# PHASE H — ADVANCED SCAN & RESULT EXPERIENCE

## Prompt 38 — Scan Wizard v2: Crop Hint, Image Tools, Quality Check & Batch Queue

**Do:** Upgrade `/scan` into a guided 3-step wizard with image tools and multi-image support.

**Requirements:**
1. Stepper UI (animated): **1 Choose** (upload / drag-drop / disabled camera; optional crop hint chips from `GET /diseases` — hint only, sent as an optional `crop_hint` form field the mock may use to bias results) → **2 Review** (preview, tools, quality check) → **3 Analyze**. Keep every P10 validation rule and the P11 submit logic.
2. Image tools on a canvas editor (`components/scan/ImageEditor.tsx`): rotate 90°, flip, crop (drag handles, aspect presets Free/1:1/4:3), brightness/contrast sliders; output is re-encoded as JPEG (quality 0.9) and replaces the `File` sent to `/predict`. "Reset" restores the original.
3. Client-side quality check (`utils/imageQuality.ts`): estimate blur (Laplacian variance on a downscaled canvas), brightness, and resolution; show a non-blocking `QualityMeter` with tips ("Image looks blurry — hold steady / tap to focus"). Never blocks submission.
4. Batch mode: allow selecting up to 5 images; queue UI with per-item status (queued/analyzing/done/failed), thumbnails, remove, retry; processed sequentially; after completion show a summary table with links to each result (P12). Single-image flow remains the default and unchanged in behavior.
5. Mobile: large touch targets, bottom sticky action bar (Back / Next / Analyze), no horizontal overflow.

**Acceptance Criteria:**
- [ ] Single-image flow still reaches Result exactly as in P11; edited image is what gets uploaded.
- [ ] A blurry sample shows a quality warning; a 5-image batch completes with a summary.

**Must Not Break:** P10/P11 object-URL cleanup, error/retry handling, demo tools.

---

## Prompt 39 — Analyzing v2: Scan Animation, Real Stage Timeline & Cancel

**Do:** Make the wait feel intelligent and controllable.

**Requirements:**
1. `components/scan/ScanOverlay.tsx`: show the user's image with an animated scan line (`scan-line`), corner brackets, pulsing detection points, and a subtle grid; reduced-motion shows a static frame.
2. Stage timeline: Uploading → Pre-processing → Running model → Preparing recommendations, each with an icon, status (pending/active/done) and elapsed time. The mock emits progress via an optional `onProgress(stage)` callback passed through `apiPostFormData` options (real backend: stages are cosmetic, driven by upload progress + elapsed time — document this).
3. Cancel: `AbortController` plumbed through `api.ts` (`signal` option) and honored by the mock; Cancel button returns to the Review step with the image intact; aborted requests don't create predictions or notifications in the mock.
4. Fun-fact carousel ("Did you know…" agri tips, 6 items, rotates every 4 s) below the timeline.
5. Keep the real in-flight duration as the source of truth (no fake extension).

**Acceptance Criteria:**
- [ ] Cancel mid-analysis leaves no new history item; timeline matches mock stages.
- [ ] Looks correct in both themes and on mobile.

**Must Not Break:** P11 error/retry/navigation.

---

## Prompt 40 — Result v2: Hero Layout, Radial Gauge, Alternatives & Severity

**Do:** Redesign the result page as the app's showpiece and extend the contract with `severity` and `alternatives`.

**Requirements:**
1. Extend types + mock: every prediction gets `severity` (`none` for healthy; otherwise derived from disease/confidence) and `alternatives` (top 2 other classes with lower confidences summing plausibly). Existing stored predictions are migrated lazily with defaults.
2. Layout: sticky image panel (zoomable — pinch/scroll/double-click with pan, `ImageZoom.tsx`) beside content on desktop; stacked on mobile. Hero summary: crop chip, disease name (large), `SeverityMeter` (4-step bar with label, icon, and text not color-only), `RadialGauge` (animated confidence ring with `formatPercent` in the center), healthy celebratory state (check-leaf illustration + subtle confetti-free sparkle, reduced-motion safe).
3. "Other possibilities" card: the `alternatives` as horizontal bars with a short note ("Consider these if symptoms don't match"). Hidden when none.
4. Sticky action bar (Scan another, Save, Share, Print, Ask AgriBot placeholder) that collapses to an icon bar on mobile.
5. Keep the uncertain-result banner (P12) and key off `is_confident` only. Keep `FeedbackControl` placement.
6. Animated reveal sequence (image → gauge → details), skipped when arriving via browser Back or when reduced motion is on.

**Acceptance Criteria:**
- [ ] Both `/scan/result/:id` and `/history/:id` render the v2 layout; zoom/pan works with mouse and touch.
- [ ] Old stored predictions without the new fields still render without errors.

**Must Not Break:** P12 states (null image fallback, errors, 404), `is_confident` logic.

---

## Prompt 41 — Explainability Overlay (Illustrative Heatmap)

**Do:** Add a model-attention heatmap overlay UI that is clearly marked illustrative until the real model exists.

**Requirements:**
1. Mock: `POST /predict` stores no heatmap; instead `utils/mockHeatmap.ts` generates a deterministic heatmap from the prediction id via canvas (blurred Gaussian blobs concentrated on lesion-like darker/yellow regions found by a simple color-threshold on the downscaled image; falls back to center blobs). Pure client-side.
2. `components/result/HeatmapOverlay.tsx`: toggle ("Show model focus"), opacity slider, colormap choice (Green-Yellow-Red / Monochrome), legend, and a `Badge` "Illustrative — real Grad-CAM after model integration". Overlay aligned with the zoomable image from P40.
3. Include an info `Popover` explaining what the heatmap means and its limits (not a diagnosis, not a segmentation). Keyboard operable.
4. Design the component API as `<HeatmapOverlay imageUrl heatmapUrl?>` — when the real backend later returns `heatmap_url`, the mock generator is bypassed (document in code).

**Acceptance Criteria:**
- [ ] Toggle/opacity work in both themes; heatmap stays aligned while zooming/panning.
- [ ] The illustrative label is always visible when the overlay is on.

**Must Not Break:** P40 zoom component; Result performance (generate in a `requestIdleCallback`/worker-safe way, cache per id).

---

## Prompt 42 — Treatment Planner

**Do:** Turn management advice into a trackable plan.

**Requirements:**
1. `components/result/TreatmentPlanner.tsx`: tabs **Organic / Chemical / Cultural** built from `management` (mock seed splits each disease's steps into these categories; real data: extend `Disease` with optional `management_by_type` later — document). Each step is a checklist item with a priority tag (Now / This week / Ongoing).
2. Progress ring + "x of y done"; persisted through `PATCH /predictions/{id}` `{treatment_completed: string[]}` (mock). Optimistic updates with rollback + error toast.
3. "Set reminder" per step (mock): stores a local reminder, creates a notification at the chosen time while the app is open (setTimeout registry restored on load); clearly note it's in-app only.
4. Safety note card for chemical advice ("Follow local regulations and product labels; consult an agricultural officer") — always shown on the Chemical tab. No invented dosages or product names anywhere.
5. Healthy results show a "Keep it healthy" prevention plan instead.

**Acceptance Criteria:**
- [ ] Checked steps persist across reload; progress ring updates smoothly.
- [ ] No specific chemical dosage is displayed.

**Must Not Break:** P12 accordions (Planner complements, doesn't replace Symptoms/Prevention).

---

## Prompt 43 — Compare Scans (Side-by-Side & Image Slider)

**Do:** Let users compare two scans.

**Requirements:**
1. In History (DataTable selection from P27), enable "Compare" when exactly 2 rows are selected → navigate to `/compare?a=ID&b=ID`; also reachable from the Result page ("Compare with previous scan of this crop").
2. `pages/Compare.tsx`: fetch both predictions in parallel; layout with synchronized `ImageCompareSlider` (draggable handle, keyboard arrows, labels A/B with dates), then a diff table: crop, disease, confidence (delta with arrow icon), severity, date, and a plain-language summary ("Confidence dropped; disease changed from X to Y"). Treatment progress for each.
3. Validation: both ids must belong to the user; missing/invalid → clear `ErrorState`. Selecting >2 shows a hint tooltip, <2 disables the button with explanation.
4. Print-friendly stylesheet for the comparison.

**Acceptance Criteria:**
- [ ] Selecting two history rows opens a correct comparison; slider works by mouse, touch and keyboard.
- [ ] Invalid ids fail gracefully.

**Must Not Break:** P27 DataTable selection API.

---

## Prompt 44 — Share, Export & Printable Report

**Do:** Make results shareable and exportable.

**Requirements:**
1. `components/result/ShareMenu.tsx` (Popover): Copy link (toast), Web Share API when available (title/text/url), Download share card (PNG), Download report (print-optimised PDF via `window.print`).
2. `utils/shareCard.ts`: render a 1200×630 PNG on canvas — brand header, leaf image (rounded), disease, confidence gauge, date, and "Prototype" watermark; works in both themes (always rendered on a fixed light card).
3. `ReportView.tsx` + `@media print` stylesheet: a clean one-page report (logo, user name, date, image, diagnosis, confidence, severity, symptoms, prevention, management, disclaimer). Hides navbar, floating buttons, assistant, toasts.
4. Disclaimer text on report and share card: "AI-assisted suggestion; not a substitute for professional agronomic advice."
5. Share links point to the authenticated result route; add an in-page note that the recipient needs access (no public share links in this prototype; document as future work).

**Acceptance Criteria:**
- [ ] Share card downloads as a correct PNG; print preview shows a clean one-page report in light styling even when the app is in dark mode.

**Must Not Break:** P12 print button (now delegates to the report view).

---

# PHASE I — LIBRARY, FIELDS, SAVED ITEMS & ASSISTANT

## Prompt 45 — Disease Library (Encyclopedia)

**Do:** Build a public, searchable disease library.

**Requirements:**
1. Routes `/library` and `/library/:id` (public, inside PublicLayout/Layout depending on auth). Data from `GET /diseases` (extend mock with `GET /diseases/{id}` and optional `image_url` placeholder illustrations, `severity_typical`, `season`, `spreads_by: string[]`).
2. Library page: hero search (instant filter), crop filter chips, "Show healthy" switch, sort (A–Z / crop), responsive card grid with illustration/leaf icon, crop badge, severity badge, and hover animation; skeletons/empty/error states.
3. Detail page: `Tabs` (Overview, Symptoms, Prevention, Management, Related), breadcrumbs, "Scan a leaf for this" CTA, related diseases (same crop), and deep-linkable tab state (`?tab=`).
4. Link from the Result page ("Learn more about this disease"), command palette results (P37), and About.
5. SEO basics: `useDocumentTitle`, meta description per disease.

**Acceptance Criteria:**
- [ ] Search/filter instant and keyboard accessible; deep links open the correct tab.
- [ ] Works logged out and logged in.

**Must Not Break:** `/about` supported list; `GET /diseases` stays public.

---

## Prompt 46 — Bookmarks, Notes & Tags on Scans

**Do:** Let users organize their history.

**Requirements:**
1. Mock `PATCH /predictions/{id}` supporting `is_bookmarked`, `note` (≤ 500 chars), `tags` (≤ 5, each ≤ 20 chars, trimmed, deduped, lowercased); 422 on violations.
2. Result page: bookmark toggle (animated star), notes textarea with autosave (debounced 800 ms, "Saved" indicator, error recovery), tag input with chips and suggestions from the user's existing tags.
3. History: new "Bookmarked" filter switch and tag filter (`Select` multi), bookmark icon column in `DataTable`, note indicator icon with tooltip preview. Extend `GET /predictions/history` with `bookmarked` and `tag` params (mock + contract note).
4. Keep URL-synced filters from P14; keep all P14 empty states (add the bookmarked-empty copy).

**Acceptance Criteria:**
- [ ] Bookmark/note/tag changes persist and filter correctly; no lost edits on fast navigation (flush on unmount).

**Must Not Break:** P14 pagination/sort/filter behavior and P27 DataTable.

---

## Prompt 47 — My Fields (Plots) Management

**Do:** Add field/plot tracking and link scans to fields.

**Requirements:**
1. Mock endpoints per CONTRACT v2: full CRUD for `/fields`, `health_status` derived from the field's linked scans (latest confident result: healthy → healthy, mild → attention, severe → critical, no scans → unknown); `last_scan_at` computed; deleting a field unlinks (not deletes) scans (confirm via `ConfirmDialog`). Seed 3 fields for the demo user.
2. `pages/Fields.tsx` (`/fields`, protected): card grid with crop icon, area, location, health badge, last scan relative time, quick "Scan this field" button, "Add field" `Modal` form (name, crop `Select` from `GET /diseases`, area (acres, positive number), location), edit/delete menu, search + health filter. Empty state with illustration.
3. `/fields/:id` detail: summary header, health trend mini-chart, list of linked scans (DataTable), "Scan this field" (pre-selects field in the Scan wizard via `?field=ID` → sends optional `field_id`).
4. Scan wizard (P38) gets an optional field selector; Result page shows the linked field with a change option (`PATCH`).
5. Add Fields to Navbar and command palette.

**Acceptance Criteria:**
- [ ] CRUD works with validation; linking a scan updates the field's health and last-scan time.
- [ ] Deleting a field leaves scans intact.

**Must Not Break:** P38 wizard flow when no field is chosen.

---

## Prompt 48 — AgriBot: Context-Aware Assistant (Mock)

**Do:** Add a chat assistant UI that works fully offline with a rule-based mock, designed to swap to a real LLM backend later.

**Requirements:**
1. Mock `POST /assistant/chat`: rule-based responder using keywords + context (if `prediction_id` provided, answer from that prediction's `disease_info`, severity and treatment); canned helpful answers for common topics (photo tips, what is blight, prevention basics, how to use the app); polite fallback ("I can help with crop disease questions…"). Response latency 600–1400 ms. Document that the real backend will call an LLM and must keep the same contract. Never fabricate dosages/products; always include a short "consult an agricultural expert for severe cases" line on treatment answers.
2. `components/assistant/AssistantDrawer.tsx` opened by a floating button (bottom-right, hidden on `/scan` while analyzing) and by the Result page's "Ask AgriBot" (passes context). Chat UI: message bubbles, typing indicator, **token-by-token streaming effect** on assistant replies (client-side typed reveal, stop button), suggested prompt chips (context-aware), copy message, clear chat (confirm), auto-scroll with "jump to latest", keyboard `Enter` send / `Shift+Enter` newline, input max 500 chars with counter.
3. History persisted per user in `localStorage` (cap 50 messages) via a Zustand store; export chat as text.
4. Accessible: `aria-live="polite"` for new messages, focus management, labelled controls.
5. A subtle "AI-generated — may be inaccurate" notice in the drawer footer.

**Acceptance Criteria:**
- [ ] Context from a result produces a relevant answer; stop button halts streaming; chat survives reload.
- [ ] Works in both themes and as a bottom sheet on mobile.

**Must Not Break:** Layout z-index with Toasts, Tour, Command palette.

---

# PHASE J — SETTINGS, INTERNATIONALIZATION, PWA

## Prompt 49 — Settings Page (Appearance, Notifications, Security, Data)

**Do:** Build a full settings area.

**Requirements:**
1. `pages/Settings.tsx` (`/settings`, protected) with vertical `Tabs` (top tabs on mobile): **Profile** (link/shortcut to P15 sections), **Appearance** (theme via `SegmentedControl`, density, accent preset `forest|emerald|teal` implemented by swapping the `primary` CSS variables — extend P21/P22 so primary scale also uses CSS variables with the forest default identical to v1), **Language** (placeholder until P50), **Notifications** (`Switch`es for scan results, weather alerts, tips), **Security** (change password form, active session info mock, logout), **Data** (Export my data as JSON download, Replay tour, Reset demo data in mock mode, Delete account with typed-confirmation `ConfirmDialog`).
2. Persist settings through `PUT /users/me` `{settings}`; apply instantly (optimistic) and sync theme store/density/accent on login.
3. Mock endpoints: `POST /users/me/password` (validate current password; apply P7 password rules; 400 `INVALID_CURRENT_PASSWORD` generic message), `DELETE /users/me` (removes user+data, logs out), `GET /users/me/export` (all user data as JSON).
4. Unsaved-changes guard for forms; success/error toasts via `toast.promise`.

**Acceptance Criteria:**
- [ ] Accent/density/theme changes apply immediately and persist across sessions/devices (per user).
- [ ] Password change and delete flows validated and tested manually; export file downloads valid JSON.

**Must Not Break:** P15 Profile page (kept), `setUser` semantics.

---

## Prompt 50 — Internationalization: English, Hindi, Bengali

**Do:** Add multilingual UI.

**Requirements:**
1. `npm install i18next react-i18next i18next-browser-languagedetector`. Resources in `src/locales/{en,hi,bn}/common.json` (+ per-feature namespaces: `auth`, `dashboard`, `scan`, `result`, `history`, `profile`, `landing`, `help`). Detect order: user setting → localStorage → browser. Language switcher (`Select`/menu) in Navbar, public header, footer and Settings; persists to `settings.language`.
2. Extract strings from: Navbar, Auth pages, Landing, Dashboard, Scan wizard/Analyzing, Result (labels only), History headers/filters/empty states, Profile/Settings, Help FAQ headings, toasts, validation messages (`validation.ts` returns i18n keys). Use ICU-style plurals/interpolation (`{{count}} scans`).
3. Disease names/descriptions keep their data language (English) in this prototype, with a visible TODO list in `I18N_NOTES.md` explaining the plan for localized disease content from the backend.
4. Typography: load Noto Sans Devanagari and Noto Sans Bengali via Google Fonts with `font-display: swap` and fallbacks; ensure line-height and truncation are safe for these scripts.
5. Format dates/numbers via `Intl` using the active locale (update `utils/format.ts` to be locale-aware, keeping function names and signatures).
6. Set `<html lang>` dynamically; layout must not break with longer Hindi/Bengali strings (test at 375px).
7. **Translation quality note:** Hindi/Bengali strings are drafted for the prototype and must be reviewed by a native speaker before release — record this in `I18N_NOTES.md` and show nothing claiming they're verified.

**Acceptance Criteria:**
- [ ] Switching language updates all extracted UI instantly without reload and persists.
- [ ] No hardcoded English remains in the listed areas (grep checklist in `I18N_NOTES.md`); no layout breakage in hi/bn.

**Must Not Break:** Validation behavior (same rules, localized messages), tests added later.

---

## Prompt 51 — PWA, Offline Mode & Install Prompt

**Do:** Make the app installable and resilient offline.

**Requirements:**
1. `npm install -D vite-plugin-pwa`; configure with `registerType: "prompt"`, manifest (name CropCare, short_name, theme/background colors from tokens, `display: "standalone"`, `start_url: "/dashboard"`, icons 192/512 + maskable generated from the logo SVG), Workbox runtime caching: app shell precache, Google Fonts cache-first, images stale-while-revalidate. Do **not** cache `/predict` or auth responses.
2. `components/pwa/UpdatePrompt.tsx` (toast with "Update available — Reload") and `InstallPrompt.tsx` (captures `beforeinstallprompt`, shows a dismissible card in Settings/Dashboard; iOS hint "Share → Add to Home Screen").
3. `hooks/useOnlineStatus.ts` + the P28 status slot: `OfflineBanner` with `OfflineCloud` illustration and "You're offline — some features are unavailable".
4. Offline scan queue (mock-friendly): if offline when pressing Analyze, store the image (IndexedDB via a small `idb` wrapper, no extra dependency required) in a pending queue, show "Saved — will analyze when you're back online", and auto-process the queue on reconnect with notifications. Max 10 items; clear UX for failed items.
5. Offline fallback for cached read-only pages (Dashboard/History last-loaded data shown with "Last updated" notice using a lightweight `stale-while-revalidate` cache in `api.ts` for GETs — in-memory + localStorage, keyed by user, cleared on logout).

**Acceptance Criteria:**
- [ ] Lighthouse PWA installability passes in a production build/preview; app loads offline after first visit.
- [ ] Offline scan is queued and processed after reconnect; logout clears cached user data.

**Must Not Break:** Auth security (no cross-user cache leakage), `api.ts` contract.

---

# PHASE K — QUALITY, PERFORMANCE & RELEASE

## Prompt 52 — Performance: Code Splitting, Image Strategy & Bundle Budget

**Do:** Optimize load and runtime performance.

**Requirements:**
1. Convert all pages to `React.lazy` + `Suspense` with route-appropriate skeleton fallbacks; prefetch likely next routes on hover/focus of nav links (`onMouseEnter` dynamic import). Split heavy features into separate chunks: charts (Recharts), ImageEditor, Heatmap, AssistantDrawer, ProductTour, CommandPalette (lazy on first open).
2. Images: lazy-load thumbnails (`loading="lazy"`, `decoding="async"`, explicit width/height), blur-up placeholder for result images, downscale stored data URLs (mock) consistently, avoid layout shift.
3. Memoization audit: `React.memo`/`useMemo`/`useCallback` only where profiling shows benefit; Zustand selectors verified; list virtualization is **not** required (history is paginated) — document the decision.
4. `npm install -D rollup-plugin-visualizer`; add `npm run analyze`; set `build.chunkSizeWarningLimit`, manual chunks for `react`, `framer-motion`, `recharts`, `i18next`; record before/after sizes in `PERFORMANCE.md` with a budget (initial JS < 200 KB gzip target; document actuals honestly).
5. Add `web-vitals` logging (dev console only) and run Lighthouse (mobile) on Landing, Dashboard, Result; record scores and top 3 fixes in `PERFORMANCE.md`.

**Acceptance Criteria:**
- [ ] Initial bundle measurably smaller than before; every route still loads with a skeleton fallback and no flash of empty content.
- [ ] `PERFORMANCE.md` contains real measured numbers.

**Must Not Break:** Route transitions (P24), tour/palette behavior, PWA caching (P51).

---

## Prompt 53 — Accessibility Audit & Automated Tests

**Do:** Make quality verifiable.

**Requirements:**
1. Install `vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event vitest-axe` (dev). Configure Vitest (`jsdom`, setup file, `@/` alias).
2. Unit/component tests (aim ≥ 35 meaningful tests): `utils/format` (getInitials edge cases, formatPercent, timeAgo), `utils/validation`, `fileValidation`, `cn`, Button (loading/disabled), Input (error), Avatar fallback, Modal (focus trap/Esc), Tabs keyboard, Select keyboard, ConfidenceBar thresholds, authStore (login/logout/setUser), toast store, theme store, mockApi (auth errors, pagination, history filters, predict validation, 404/409 cases).
3. Integration tests: Login flow (valid/invalid, generic error message), Signup duplicate email, ProtectedRoute redirect, Scan→Result with mocked file, FeedbackControl lock.
4. Accessibility: `vitest-axe` assertions on Login, Dashboard, Result, History, Profile, Landing in both themes where feasible; manual keyboard-only walkthrough checklist and screen-reader smoke test notes in `A11Y_REPORT.md` (document real findings and fixes; no invented results).
5. Playwright (`npm i -D @playwright/test`): one e2e smoke test replaying `DEMO_SCRIPT.md` (login → scan with a bundled test image → result → history filter → profile edit → logout) in Chromium at desktop and 375px mobile viewport; screenshots saved to `e2e/screenshots/`.
6. Scripts: `npm test`, `npm run test:e2e`, `npm run typecheck`, `npm run lint`; all green.

**Acceptance Criteria:**
- [ ] `npm test` passes; e2e smoke passes against `npm run preview` with `VITE_USE_MOCK=true`.
- [ ] No axe violations at "serious/critical" level on the audited pages (or each remaining one documented in `KNOWN_ISSUES.md`).

**Must Not Break:** App behavior — fix defects found, but list each fix in the commit message.

---

## Prompt 54 — Demo Mode Control Panel & Scenario Switcher

**Do:** Make the college presentation foolproof.

**Requirements:**
1. `components/demo/DemoPanel.tsx` (only when `VITE_USE_MOCK==="true"`; opens with `Ctrl+Shift+D` or a tiny corner handle): scenario switcher (**Fresh user** [no data, onboarding], **Active farmer** [default seed], **Power user** [60+ scans across 90 days, 5 fields, many tags/notes]), network simulation (Normal / Slow 3G latency ×4 / Offline toggle / Fail next scan), force-uncertain-next-scan switch, language/theme quick toggles, "Reset demo data", "Replay tour", "Open DEMO_SCRIPT".
2. Extend the mock seed generator to produce the three scenarios deterministically (seeded PRNG).
3. **Presenter mode:** hides the demo banner/handle, enlarges the base font by 8%, disables tooltips' delays, and shows a small on-screen clicker legend; toggle with `Ctrl+Shift+P`.
4. Guided autopilot (optional, off by default): a step-by-step "Presenter checklist" overlay (not automation) that lists the next suggested demo action with a "Go there" button.
5. Update `DEMO_SCRIPT.md` with the new scenarios, 10-minute and 3-minute versions, and a pre-presentation checklist (clear cache, fonts loaded, sample images ready, battery/network/projector tests).
6. Provide `public/samples/` with 6 clearly-licensed or generated placeholder leaf images (document the license/source of each; if none are available, generate neutral synthetic images with canvas and say so) named for the demo hooks (`tomato_blight.jpg`, `potato_healthy.jpg`, `corn_rust.jpg`, `uncertain.jpg`, etc.) plus a "Try a sample" gallery on the Scan page (mock mode only).

**Acceptance Criteria:**
- [ ] Switching scenarios resets and re-seeds correctly with a confirmation; "Try a sample" runs a full scan with one click.
- [ ] The panel and banner never appear when `VITE_USE_MOCK=false`.

**Must Not Break:** Production builds with mock off (tree-shaken demo code).

---

## Prompt 55 — Final Polish, Documentation & Release (v1.0.0-prototype)

**Do:** Close the advanced edition with a full QA, documentation and release pass.

**Requirements:**
1. Visual QA matrix: every page × {light, dark} × {375, 768, 1280} × {en, hi, bn} spot-checked (Landing, Login, Signup, Onboarding, Dashboard, Insights, Advisory, Scan wizard, Analyzing, Result, Compare, History, Library, Fields, Profile, Settings, Help, About, 404). Record findings and fixes in `QA_MATRIX.md` (honest ✔/✘ with notes).
2. Token & consistency audit v2: no stray hex/arbitrary values (`npm run audit:colors` extended), consistent spacing/typography, all icons from lucide, all buttons via `Button`, all overlays via primitives, z-index scale documented in `DESIGN_TOKENS.md` (nav, dropdown, modal, toast, tour, assistant).
3. Regenerate `API_CONTRACT.md` to include **all** v1 + v2 endpoints/fields with status codes and error codes exactly as the mock behaves, plus a "What the backend must implement" checklist ordered by priority (auth → profile → predict → history → feedback → diseases → analytics → fields → notifications → assistant → advisory). Mark LLM/weather/heatmap as "replaceable integrations".
4. Update `frontend/README.md`: features list with screenshots (from e2e/Playwright), architecture diagram (mermaid) showing pages → hooks → `api.ts` → mock/real, folder map, scripts, env vars, testing, deployment, browser support.
5. Deployment: add `vercel.json` SPA rewrite (`/(.*)` → `/index.html`) and cache headers for `/assets`; document Vercel/Netlify steps and required env (`VITE_USE_MOCK=true` for the demo deployment); verify `npm run build && npm run preview` and a deployed preview URL if possible.
6. Create `CHANGELOG.md` (v1.0.0-prototype), update `KNOWN_ISSUES.md` (explicit, no silent issues), add `CREDITS.md` (fonts, icons, libraries, sample images).
7. Final acceptance run: lint + typecheck + unit + e2e + build all green; Lighthouse (mobile) scores recorded for Landing/Dashboard/Result.
8. Commit and tag: `feat: advanced UI edition — theming, motion, analytics, explainability, fields, assistant, i18n, PWA` and `git tag v1.0.0-prototype`.
9. When the backend exists, proceed to **P20 (swap-over)** using the regenerated `API_CONTRACT.md`.

**Acceptance Criteria:**
- [ ] All automated checks green; `QA_MATRIX.md` has no unexplained ✘.
- [ ] The 10-minute and 3-minute demo scripts run cleanly on the deployed build.
- [ ] No page code changes needed to switch to a real backend beyond P20's steps.

**Must Not Break:** Everything built in P1–P54.

---

## QUICK START ORDER (55-PROMPT EDITION)

`P1 → P19 → P21 → P22 → … → P55`, then **P20** when FastAPI exists.

| Block | Prompts | What you get |
|---|---|---|
| Foundation (original) | P1–P8 | Setup, tokens, UI kit, mock API, auth, routing, layout |
| Core app (original) | P9–P16 | Dashboard, scan flow, result, feedback, history, profile, about |
| Polish (original) | P17–P19 | Responsive, states sweep, QA + demo hardening |
| Design system v2 | P21–P28 | Dark mode, motion, brand, overlays, tables, notifications |
| Public & onboarding | P29–P32 | Landing, auth v2, onboarding + tour, help/legal |
| Insights | P33–P37 | Bento dashboard, charts, advisory, health score, command palette |
| Scan & result | P38–P44 | Wizard + image tools, scan animation, result v2, heatmap, planner, compare, share |
| Library & productivity | P45–P48 | Disease library, bookmarks/notes, fields, AgriBot |
| Platform | P49–P51 | Settings, Hindi/Bengali, PWA/offline |
| Quality & release | P52–P55 | Performance, tests/a11y, demo mode, final release |

**If time is short (minimum impressive demo):** P1–P19, then P21–P24, P29, P33, P34, P40, P54.
