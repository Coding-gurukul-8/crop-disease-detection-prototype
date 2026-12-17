# Accessibility report (Prompt 53)

Scope: Landing, Login, Dashboard, New scan, Result, History and Profile, in light and dark themes. Tools: `vitest-axe` (jsdom) and `@axe-core/playwright` (Chromium, WCAG 2.0/2.1 A and AA tags). Only **serious** and **critical** findings fail a test.

## What was run

| Check | Where | Result |
|---|---|---|
| axe on Landing, Dashboard, Result, History, Profile (light + dark) | `src/pages/pages.a11y.test.tsx` (jsdom) | 10 tests pass |
| axe on Login, Input, Button | existing component tests (jsdom) | pass |
| axe on 7 pages x 2 themes in real Chromium, desktop 1280px | `e2e/a11y.spec.ts` | 14 pass |
| same, 375px mobile viewport | `e2e/a11y.spec.ts` | 14 pass |
| Keyboard behaviour: Select, Tabs, Modal (focus trap, Esc) | Vitest + user-event | pass |

jsdom has no layout engine, so **colour contrast is disabled in the jsdom tests**. Contrast is covered only by the Chromium run. "Moderate" and "minor" findings were not triaged. Pages not listed above (Settings, Fields, Insights, Advisory, About, legal pages, onboarding) were not audited.

## Real findings and fixes

| # | Finding | Fix |
|---|---|---|
| 1 | Confidence gauge: `aria-label` was on a plain `<div>`, so the `role="img"` SVG had no name (critical) | Label moved onto the SVG (`RadialGauge`) |
| 2 | Profile photo `<input type="file">` had no label (critical in jsdom; hidden by CSS in a browser) | `aria-label` added |
| 3 | Tailwind classes `dark:text-warning-300`, `dark:text-danger-300`, `text-warning-800`, `text-danger-600` referenced shades that did not exist, so no CSS was generated: dark-mode chips showed dark orange on dark (2.5 to 2.95:1) and some error messages had no colour | Shades added to `tailwind.config.js` |
| 4 | "Ask AgriBot" button: white on emerald-600 = 3.76:1; `aria-label` did not contain its visible text (WCAG 2.5.3) | emerald-700/800; label is now "Ask AgriBot" |
| 5 | Badge (warning, info), HealthScore "critical" label and the "Manage fields" link below 4.5:1 | Darker text shades, with dark-mode variants |
| 6 | Search button label did not include its visible text | Name now comes from the visible "Search" (screen-reader-only text on phones); shortcut hint is `aria-hidden` |
| 7 | Account menu button: avatar initials clashed with its label | Avatar `decorative` mode draws initials with CSS |
| 8 | "Loading charts" container had `aria-label` with no role | `role="status"` |
| 9 | Login "or" divider text about 2.5:1 | `text-ink-muted` |

Defects found by the e2e run that are not axe findings:

- **Phone layout overflow.** At 375px the navbar made every logged-in page 507px wide, so the browser zoomed out. The language switcher is hidden below `sm` (still in the Footer) and the icon-only logo is used on phones. `e2e/smoke.spec.ts` now asserts there is no horizontal scroll.
- **Scan wizard blocked on phones.** The floating AgriBot button covered the **Review**/**Analyze** buttons. It now sits above the bar on `/scan`.

## Manual checks: NOT YET PERFORMED

No manual keyboard-only or screen-reader session has been done for this report, so there are no results to record. Run these and write down what you actually observe.

Keyboard only (Tab, Shift+Tab, Enter, Space, Arrows, Esc):

- [ ] Skip link or first Tab stop reaches main content
- [ ] Login and Signup: every field and button reachable, errors announced
- [ ] Scan: choose photo, Review, Analyze, cancel the overlay with Esc
- [ ] Result: accordions, treatment checklist, Yes/No feedback, zoom controls
- [ ] History: filters (Select), sort buttons, pagination, row actions
- [ ] Profile: edit modal traps focus, Esc closes and returns focus
- [ ] Command palette (Ctrl K) and AgriBot drawer open, trap focus, close with Esc
- [ ] Visible focus ring on every control, in both themes

Screen reader (NVDA + Firefox/Chrome, VoiceOver + Safari; record versions):

- [ ] Landmarks and heading order on each page
- [ ] Result page announces disease, confidence and severity
- [ ] Toasts and form errors are announced
- [ ] Progress/overlay during analysis is announced

## Re-running

```
npm test                      # 111 Vitest tests
npm run typecheck && npm run lint
npx playwright install chromium
npm run test:e2e              # builds, serves npm run preview with VITE_USE_MOCK=true
```
