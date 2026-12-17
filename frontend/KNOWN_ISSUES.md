# Known issues and limits

- **Predictions are fake.** The mock picks a class from the file name; it does not look at the image.
- **Mock data is not secure.** Accounts, including plain-text passwords, live in browser storage. Never enter a real password.
- **Storage full or disabled:** the app keeps working from memory, but new data and possibly the login are lost on reload.
- **"This is your first login"** shows only right after signup, because the mock records `last_login_at` on each login.
- **Login after logout** can return you to the page you logged out from instead of the dashboard.
- **Phones:** wide tables need a sideways swipe.
- **Fonts** load from Google Fonts; without internet the system font is used.
- **Not built:** camera capture, real password reset (the Forgot password page is mock-only and sends no email), photo removal, public share links.
- **Landing page:** the stats band is sample data and labelled so; Field tracking, Multilingual and Works offline carry a "Coming soon" badge until built. Legal pages are PLACEHOLDER text.
- **Remember me:** unchecked keeps the login in sessionStorage (gone when the tab closes); the mock database itself still lives in localStorage.
- **Testing:** 139 Vitest tests pass with `npm test`; `npm run test:e2e` runs a Playwright smoke test (DEMO_SCRIPT walkthrough, desktop and 375px) plus real-browser axe on 7 pages in both themes, 0 serious/critical findings. Not done: the manual keyboard and screen-reader walkthrough (checklist in `A11Y_REPORT.md`), axe on pages other than the 7 audited, and triage of moderate/minor findings. jsdom axe cannot check colour contrast; only the Chromium run does. Playwright needs `npx playwright install chromium` on a fresh machine.
- **Low-contrast token:** light-mode `ink-subtle` is about 2.5:1 on white. Only the instance axe flagged (Login "or" divider) was changed; other uses (placeholders, hints) were not flagged but should be reviewed before treating the whole app as AA.
- **Backend (`../backend`)** is a prototype: the model is a stand-in, there is no login rate limiting or database migration, uploaded images are readable by anyone who has their random URL, and tokens last 7 days with no revocation.
- **With the mock off** there is no demo banner, demo account button or Demo tools. Type the demo login by hand, and reset data by deleting the backend's `data/` folder.

- **Translations (hi/bn)** are drafted for the prototype and have not been reviewed by a native speaker. Disease names and descriptions stay in English (see `I18N_NOTES.md`).
- **Performance:** Lighthouse (mobile) scores are still not recorded; see `PERFORMANCE.md`.
- **Deployment:** `vercel.json` and `netlify.toml` exist, but no deployed preview URL has been produced or verified yet.
- **Fixed in this pass:** garbled characters (`Â°C`, `Â·`, broken bullets/checkmarks, garbled dashes in mock error messages) in 10 source files.
- **Hindi/Bengali:** `I18N_REVIEW.csv` is ready for native reviewers; no review has been done.
- **Disease advice text is general and unreviewed.** The descriptions, symptoms and advice for the 8 classes were written for the demo (no doses or product names). Check them against a trusted agricultural source before presenting them as fact.
- **Only one healthy class** (Soybean) exists in the dataset, so `healthy` always resolves to Soybean.
- **Demo panel (mock only):** `Ctrl+Shift+D` panel, `Ctrl+Shift+P` presenter mode. Firefox reserves `Ctrl+Shift+P`; use the panel's Presenter switch there. The sample leaf images are synthetic illustrations (see `public/samples/README.md`), not photos. The panel, presenter mode, checklist, sample gallery and `public/samples/` are absent from builds with `VITE_USE_MOCK=false` (verified by searching `dist`). The panel's own text is English only, like Demo tools.

## Added in P55 (explicit, no silent issues)
- **v2 endpoints exist only in the mock.** `../backend` implements the 11 v1 routes. With `VITE_USE_MOCK=false`, Insights, Fields, Advisory, notifications, assistant, scan organizer (PATCH/DELETE), password change, data export and account deletion get 404 `NOT_FOUND`. See the checklist in `API_CONTRACT.md`.
- **Hindi/Bengali coverage is partial.** Advisory, Compare, Disease detail, Field detail, Fields, Insights, Library, Onboarding, About, Not found, Privacy and Terms do not use `useTranslation`; their page text is English. Locale files are in sync (`npm run check:i18n`).
- **Browser QA not run.** The 342-cell matrix (`npm run qa:matrix`), e2e, axe contrast and Lighthouse were not executed in the authoring environment (no Chromium). `QA_MATRIX.md` says so per row.
- **Dark-mode colours changed after the token migration.** Off-palette `dark:` overrides were replaced by theme tokens. Not visually reviewed; re-run the axe e2e spec and look at the dark screenshots.
- **Scan overlay dots** moved up to about 5% when their arbitrary positions became token fractions (decorative only).
- **Heatmap is client-side.** Server-side Grad-CAM needs a small page change, not just a backend.
- **Button `bare` variant** renders a plain `<button>` with only the passed `className`; it has no tap animation or loading state.
- **Asset provenance** of the e2e fixture and PWA icons is unrecorded (see `CREDITS.md`).
- **Screenshots in `e2e/screenshots/`** predate the P55 changes.
