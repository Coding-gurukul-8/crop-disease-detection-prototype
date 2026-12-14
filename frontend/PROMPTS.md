# Frontend Prompt Set — Prototype-First Edition (Prompts 111–165)

**Why this edition exists.** The backend (Phase 2) and ML model (Phase 1) are not built yet, but the college demo needs a working frontend now. Every prompt below keeps the original numbering (111–165) and intent, but the data layer is **swappable**: `src/services/api.ts` is the only chokepoint, and it routes to either a **mock backend** (`VITE_USE_MOCK=true`, default for the demo) or the real FastAPI backend (`VITE_USE_MOCK=false`). Switching to the real backend later should require **zero page/component changes**.

## Global conventions (apply to every prompt)

1. **Stack:** Vite + React + TypeScript (`strict: true`) + Tailwind CSS v3 + React Router v6/7 + Zustand. Pinned to Tailwind 3 so `tailwind.config.js` tokens (Prompt 113) work as written.
2. **Contract-first types.** `src/types/index.ts` mirrors the future backend schemas field-for-field: `UserProfile` (id, name, email, phone, location, preferred_crops, profile_photo_url, created_at, last_login_at), `Prediction` (id, crop, disease, confidence 0–1 fraction, is_confident, image_url, created_at, disease_info), `DiseaseInfo` (crop, disease, description, symptoms, prevention, management), `Paginated<T>` (items, total, page, page_size, total_pages), `Stats` (total_scans, diseases_detected, healthy_confirmed), `ApiError` (status, detail, error_code).
3. **Mock backend rules** (`src/services/mock/`): in-browser only, persisted in `localStorage` (keys prefixed `mock-`), same routes/shapes/status codes as the real API (409 `EMAIL_ALREADY_EXISTS`, identical 401 message for wrong password and unknown email, 422 for bad file type, etc.), 400–900 ms artificial latency (1.5–2.5 s for `/predict` so the Analyzing screen is visible). Includes a seeded demo user (`demo@cropscan.app` / `Demo@1234`) with ~12 sample predictions so dashboard/history look alive on first load.
4. **Assumed 8 classes** (edit once the real `class_names.json` exists): Tomato — Early Blight / Late Blight / Healthy; Potato — Early Blight / Late Blight / Healthy; Pepper (bell) — Bacterial Spot / Healthy. Mock prediction is a deterministic hash of the file name+size → class, with confidence drawn so ~1 in 5 scans is below the 0.70 threshold (`is_confident:false`), so the uncertain-result UI can be demoed.
5. **Honesty banner.** While `VITE_USE_MOCK=true`, show a small, permanent, unobtrusive "Demo mode — predictions are simulated" chip in the navbar/footer. Never present mock output as a real diagnosis.
6. **Design:** all color/spacing/typography from Prompt 113 tokens only; every clickable uses `Button`; every spinner is `Spinner`; one toast pattern; one error-banner pattern.
7. **Dates:** one helper `formatDate()` in `src/utils/format.ts`, used everywhere. Confidence is always a 0–1 fraction in data and formatted ×100 only in `formatPercent()`.
8. **Each prompt ends with** `npm run build` (type-check) passing and a manual click-through of its acceptance criteria. Commit per prompt: `feat(frontend): prompt NNN — <title>`.

---

## 3.A Project Setup & Design System

### Prompt 111 — Initialize Vite + React + TypeScript ✅ DONE
**Do:** Scaffold `frontend/` with Vite (react-ts), Tailwind v3, React Router, Zustand.
**Requirements:** `npm create vite@latest frontend -- --template react-ts`; `npm i react-router-dom zustand`; `npm i -D tailwindcss@3 postcss autoprefixer`; `npx tailwindcss init -p`; set `"strict": true` explicitly in `tsconfig.app.json` (the template does NOT enable it); set Tailwind `content` globs; replace `src/index.css` with the three `@tailwind` directives; verify `text-red-500` renders; add `.env.example` (`VITE_USE_MOCK`, `VITE_API_BASE_URL`, `VITE_MAX_UPLOAD_SIZE_MB`).
**Acceptance:** [x] dev server runs [x] strict confirmed [x] Tailwind class applies (computed `rgb(239,68,68)`) [x] router + zustand in dependencies [x] `npm run build` passes.

### Prompt 112 — Folder Structure ✅ DONE
**Do:** Create `src/{components/ui, pages, services/mock, store, hooks, assets, types, utils}`.
**Requirements:** Delete Vite boilerplate (`App.css`, counter, `assets/react.svg`, `public/vite.svg`, template README text). Keep empty folders with `.gitkeep`. Add path alias `@/` → `src/` in `vite.config.ts` and `tsconfig.app.json` (`baseUrl`/`paths`).
**Acceptance:** [x] all folders exist [x] no leftover starter files [x] `@/` imports build (verified with a test import, then removed).

### Prompt 113 — Tailwind Design Tokens
**Do:** Define the green palette, neutrals, typography in `tailwind.config.js`; document in `src/DESIGN_TOKENS.md`.
**Requirements:** `primary` 50–900 anchored on `#1B4332` (900), `#2D6A4F` (700), `#95D5B2` (200) from the project report; `neutral` scale; semantic `warning` (amber) and `danger` (red) for the uncertain-result and error states; Inter via Google Fonts `<link>` in `index.html`, `fontFamily.sans = ['Inter', 'system-ui', ...]`; extend (don't replace) default spacing; check WCAG AA contrast for `primary-700` on white and white on `primary-600`.
**Acceptance:** [ ] `bg-primary-600` renders the intended green [ ] DESIGN_TOKENS.md lists every token [ ] contrast verified.

### Prompt 114 — Button
**Do:** `components/ui/Button.tsx` with `variant` primary/secondary/ghost, `size` sm/md/lg, `disabled`, `loading`, `type`, `onClick`, optional `className`, optional `as`/`to` link support (renders a router `Link` styled as a button).
**Requirements:** `loading` shows an inline spinner, blocks clicks, no layout shift (reserve width); `disabled` → opacity-50 + `cursor-not-allowed` + handler not fired; min touch target 44px on `md`/`lg`; visible focus ring. Use a temporary inline spinner with `// TODO(116)`.
**Acceptance:** [ ] 3 variants distinct [ ] loading blocks + no resize [ ] disabled blocks.

### Prompt 115 — Card, Input, Avatar
**Do:** `Card.tsx`, `Input.tsx`, `Avatar.tsx`.
**Requirements:** Card (children, className). Input (`label, type, value, onChange(value), error, placeholder, required`, plus `name`, `autoComplete`, `hint`; label wired via `htmlFor`/`id`; `aria-invalid` + `aria-describedby` for errors; password show/hide toggle when `type="password"`). Avatar (`photoUrl, name, size`; initials = first letter of first + last word, single word → one letter, empty → "?"; `<img>` falls back to initials on `onError`).
**Acceptance:** [ ] Card wraps anything [ ] Input shows/clears error [ ] Avatar handles null/empty/one-word/broken URL.

### Prompt 116 — Spinner
**Do:** `Spinner.tsx` (`size`, `className`) using `animate-spin`, primary color, `role="status"` + visually-hidden "Loading". Replace Button's temporary spinner.
**Acceptance:** [ ] animates [ ] 3 sizes [ ] accessible label [ ] Button uses it.

### Prompt 117 — React Router Setup
**Do:** `App.tsx` with `BrowserRouter` + `Routes` (pick one API, use it consistently): `/login`, `/signup`, `/dashboard`, `/scan`, `/scan/result/:id`, `/history`, `/history/:id` (reuses the Result view), `/profile`, `/about`, `/` (redirect), `*` (Not Found page with link home).
**Requirements:** pages are stubs that render their own name; structure routes as nested layout routes so `ProtectedRoute` (124) and `Layout` (162) can wrap a group without restructuring.
**Acceptance:** [ ] all URLs render [ ] unknown path → Not Found [ ] `/` redirects.

### Prompt 118 — API Service Wrapper (mock/real switch)
**Do:** `services/api.ts` exporting `apiRequest<T>(path, options)`, `apiGet`, `apiPost`, `apiPut`, `apiPostFormData`, and a typed `ApiError` class.
**Requirements:** read `import.meta.env.VITE_API_BASE_URL` (default `http://localhost:8000`) and `VITE_USE_MOCK`. If mock → dispatch to `services/mock/router.ts` (matches method+path, returns same shapes, throws same `ApiError`s). If real → `fetch` with `Authorization: Bearer <token>` when a token exists, JSON content-type only for non-`FormData` bodies, parse JSON, throw `ApiError(status, detail, error_code)` on non-2xx, and map `TypeError` (network failure) to `ApiError(0, "Unable to reach the server…", "NETWORK_ERROR")`. Token read from `authStore` (after 119) — no stale direct-localStorage reads.
**Acceptance:** [ ] same call sites work in both modes [ ] FormData not forced to JSON [ ] errors are typed [ ] no-token requests omit the header.

---

## 3.B Auth State & Pages

### Prompt 119 — Zustand Auth Store
**Do:** `store/authStore.ts` + `types/index.ts`. State: `user`, `token`, `isAuthenticated`, `login(user, token)`, `logout()`, `setUser(user)`; `persist` middleware, key `crop-disease-auth`.
**Acceptance:** [ ] survives reload [ ] logout clears storage [ ] `setUser` touches only `user`. Update `api.ts` to read the token here.

### Prompt 120 — Signup Page
**Do:** `pages/Signup.tsx`: name, email, password, optional phone/location → `POST /auth/register` (`UserCreate`: name, email, password, phone, location) via `api.ts`. Centered card layout with logo; link to `/login`. State pattern: controlled `useState` (use the same on Login/Profile).
**Mock:** creates user in `mock-users`, returns `{access_token, token_type:"bearer"}`.
**Acceptance:** [ ] new user persists in mock DB and can log in afterwards.

### Prompt 121 — Login Page
**Do:** `pages/Login.tsx`: email + password → `POST /auth/login`; link to `/signup`; a "Use demo account" button that fills the seeded demo credentials (visible only in mock mode).
**Acceptance:** [ ] valid credentials succeed [ ] field names match `UserLogin`.

### Prompt 122 — Client-Side Validation
**Do:** validators in `utils/validators.ts` shared by all forms (required, email regex, password ≥ 8 with upper/lower/digit — mirrors planned backend Prompt 77). Field-level errors via `Input.error`; no API call when invalid. Comment: client validation is UX only; the server is authoritative.
**Acceptance:** [ ] empty/malformed/short blocked with field-specific messages [ ] valid examples (incl. `+`-tagged emails) pass.

### Prompt 123 — Server Error Display
**Do:** `components/ui/ErrorBanner.tsx` (red, `role="alert"`, dismissible) used by auth forms. Show the backend `detail` verbatim; on `EMAIL_ALREADY_EXISTS` add a "Log in instead" link. Login must show the single generic message — never hint whether the email exists. Clear on edit.
**Acceptance:** [ ] duplicate email shows real message [ ] wrong password and unknown email look identical [ ] clears on edit.

### Prompt 124 — ProtectedRoute
**Do:** `components/ProtectedRoute.tsx` as a layout route: authenticated → `<Outlet/>`, else `<Navigate to="/login" replace state={{ from: location }} />`. Login/Signup redirect back to `from` (fallback `/dashboard`); already-authenticated visitors to `/login` bounce to `/dashboard`. Document the decision.
**Acceptance:** [ ] protected routes redirect [ ] `/about`, `/login`, `/signup` stay public [ ] post-login returns to the requested page.

### Prompt 125 — Wire Auth Success → Dashboard
**Do:** after register/login success: call `GET /users/me` with the new token, then `authStore.login(user, token)`, then `navigate(from ?? "/dashboard", {replace:true})`. If `/users/me` fails, don't call `login()`; show an error (retry once first).
**Acceptance:** [ ] store holds token **and** full profile [ ] no partial-auth state on failure.

### Prompt 126 — Logout
**Do:** `hooks/useLogout.ts` → `authStore.logout()` + `navigate("/login")`. Also clear any cached page data held in module state. Temporary Dashboard button until the navbar (160), then remove it.
**Acceptance:** [ ] state + localStorage cleared [ ] `/dashboard` redirects to `/login` afterwards.

---

## 3.C Personalized Dashboard

### Prompt 127 — Greeting Header
**Do:** `pages/Dashboard.tsx` header "Welcome back, {first name}!" from `authStore` (no refetch; documented), with `Avatar`.
**Acceptance:** [ ] two different users see two different greetings.

### Prompt 128 — Avatar with Fallback
**Do:** pass `user.profile_photo_url` / `user.name` straight into `Avatar`. No dashboard-specific avatar logic.
**Acceptance:** [ ] initials when no photo [ ] photo after upload (156).

### Prompt 129 — Stats Cards
**Do:** `components/StatsCard.tsx` (`label, value, icon`) on `Card`; Dashboard calls `GET /users/me/stats` and renders Total Scans, Diseases Detected, Healthy Confirmed.
**Acceptance:** [ ] numbers match the user's mock history [ ] new user shows 0/0/0.

### Prompt 130 — Recent Scans Table
**Do:** `components/RecentScansTable.tsx`: `GET /predictions/history?page=1&page_size=5&sort_by=created_at&sort_order=desc`; columns thumbnail, crop, disease, confidence (`ConfidenceBar` once 144 exists; plain % until then), date (`formatDate`). Low-confidence rows get a warning badge.
**Acceptance:** [ ] 5 newest first [ ] ×100 % formatting [ ] uncertain rows distinguishable.

### Prompt 131 — "+ New Scan" CTA
**Do:** primary `Button` (as link to `/scan`), top of dashboard, most prominent element.
**Acceptance:** [ ] navigates to `/scan` [ ] visible without scrolling on 375px.

### Prompt 132 — Loading & Empty States
**Do:** Spinner/skeleton while stats and recent scans load; empty state "No scans yet — start your first scan" with CTA. Build reusable `components/ui/EmptyState.tsx` and `Skeleton.tsx`.
**Acceptance:** [ ] throttled network shows loaders [ ] new user sees empty state.

### Prompt 133 — Click-Through to Detail
**Do:** rows link to `/history/:id`. Extract `components/PredictionDetail.tsx` + `hooks/usePrediction(id)` shared by Result (143) and this view. Decision documented: dedicated route, not modal.
**Acceptance:** [ ] row opens that exact prediction [ ] same component reused by 152.

### Prompt 134 — Responsive Dashboard
**Do:** stats grid `grid-cols-1 sm:grid-cols-3`; table wrapped in `overflow-x-auto` (**project-wide table pattern**, reused by History); CTA touch target ≥ 44px.
**Acceptance:** [ ] no horizontal page overflow at 375/414px [ ] desktop unchanged.

---

## 3.D Scan / Upload Flow

### Prompt 135 — Image Picker
**Do:** `pages/NewScan.tsx` with a drop zone (`onDragOver`/`onDragLeave`/`onDrop`) + hidden `<input type="file" accept="image/*">`; keyboard-accessible (Enter/Space opens picker); drag-over styling; state `File | null`.
**Acceptance:** [ ] drag-drop and click both select [ ] drag-over visual.

### Prompt 136 — Image Preview
**Do:** `URL.createObjectURL` preview, "Choose a different photo" control, revoke URL on replace/unmount (in a `useEffect` cleanup).
**Acceptance:** [ ] correct preview [ ] clear resets [ ] no leaks across repeated selections.

### Prompt 137 — Client-Side File Validation
**Do:** accept `image/jpeg|png|webp`, max `VITE_MAX_UPLOAD_SIZE_MB` (default 10). Specific error messages; invalid file never previews/uploads. Shared `utils/validateImage.ts` (reused by 156). Comment: UX only; server authoritative.
**Acceptance:** [ ] PDF rejected [ ] oversize rejected [ ] valid images pass.

### Prompt 138 — Wire Upload to `POST /predict`
**Do:** "Analyze" `Button` builds `FormData` with field `file`, calls `apiPostFormData("/predict")`. 
**Mock:** hashes name+size → class, creates Prediction (image stored as a downsized data-URL thumbnail in localStorage, with quota-failure fallback to `image_url:null`), prepends to the user's mock history, returns `Prediction` with real `id`.
**Acceptance:** [ ] request fires with file under `file` [ ] prediction returned with id.

### Prompt 139 — Analyzing Screen
**Do:** `pages/Analyzing.tsx` (or in-page state `isAnalyzing`): large Spinner, "Analyzing your photo…" with rotating sub-messages, no navigation controls. Duration = real request duration (no fake extra delay beyond the mock's own latency).
**Acceptance:** [ ] shown immediately on submit [ ] disappears exactly when the request resolves.

### Prompt 140 — Network/Server Error Handling
**Do:** catch `ApiError`; show `ErrorBanner` with `detail` (or the network message for `NETWORK_ERROR`); exit Analyzing; buttons "Try again" (same file) and "Start over". Dev-only toggle `?fail=1` in mock mode to force a failure for demos/tests.
**Acceptance:** [ ] forced failure shows message and exits Analyzing [ ] retry works without reload.

### Prompt 141 — "Open Camera" Placeholder
**Do:** disabled secondary Button + caption/tooltip "Camera capture coming soon" (accessible via `aria-describedby`).
**Acceptance:** [ ] visible, disabled, explained.

### Prompt 142 — Redirect to Result
**Do:** on success `navigate(`/scan/result/${id}`)`; the new prediction is passed through `usePrediction` cache so Result renders immediately, and refresh re-fetches by id.
**Acceptance:** [ ] auto-navigates [ ] refresh still shows the same prediction.

---

## 3.E Result Display

### Prompt 143 — Core Result Page
**Do:** `pages/Result.tsx` using `PredictionDetail`: image (fallback graphic if `image_url` null or broken), crop, disease, confidence %.
**Acceptance:** [ ] real values shown [ ] null image has a fallback.

### Prompt 144 — ConfidenceBar
**Do:** `components/ConfidenceBar.tsx(confidence: 0–1)`; thresholds documented in a comment: ≥0.85 primary green, 0.70–0.85 lime/amber-green, <0.70 amber. Used in Result, Recent Scans, History.
**Acceptance:** [ ] 0.95/0.60/0.40 visibly different [ ] expects a fraction.

### Prompt 145 — Symptoms / Prevention / Management
**Do:** description at top, then three independent accordions (`aria-expanded`, Symptoms open by default); render arrays as bullet lists, strings as paragraphs. Healthy classes show a "keep it healthy" message rather than empty sections.
**Acceptance:** [ ] all four fields shown [ ] accordions independent.

### Prompt 146 — Uncertain Result State
**Do:** when `is_confident === false`, amber banner with icon at top: "This result has lower confidence than usual. Retake the photo in better lighting or closer, or consult an agricultural expert." Rest of page still renders. Key strictly off `is_confident` — never recompute a threshold on the client.
**Acceptance:** [ ] shown only when false [ ] impossible to miss.

### Prompt 147 — "Scan Another"
**Do:** secondary Button → `/scan`; NewScan state fully reset (use `key` on route element or reset on mount).
**Acceptance:** [ ] empty picker after returning.

### Prompt 148 — "Was This Correct?" Feedback
**Do:** Yes/No control → `POST /predictions/{id}/feedback` (`is_correct`, optional `actual_disease` from `GET /diseases`, optional `comment`). After submit, show confirmation toast and lock the control; errors shown non-destructively.
**Acceptance:** [ ] yes/no rows stored in mock DB [ ] duplicates blocked in session.

---

## 3.F History Page

### Prompt 149 — Paginated History Table
**Do:** `pages/History.tsx`: `GET /predictions/history?page&page_size=20`, table (same columns as 130, `ConfidenceBar`), Prev/Next/numbered controls driven by `total_pages`; `overflow-x-auto` wrapper (pattern from 134).
**Acceptance:** [ ] correct paging [ ] controls disabled at the ends.

### Prompt 150 — Filtering
**Do:** Crop and Disease dropdowns populated from `GET /diseases` (disease options narrow to the selected crop), "All" option, combinable (AND), reset to page 1 on change. Keep filters/sort/page in the URL query string so Back preserves state.
**Acceptance:** [ ] crop filter [ ] crop+disease intersection [ ] "All" clears.

### Prompt 151 — Sorting
**Do:** sortable "Date" and "Confidence" headers toggling asc/desc (`sort_by` ∈ `created_at|confidence`), arrow indicator, persists across pages, resets to page 1 when changed.
**Acceptance:** [ ] both toggles work [ ] state persists on pagination.

### Prompt 152 — History Detail
**Do:** rows link to `/history/:id` rendering the same `PredictionDetail`/Result view with a "Back to History" link (query-string state preserved per 150).
**Acceptance:** [ ] same component reused (no duplicate) [ ] back keeps filters.

### Prompt 153 — History Empty & Loading States
**Do:** loading on every fetch (initial/page/filter/sort), no stale-empty flash; two distinct empties: "no scans yet" (CTA) vs "no scans match your filters" (Reset filters) decided from real totals.
**Acceptance:** [ ] both empties correct [ ] loaders on every change.

---

## 3.G Profile / Settings

### Prompt 154 — Profile Display
**Do:** `pages/Profile.tsx` from `authStore`: avatar, name, email (read-only, labelled), phone, location, preferred crops as chips; "Not set" for blanks.
**Acceptance:** [ ] all fields correct [ ] blanks handled.

### Prompt 155 — Edit Profile
**Do:** view/edit toggle; `PUT /users/me` with `{name, phone, location, preferred_crops}`; on success `setUser()`; Cancel discards locally. Email has no input.
**Acceptance:** [ ] saves + reflects in navbar [ ] cancel makes no call.

### Prompt 156 — Profile Photo Upload
**Do:** "Change photo" control → `utils/validateImage` → `POST /users/me/photo` (multipart, field `file`) → `setUser()`. Mock stores a resized data-URL.
**Acceptance:** [ ] new photo shows in Profile + navbar [ ] invalid files blocked client-side.

### Prompt 157 — Account Metadata
**Do:** muted read-only "Member since {created_at}" and "Last login: {last_login_at | 'First login'}" via `formatDate`.
**Acceptance:** [ ] correct dates [ ] never prints `null`/`undefined`.

### Prompt 158 — Validation & Toasts
**Do:** name required; phone/location optional (decision documented). `components/ui/Toast.tsx` + `store/toastStore.ts` + `<ToastHost/>` mounted once in `App`; use for profile save, photo upload, and feedback (148) — one pattern app-wide.
**Acceptance:** [ ] success vs error toasts distinct [ ] blank name blocked.

### Prompt 159 — Preferred Crops Multi-Select
**Do:** chip-style multi-select from the unique crops in `GET /diseases`; part of the single `PUT /users/me` save in 155.
**Acceptance:** [ ] options = supported crops only [ ] add/remove persists.

---

## 3.H Navigation, Layout & About

### Prompt 160 — Navbar
**Do:** `components/Navbar.tsx`: logo/name, `NavLink`s (Dashboard, Scan, History, Profile, About) with active styling, Avatar dropdown (Profile / Logout; closes on outside click and Esc), mobile hamburger menu below `md`, demo-mode chip. Public pages (login/signup) render a logo-only header. Remove the temporary logout button (126).
**Acceptance:** [ ] active link highlighted [ ] dropdown works [ ] mobile menu works.

### Prompt 161 — About Page
**Do:** `pages/About.tsx` with sections: About This Project, The Dataset, The Model, Supported Crops & Diseases (live from `GET /diseases`), Known Limitations. **Until Phase 1 docs exist, content that depends on real results (accuracy, dataset size) must be clearly marked "to be updated after training" — do not invent numbers.** Public route.
**Acceptance:** [ ] no fabricated metrics [ ] class list fetched, not hardcoded [ ] reachable logged out.

### Prompt 162 — Shared Layout
**Do:** `components/Layout.tsx` (Navbar + `<Outlet/>` + footer, `max-w-6xl` content, token padding). Compose: `ProtectedRoute` parent → `Layout` child → pages. `/about` uses `Layout` too (navbar shows login/signup links when logged out). Add a root `ErrorBoundary`.
**Acceptance:** [ ] one navbar everywhere [ ] About works logged in/out.

---

## 3.I Responsive & Visual Polish

### Prompt 163 — Responsive Pass
**Do:** review all pages at 375/768/1280. Drop zone is click-first on touch (big "Choose photo" button, drag text hidden on `pointer: coarse`). Tables follow the 134 pattern. Optional `RESPONSIVE_NOTES.md`.
**Acceptance:** [ ] no overflow [ ] touch targets ≥ 44px [ ] NewScan is mobile-first.

### Prompt 164 — Consistent Loading / Empty / Error States
**Do:** audit every fetching surface for `Spinner`, `ErrorBanner` (with Retry), `EmptyState`. Result handles 404/403 for a bad/foreign id with a clear "Scan not found" state.
**Acceptance:** [ ] every page consistent [ ] bad id handled.

### Prompt 165 — Final Visual QA & Demo Readiness
**Do:** audit against `DESIGN_TOKENS.md` (no stray hex, shared Button/Spinner everywhere, consistent spacing); run `npm run build` + `npm run lint`; Lighthouse accessibility ≥ 90; a `DEMO_SCRIPT.md` (login as demo user → dashboard → scan → uncertain result → history filter → profile edit) and `README.md` (install, `npm run dev`, mock vs real switch, demo credentials). Document remaining known issues explicitly. Commit: `feat: complete frontend (Phase 3)`.
**Acceptance:** [ ] consistent click-through [ ] demo script runs start-to-finish offline [ ] known issues listed.

---

## Switching from mock to the real backend (Phase 4 hand-off)
1. Set `VITE_USE_MOCK=false`, `VITE_API_BASE_URL=<backend url>`.
2. Diff `types/index.ts` against the real Pydantic schemas; fix drift in one place.
3. Replace the seeded 8 classes with `class_names.json` contents; update About content with real Phase 1 numbers.
4. Delete `services/mock/` once the real backend passes integration tests.
