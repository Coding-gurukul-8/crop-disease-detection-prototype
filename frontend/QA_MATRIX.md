# QA matrix (v1.0.0-prototype)

**Honest status.** The authoring environment had no Chromium, so the 342 browser cells (19 pages x light/dark x 375/768/1280 x en/hi/bn) were **not run**. ⏳ means "not yet run", not "passed". Nothing below is marked ✔ unless a command actually verified it.

To fill the matrix: `npx playwright install chromium && npm run qa:matrix && npm run qa:report`, open the PNGs in `e2e/.results/qa/`, then replace the ⏳ column with the generated ✔/✘ and add a note for every ✘.

## Automated checks that did run

| Check | Result |
|---|---|
| `npm run lint` | ✔ 0 warnings, 0 errors |
| `npm run typecheck` | ✔ |
| `npm run audit:colors` (v2) | ✔ (started at 288 findings) |
| `npm run check:i18n` | ✔ 1,100 keys per language, 9 namespaces |
| `npm test` | ✔ 139 passed |
| `npm run build` | ✔ initial JS 157.8 KB gzip |
| `vite preview` route smoke (`/`, `/dashboard`, `/scan/result/1`, unknown path) | ✔ HTTP 200 |
| `npm run test:e2e` (smoke + axe) | ⏳ not run |
| Lighthouse mobile (Landing, Dashboard, Result) | ⏳ not run |

## Pages

| Page | Route | Browser matrix (2 themes x 3 widths x 3 langs) | hi/bn text (static check) | Notes |
|---|---|---|---|---|
| Landing | `/` | ⏳ not run | ✔ page calls `useTranslation` |  |
| Login | `/login` | ⏳ not run | ✔ page calls `useTranslation` |  |
| Signup | `/signup` | ⏳ not run | ✔ page calls `useTranslation` |  |
| Onboarding | `/welcome` | ⏳ not run | ✘ page has no `useTranslation`; text is English |  |
| Dashboard | `/dashboard` | ⏳ not run | ✔ page calls `useTranslation` |  |
| Insights | `/insights` | ⏳ not run | ✘ page has no `useTranslation`; text is English |  |
| Advisory | `/advisory` | ⏳ not run | ✘ page has no `useTranslation`; text is English |  |
| Scan wizard | `/scan` | ⏳ not run | ✔ page calls `useTranslation` |  |
| Analyzing | `/scan (overlay)` | ⏳ not run | not checked | Matrix cell captures the overlay mid-analysis. |
| Result | `/scan/result/:id` | ⏳ not run | ✔ page calls `useTranslation` |  |
| Compare | `/compare` | ⏳ not run | ✘ page has no `useTranslation`; text is English |  |
| History | `/history` | ⏳ not run | ✔ page calls `useTranslation` |  |
| Library | `/library` | ⏳ not run | ✘ page has no `useTranslation`; text is English |  |
| Fields | `/fields` | ⏳ not run | ✘ page has no `useTranslation`; text is English |  |
| Profile | `/profile` | ⏳ not run | ✔ page calls `useTranslation` |  |
| Settings | `/settings` | ⏳ not run | ✔ page calls `useTranslation` |  |
| Help | `/help` | ⏳ not run | ✔ page calls `useTranslation` |  |
| About | `/about` | ⏳ not run | ✘ page has no `useTranslation`; text is English |  |
| 404 | `*` | ⏳ not run | ✘ page has no `useTranslation`; text is English |  |

The language column is a page-level source check only: child components (navbar, footer, cards) may still be translated while the page body is not.

## Findings and fixes

| # | Finding | Status |
|---|---|---|
| 1 | Result page gave two siblings the same React key | ✔ fixed |
| 2 | `border-border`, `ring-primary`, `bg-primary` are not tokens and produced no CSS (Result, Compare, image slider, assistant) | ✔ fixed |
| 3 | Chart "primary" used an off-palette green | ✔ fixed (reads `--primary-600`) |
| 4 | 158 off-palette colour classes (slate, emerald, red, amber, gray) | ✔ mapped to tokens; dark mode needs a visual look |
| 5 | 50 arbitrary Tailwind values | ✔ replaced by named tokens |
| 6 | 30 numeric z-index values, with the assistant and toasts sharing 60 | ✔ named scale in `DESIGN_TOKENS.md` |
| 7 | ~50 raw `<button>` elements | ✔ migrated to `<Button>` |
| 8 | 12 pages are English-only in hi/bn | ✘ open: not translated in this pass (see `KNOWN_ISSUES.md`) |
| 9 | v2 endpoints missing from `../backend` | ✘ open: see checklist in `API_CONTRACT.md` |
