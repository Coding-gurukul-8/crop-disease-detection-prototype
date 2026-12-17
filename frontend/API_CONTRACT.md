# CropCare API contract (v1 + v2) — v1.0.0-prototype

This is exactly what the frontend calls and what the in-browser mock (`src/services/mock/mockApi.ts`) does today.
Every page reaches the API only through `src/services/api.ts`, so a backend that honours this document needs **no page changes** (see "Switching over").

> **Reality check.** The reference backend in `../backend` implements only the **v1 routes** (auth, profile, photo, stats, predict, history, prediction by id, feedback, diseases). Every route marked **v2** below is served by the mock only. With `VITE_USE_MOCK=false` the v2 screens (Insights, Fields, Advisory, notifications, assistant, scan organizer, settings sync, account export/delete) will receive 404 `NOT_FOUND` until the backend implements them. See the checklist at the end.

## General

- JSON with snake_case fields. Uploads are `multipart/form-data`.
- Auth: `Authorization: Bearer <access_token>`. Public routes: `POST /auth/register`, `POST /auth/login`, `POST /auth/forgot-password`, `POST /support/contact`, `GET /diseases`, `GET /diseases/{id}`. Everything else needs a token.
- Errors (non-2xx): `{ "detail": string, "error_code": string }`. FastAPI's default 422 list is tolerated by the client, but use this shape.
- `confidence` is a 0.0–1.0 fraction (multiplied by 100 only at display time). Dates are ISO 8601 with timezone; analytics day keys are `YYYY-MM-DD` in UTC.
- `image_url` / `profile_photo_url` are used directly as `<img src>`: send absolute URLs or `null` (never `""`). The mock uses data/blob URLs.
- CORS: allow the frontend origins (`http://localhost:5173`, `http://localhost:4173`, plus the deployed origin), methods `GET, POST, PUT, PATCH, DELETE, OPTIONS`, headers `Authorization, Content-Type`.
- A missing, malformed or unknown-user token gives **401 `NOT_AUTHENTICATED`**; the frontend then logs the user out.
- Unknown routes give **404 `NOT_FOUND`** (`"Route not found"`).
- `status 0 / NETWORK_ERROR` is produced by the client (or the mock's offline demo toggle), never by the server.

## Types

```
UserProfile {id, name, email, phone|null, location|null, profile_photo_url|null, preferred_crops: string[],
             created_at, last_login_at|null,
             settings?: UserSettings, onboarded?: boolean, farm_size?: FarmSize|null}               // settings/onboarded/farm_size = v2
UserSettings {theme: "light"|"dark"|"system", language: "en"|"hi"|"bn", density: "comfortable"|"compact",
              accent: "forest"|"emerald"|"teal", notifications: {scan_results, weather_alerts, tips: boolean}}
FarmSize     "small"|"medium"|"large"|"commercial"
Prediction   {id, crop, disease, confidence, is_confident, image_url|null, created_at,
              disease_info: {description, symptoms: string[], prevention: string[], management: string[]},
              // v2, all optional (older saved predictions omit them):
              field_id?: number|null, severity?: "none"|"low"|"moderate"|"high",
              alternatives?: {disease, confidence}[], treatment_completed?: string[],
              is_bookmarked?: boolean, note?: string, tags?: string[]}
Disease      {id, crop, disease, is_healthy, description, symptoms: string[], prevention: string[], management: string[],
              image_url?: string|null, severity_typical?: string, season?: string, spreads_by?: string[]}   // last four = v2, optional
CropField    {id, name, crop, area, location, health_status: "healthy"|"attention"|"critical"|"unknown",
              last_scan_at|null, created_at, updated_at}
AppNotification {id, type: "scan"|"weather"|"tip"|"system", title, body, created_at, read}
UserAnalytics {range: "7d"|"30d"|"90d", start_date, end_date,
               total_scans, previous_total_scans, diseases_detected, previous_diseases_detected,
               healthy_confirmed, previous_healthy_confirmed, average_confidence, previous_average_confidence,   // averages are 0.0–1.0
               daily_scans: {date, count}[],                 // one entry per day in range, zeros included
               disease_distribution: {label, count}[],       // sorted by count desc
               crop_breakdown: {label, count}[],             // sorted by count desc
               confidence_distribution: {bucket, min, max, count}[]}   // 10 buckets, 0–10% … 90–100% (last bucket includes 1.0)
WeatherAdvisory {location, generated_at, current: {condition, temp_c, humidity},
                 forecast: {date, day, condition, high_c, low_c}[],
                 disease_risk: {id, label, level: "low"|"moderate"|"high", reason}[]}
```

## Routes

### v1 (implemented by `../backend`)

| Route | Success | Errors (status `error_code`) |
|---|---|---|
| POST `/auth/register` `{name,email,password,phone?,location?}` | 200 `{access_token, token_type:"bearer"}` | 422 `VALIDATION_ERROR`, 409 `EMAIL_ALREADY_EXISTS` |
| POST `/auth/login` `{email,password}` | 200 token | 401 `INVALID_CREDENTIALS` (identical for unknown email and wrong password) |
| GET `/users/me` | 200 UserProfile | 401 `NOT_AUTHENTICATED` |
| PUT `/users/me` `{name?,phone?,location?,preferred_crops?}` (+ v2 `settings?,onboarded?,farm_size?`) | 200 UserProfile | 422 `VALIDATION_ERROR` |
| POST `/users/me/photo` field `file` | 200 UserProfile | 422 `FILE_REQUIRED` / `INVALID_IMAGE`, 400 `INVALID_FILE_TYPE`, 413 `FILE_TOO_LARGE` |
| GET `/users/me/stats` | 200 `{total_scans, diseases_detected, healthy_confirmed}` | |
| POST `/predict` field `file` (+ v2 optional form fields `crop_hint`, `field_id`) | 200 Prediction | 422 `FILE_REQUIRED` / `INVALID_IMAGE` / `VALIDATION_ERROR` (unknown `field_id`), 415 `UNSUPPORTED_MEDIA_TYPE`, 413 `FILE_TOO_LARGE`, 500 `INFERENCE_FAILED` |
| GET `/predictions/history?page&page_size&crop&disease&sort_by&sort_order` (+ v2 `bookmarked`, repeated `tag`) | 200 `{items, total, page, page_size, total_pages}` | 422 `VALIDATION_ERROR` |
| GET `/predictions/{id}` | 200 Prediction | 404 `PREDICTION_NOT_FOUND` |
| POST `/predictions/{id}/feedback` `{is_correct, actual_disease?, comment?}` | 200 `{id, prediction_id, is_correct}` | 404 `PREDICTION_NOT_FOUND`, 409 `FEEDBACK_ALREADY_EXISTS`, 422 `VALIDATION_ERROR` |
| GET `/diseases` (public) | 200 Disease[] | |

Note the two upload endpoints deliberately differ: a wrong file type is **400 `INVALID_FILE_TYPE`** on `/users/me/photo` but **415 `UNSUPPORTED_MEDIA_TYPE`** on `/predict`. The client shows `detail` either way.

### v2 (mock only today)

| Route | Success | Errors (status `error_code`) |
|---|---|---|
| POST `/auth/forgot-password` `{email}` (public) | 200 `{ok:true}` (same answer for any valid address) | 422 `VALIDATION_ERROR` |
| POST `/support/contact` `{name,email,message}` (public) | 200 `{ok:true}` | 422 `VALIDATION_ERROR` (name required, valid email, message ≥ 10 chars) |
| POST `/users/me/password` `{current_password,new_password}` | 200 `{ok:true}` | 400 `INVALID_CURRENT_PASSWORD`, 422 `VALIDATION_ERROR` (≥ 8 chars with a letter and a number, and different from the current one) |
| GET `/users/me/export` | 200 `{exported_at, user, predictions, fields, feedback, notifications}` | |
| DELETE `/users/me` | 200 `{ok:true}`; removes the user and all of their predictions, fields, feedback and notifications | |
| GET `/users/me/analytics?range=7d\|30d\|90d` (default `7d`) | 200 UserAnalytics; `previous_*` covers the immediately preceding window of equal length | 422 `VALIDATION_ERROR` |
| GET `/diseases/{id}` (public) | 200 Disease | 404 `NOT_FOUND` |
| PATCH `/predictions/{id}` any of `{treatment_completed: string[], is_bookmarked: boolean, note: string ≤ 500, tags: string[] ≤ 5 items of 1–20 chars, field_id: number\|null}` | 200 Prediction | 404 `PREDICTION_NOT_FOUND`, 422 `VALIDATION_ERROR` (unknown key, wrong type, `field_id` not owned) |
| DELETE `/predictions/{id}` | 200 `{ok:true}`; also removes that prediction's feedback | 404 `PREDICTION_NOT_FOUND` |
| GET `/fields` | 200 CropField[] (health is derived, see below) | |
| POST `/fields` `{name,crop,area,location}` | 200 CropField | 422 `VALIDATION_ERROR` |
| GET `/fields/{id}` | 200 CropField | 404 `FIELD_NOT_FOUND` |
| PATCH `/fields/{id}` any of `{name,crop,area,location}` | 200 CropField | 404 `FIELD_NOT_FOUND`, 422 `VALIDATION_ERROR` (unknown key or invalid value) |
| DELETE `/fields/{id}` | 200 `{ok:true}`; scans are kept and their `field_id` becomes `null` | 404 `FIELD_NOT_FOUND` |
| GET `/notifications` | 200 AppNotification[] (the mock returns newest first) | |
| POST `/notifications/{id}/read` | 200 `{ok:true}` | 404 `NOT_FOUND` |
| POST `/notifications/read-all` | 200 `{ok:true}` | |
| POST `/assistant/chat` `{message: 1–500 chars, prediction_id?: positive int}` | 200 `{reply, suggested_prompts: string[]}` | 404 `PREDICTION_NOT_FOUND` (when `prediction_id` is not the caller's), 422 `VALIDATION_ERROR` |
| GET `/advisory?location=<text>` | 200 WeatherAdvisory | 422 `VALIDATION_ERROR` (`location` missing/blank) |

## Behaviour to match

- **Register:** name required; email valid and lower-cased; password ≥ 8 chars with a letter and a number. Blank phone/location is stored as `null`. New accounts have `onboarded:false`.
- **Login** updates `last_login_at`.
- **Profile update:** only sent fields change; `null`/blank clears phone or location; name cannot be empty; email never changes; `preferred_crops` must be supported crops (duplicates removed); `settings` must be a complete valid object; `farm_size` must be a valid value or `null`.
- **Uploads:** JPEG, PNG or WEBP, at most 10 MB (`VITE_MAX_UPLOAD_SIZE_MB` is the client-side mirror).
- **Predict:** `is_confident` is `confidence >= 0.70`. The healthy class is named exactly `Healthy` (the result page relies on this). `severity` is `none` for healthy, otherwise `low` (≥ 0.85), `moderate` (≥ 0.65), else `high`. `alternatives` lists up to two other classes of the same crop.
- **History:** `page` defaults to 1; `page_size` defaults to 20, max 100. `sort_by` is `created_at` (default) or `confidence`; `sort_order` is `asc` or `desc` (default). `crop` and `disease` are case-insensitive and ANDed; `bookmarked` is `true`/`false`; repeated `tag` params are ANDed and lower-cased. Ties: newest id first. No results: `total_pages = 0`.
- **Field health** is derived, not stored: the latest *confident* scan linked to the field decides it — `healthy` if that scan is the healthy class, `critical` if its severity is `high`, otherwise `attention`; no confident scan → `unknown`. `last_scan_at` is the newest linked scan of any confidence. Limits: `name` ≤ 80 chars, `location` ≤ 120, `area` > 0 and ≤ 100 000, `crop` one of the supported crops.
- **Ownership:** another user's prediction, field or notification returns the same 404 as a missing one.
- **Feedback:** one per user per prediction.
- **Side effects the UI expects:** a successful `/predict` adds a `scan` notification; `/advisory` adds a `weather` notification for each `high` disease-risk item (deduplicated).

## Replaceable integrations

These are stand-ins in the mock; the contract (shape) must stay, the implementation can be swapped freely.

| Integration | Today (mock) | Replace with | Contract surface |
|---|---|---|---|
| **LLM assistant** | `services/mock/assistant.ts` keyword-matched canned replies | Any LLM behind `POST /assistant/chat`; keep `reply` + `suggested_prompts`, honour the 500-char limit, ground on the prediction when `prediction_id` is sent | `/assistant/chat` |
| **Weather / risk** | `services/mock/advisory.ts` deterministic fake forecast from the location text | A weather provider + a disease-risk rule set behind `GET /advisory` | `/advisory` |
| **Explainability heatmap** | Drawn **client-side** by `utils/mockHeatmap.ts`; no endpoint, nothing in the Prediction shape | Server-side Grad-CAM/saliency. Would need a new optional field (e.g. `heatmap_url`) and a small change in `components/result/HeatmapOverlay.tsx` — this one is **not** zero-page-change | none yet |
| **Inference model** | Picks a class from the file name / image hash | The real classifier behind `POST /predict` | `/predict` |

## What the backend must implement (priority order)

1. **Auth** — register, login, bearer-token validation, `NOT_AUTHENTICATED` 401 (✔ in `../backend`); then forgot-password and contact (v2).
2. **Profile** — `GET/PUT /users/me` incl. `settings`, `onboarded`, `farm_size`; photo upload; stats (v1 ✔, v2 fields ✘); password change, export, delete account (✘).
3. **Predict** — `POST /predict` with optional `crop_hint` and `field_id`; return `severity` and `alternatives` (v1 ✔ minus v2 fields).
4. **History** — pagination, filters, sort (✔) plus `bookmarked` and `tag` filters (✘); `GET /predictions/{id}` (✔); `PATCH` and `DELETE` (✘).
5. **Feedback** — one per user per prediction (✔).
6. **Diseases** — `GET /diseases` (✔), `GET /diseases/{id}` and the optional v2 attributes (✘).
7. **Analytics** — `GET /users/me/analytics` (✘). Pure aggregation over predictions.
8. **Fields** — CRUD with derived health, and `field_id` on predictions (✘).
9. **Notifications** — list, mark read, mark all read, plus server-side creation on scan/weather events (✘).
10. **Assistant** — `POST /assistant/chat` *(replaceable: LLM)* (✘).
11. **Advisory** — `GET /advisory` *(replaceable: weather provider)* (✘).

`✔` = present in `../backend` today, `✘` = missing. Run `backend/test_contract.py` for the v1 part.

## Switching over (P20)

1. Implement the checklist above, top to bottom.
2. Set `VITE_USE_MOCK=false` and `VITE_API_BASE_URL=<backend origin>` in `.env` (or in the host's environment variables) and rebuild — Vite inlines env vars at build time.
3. Confirm CORS allows PATCH and DELETE.
4. Walk `DEMO_SCRIPT.md`. The mock-only demo panel, demo banner and sample gallery are absent from builds with `VITE_USE_MOCK=false`.

For an offline demo against the mock, run `VITE_USE_MOCK=true npm run dev` without editing files.
