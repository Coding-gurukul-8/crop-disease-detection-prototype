# CropCare API contract

For the FastAPI backend. It describes what the frontend and its mock do today.

## General
- JSON with snake_case fields. Uploads are `multipart/form-data` with the field `file`.
- Auth: `Authorization: Bearer <access_token>`. Everything except register, login and `/diseases` needs it.
- Errors: `{ "detail": string, "error_code": string }`. FastAPI's default 422 list is tolerated, but use this shape.
- `confidence` is a 0.0-1.0 fraction. Dates are ISO 8601 with a timezone.
- `image_url` and `profile_photo_url` are used directly as `<img src>`, so send absolute URLs, or `null` (never `""`).
- CORS: allow the frontend origins (`http://localhost:5173`, `http://localhost:4173`), methods GET/POST/PUT/OPTIONS, headers `Authorization` and `Content-Type`.

## Types
```
UserProfile {id, name, email, phone|null, location|null, profile_photo_url|null, preferred_crops: string[], created_at, last_login_at|null}
Prediction  {id, crop, disease, confidence, is_confident, image_url|null, created_at,
             disease_info: {description, symptoms: string[], prevention: string[], management: string[]}}
Disease     {id, crop, disease, is_healthy, description, symptoms: string[], prevention: string[], management: string[]}
```

## Routes
| Route | Success | Errors (status `error_code`) |
|---|---|---|
| POST `/auth/register` {name,email,password,phone?,location?} | `{access_token, token_type:"bearer"}` | 422 `VALIDATION_ERROR`, 409 `EMAIL_ALREADY_EXISTS` |
| POST `/auth/login` {email,password} | token | 401 `INVALID_CREDENTIALS` (same for unknown email and wrong password) |
| GET `/users/me` | UserProfile | |
| PUT `/users/me` {name?,phone?,location?,preferred_crops?} | UserProfile | 422 `VALIDATION_ERROR` |
| POST `/users/me/photo` | UserProfile | 422 `FILE_REQUIRED` / `INVALID_IMAGE`, 400 `INVALID_FILE_TYPE`, 413 `FILE_TOO_LARGE` |
| GET `/users/me/stats` | `{total_scans, diseases_detected, healthy_confirmed}` | |
| POST `/predict` | Prediction | 422 `FILE_REQUIRED` / `INVALID_IMAGE`, 415 `UNSUPPORTED_MEDIA_TYPE`, 413 `FILE_TOO_LARGE`, 500 `INFERENCE_FAILED` |
| GET `/predictions/history` | `{items, total, page, page_size, total_pages}` | 422 `VALIDATION_ERROR` |
| GET `/predictions/{id}` | Prediction | 404 `PREDICTION_NOT_FOUND` |
| POST `/predictions/{id}/feedback` {is_correct, actual_disease?, comment?} | `{id, prediction_id, is_correct}` | 404 `PREDICTION_NOT_FOUND`, 409 `FEEDBACK_ALREADY_EXISTS`, 422 `VALIDATION_ERROR` |
| GET `/diseases` (public) | Disease[] | |

A missing or invalid token gives 401 `NOT_AUTHENTICATED`; the frontend then logs out. Unknown routes give 404 `NOT_FOUND`.

## Behaviour to match
- **Register:** name required; email valid and lower-cased; password at least 8 characters with a letter and a number. Blank phone or location is stored as `null`.
- **Login** updates `last_login_at`.
- **Profile update:** only sent fields change; `null` clears phone or location; name cannot be empty; email never changes; `preferred_crops` must be supported crops (duplicates removed).
- **Uploads:** JPEG, PNG or WEBP, at most 10 MB.
- **Predict:** `is_confident` is `confidence >= 0.70`. The healthy class is named exactly `Healthy` (the result page relies on this).
- **History:** `page` defaults to 1; `page_size` defaults to 20, max 100. `sort_by` is `created_at` (default) or `confidence`; `sort_order` is `asc` or `desc` (default). `crop` and `disease` are case-insensitive and combined with AND. Ties: newest id first. No results: `total_pages = 0`.
- **Ownership:** another user's prediction returns the same 404 as a missing one.
- **Feedback:** one per user per prediction.

## Switching over
The reference implementation is in `../backend` (FastAPI, SQLite, stand-in model).

Set `VITE_USE_MOCK=false` and `VITE_API_BASE_URL` in `.env`, then restart the dev server or rebuild. For an offline demo, run `VITE_USE_MOCK=true npm run dev` without editing files.

## Added in P29–P32 (all mock-served today)

- `POST /auth/forgot-password {email}` -> `{ok:true}` (public, mock only; same answer for any address)
- `POST /support/contact {name,email,message}` -> `{ok:true}` (public; message min 10 chars)
- `PUT /users/me` also accepts `settings`, `onboarded` and `farm_size` (`"small"|"medium"|"large"|"commercial"|null`; `farm_size` is a P31 addition to the v2 contract). New registrations start with `onboarded:false`.
