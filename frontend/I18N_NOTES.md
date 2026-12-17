# Internationalization notes — Prompt 50

## Supported interface languages
- English (`en`)
- Hindi (`hi`)
- Bengali (`bn`)

Hindi and Bengali prototype strings are drafts. **A native speaker must review all translated strings before release.** No translation is represented as verified.

## Disease content localization plan (backend TODO)
1. Keep disease names, descriptions, symptoms, prevention and management content in English for this prototype.
2. Add backend locale negotiation (`Accept-Language` or an explicit locale query parameter).
3. Extend disease/advisory API schemas with stable content keys and localized text dictionaries keyed by `en`, `hi`, and `bn`.
4. Add database migration and admin workflow for reviewed translations; preserve English fallback when a locale is missing.
5. Return the selected locale and fallback metadata from the API; never machine-translate safety-critical treatment instructions at request time.
6. Have agronomy reviewers and native speakers review each localized disease record before publication.

## Translation quality
Hindi/Bengali text in this prototype is draft copy and requires native-speaker review before release.

## Current implementation scope / checklist
- [x] i18next + react-i18next + browser language detector configured.
- [x] English, Hindi, Bengali common resources and feature namespace resource files.
- [x] Language selector in authenticated navbar, public header, landing header, footer and Settings.
- [x] Persist language to local preference and `PUT /users/me` settings when signed in.
- [x] Synchronize saved user language after account settings hydrate.
- [x] Set `<html lang>` from active i18next locale.
- [x] Noto Sans Devanagari and Noto Sans Bengali loaded with `display=swap`; script-specific line-height/fallbacks.
- [x] Date, relative-time, percentage and file-size formatting use active `Intl` locale.
- [ ] Extract every remaining hardcoded string from Dashboard, Scan wizard/Analyzing, Result labels, History, Profile, Help FAQ, all auth pages, and all toasts/validation into the corresponding namespaces.
- [ ] Run a native-speaker review of Hindi and Bengali.
- [ ] Verify layout at 375px in all three languages.

## Hardcoded-English grep checklist
Run from `frontend` after extraction. Review matches rather than blindly translating data or proper nouns:
```powershell
Select-String -Path .\src\components\Navbar.tsx,.\src\components\PublicNavbar.tsx,.\src\components\Footer.tsx,.\src\components\landing\LandingHeader.tsx,.\src\pages\Login.tsx,.\src\pages\Signup.tsx,.\src\pages\ForgotPassword.tsx,.\src\pages\Dashboard.tsx,.\src\pages\NewScan.tsx,.\src\components\Analyzing.tsx,.\src\pages\Result.tsx,.\src\pages\History.tsx,.\src\pages\Profile.tsx,.\src\pages\Settings.tsx,.\src\pages\Help.tsx -Pattern '>[^<{]*[A-Za-z][^<{]*<|placeholder="[A-Za-z]|label="[A-Za-z]'
```
Disease content and user-provided data are intentionally not translated in this prototype.

## Native-speaker review workflow (still pending)
`I18N_REVIEW.csv` lists every UI string with English, Hindi draft and Bengali draft, plus empty
`*_reviewed_by` and `corrections` columns. Give it to a native Hindi and a native Bengali speaker (open in Excel;
the file is UTF-8 with BOM). Apply their corrections to `src/locales/{hi,bn}/*.json` using the `namespace` and
`key` columns, then run `npm test`. **Until a reviewer fills in the columns, nothing is verified.** The review has
not been done: an AI-drafted translation cannot stand in for a native-speaker sign-off.
