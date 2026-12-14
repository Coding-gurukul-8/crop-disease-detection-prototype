# Crop Disease Detection — Frontend Prototype Prompt Library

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

## QUICK START ORDER

`P1 → P2 → P3 → P4 → P5 → P6 → P7 → P8 → P9 → P10 → P11 → P12 → P13 → P14 → P15 → P16 → P17 → P18 → P19` (P20 only after the backend exists).

**Minimum viable demo (if time is short):** P1–P9, P10–P12, P14, P19. These give login → dashboard → scan → result → history.
