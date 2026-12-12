"""CropCare API, implementing frontend/API_CONTRACT.md."""
import io
import json
import math
import os
import re
import secrets
import sqlite3
from typing import Any

from fastapi import Body, Depends, FastAPI, File, Request, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image, ImageOps
from starlette.exceptions import HTTPException

import db
import inference

MAX_MB = int(os.getenv("MAX_UPLOAD_SIZE_MB", "10"))
THRESHOLD = 0.70
ORIGINS = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://localhost:4173,http://127.0.0.1:5173,http://127.0.0.1:4173",
).split(",")
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
CROPS = {d["crop"] for d in inference.DISEASES}

app = FastAPI(title="CropCare API")
app.add_middleware(CORSMiddleware, allow_origins=ORIGINS, allow_methods=["GET", "POST", "PUT"],
                   allow_headers=["Authorization", "Content-Type"])
app.mount("/uploads", StaticFiles(directory=db.UPLOADS), name="uploads")
if os.getenv("SEED_DEMO") == "1":
    db.seed_demo()


class ApiError(Exception):
    def __init__(self, status: int, detail: str, code: str):
        self.status, self.detail, self.code = status, detail, code


def error(status: int, detail: str, code: str) -> JSONResponse:
    return JSONResponse({"detail": detail, "error_code": code}, status)


def invalid(detail: str) -> ApiError:
    return ApiError(422, detail, "VALIDATION_ERROR")


@app.exception_handler(ApiError)
def on_api_error(_: Request, exc: ApiError):
    return error(exc.status, exc.detail, exc.code)


@app.exception_handler(RequestValidationError)
def on_validation(_: Request, exc: RequestValidationError):
    if any("file" in e["loc"] for e in exc.errors()):
        return error(422, 'A file is required in the "file" field', "FILE_REQUIRED")
    first = exc.errors()[0]
    return error(422, f"{first['loc'][-1]}: {first['msg']}", "VALIDATION_ERROR")


@app.exception_handler(HTTPException)
def on_http(_: Request, exc: HTTPException):
    return error(exc.status_code, str(exc.detail), "NOT_FOUND" if exc.status_code == 404 else "HTTP_ERROR")


def current_user(request: Request) -> sqlite3.Row:
    scheme, _, token = request.headers.get("authorization", "").partition(" ")
    user_id = db.read_token(token) if scheme.lower() == "bearer" else None
    if user_id:
        with db.connect() as conn:
            if user := conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone():
                return user
    raise ApiError(401, "Not authenticated", "NOT_AUTHENTICATED")


def text(value: Any) -> str | None:
    return value.strip() or None if isinstance(value, str) else None


def url_for(request: Request, name: str | None) -> str | None:
    base = os.getenv("PUBLIC_BASE_URL") or str(request.base_url)
    return f"{base.rstrip('/')}/uploads/{name}" if name else None


def profile(request: Request, row: sqlite3.Row) -> dict:
    keys = ("id", "name", "email", "phone", "location", "created_at", "last_login_at")
    return {**{k: row[k] for k in keys}, "preferred_crops": json.loads(row["preferred_crops"]),
            "profile_photo_url": url_for(request, row["photo"])}


def find_disease(crop: str, disease: str) -> dict:
    return next(d for d in inference.DISEASES if d["crop"] == crop and d["disease"] == disease)


def prediction(request: Request, row: sqlite3.Row) -> dict:
    info = find_disease(row["crop"], row["disease"])
    keys = ("id", "crop", "disease", "confidence", "created_at")
    return {**{k: row[k] for k in keys}, "is_confident": row["confidence"] >= THRESHOLD,
            "image_url": url_for(request, row["image"]),
            "disease_info": {k: info[k] for k in ("description", "symptoms", "prevention", "management")}}


def read_image(file: UploadFile, wrong_type: tuple[int, str]) -> Image.Image:
    if file.content_type not in ALLOWED_TYPES:
        raise ApiError(wrong_type[0], "Please upload a JPEG, PNG, or WEBP image", wrong_type[1])
    data = file.file.read(MAX_MB * 1024 * 1024 + 1)
    if len(data) > MAX_MB * 1024 * 1024:
        raise ApiError(413, f"File is too large — maximum size is {MAX_MB} MB", "FILE_TOO_LARGE")
    try:
        image = Image.open(io.BytesIO(data), formats=["JPEG", "PNG", "WEBP"])
        image = ImageOps.exif_transpose(image).convert("RGBA")
    except Exception as exc:  # corrupt, truncated or oversized image
        raise ApiError(422, "The uploaded file could not be read as an image", "INVALID_IMAGE") from exc
    flat = Image.new("RGB", image.size, "white")
    flat.paste(image, mask=image.getchannel("A"))
    return flat


def save_image(image: Image.Image, max_side: int) -> str:
    """Re-encodes as JPEG (which drops EXIF, including GPS) under a random name."""
    image.thumbnail((max_side, max_side))
    name = f"{secrets.token_hex(16)}.jpg"
    image.save(db.UPLOADS / name, "JPEG", quality=85)
    return name


# ---------- auth ----------

@app.post("/auth/register")
def register(body: dict = Body(...)):
    name, email = text(body.get("name")), (text(body.get("email")) or "").lower()
    password = body.get("password") if isinstance(body.get("password"), str) else ""
    if not name:
        raise invalid("Name is required")
    if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email):
        raise invalid("A valid email is required")
    if len(password) < 8 or not re.search(r"[A-Za-z]", password) or not re.search(r"\d", password):
        raise invalid("Password must be at least 8 characters with at least one letter and one number")
    try:
        with db.connect() as conn:
            user_id = conn.execute(
                "INSERT INTO users (name, email, password, phone, location, created_at) VALUES (?,?,?,?,?,?)",
                (name, email, db.hash_password(password), text(body.get("phone")), text(body.get("location")), db.now_iso()),
            ).lastrowid
    except sqlite3.IntegrityError as exc:
        raise ApiError(409, "Email is already registered", "EMAIL_ALREADY_EXISTS") from exc
    return {"access_token": db.make_token(user_id), "token_type": "bearer"}


@app.post("/auth/login")
def login(body: dict = Body(...)):
    email = (text(body.get("email")) or "").lower()
    password = body.get("password") if isinstance(body.get("password"), str) else ""
    with db.connect() as conn:
        user = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
        if not user or not db.check_password(password, user["password"]):
            raise ApiError(401, "Incorrect email or password", "INVALID_CREDENTIALS")
        conn.execute("UPDATE users SET last_login_at = ? WHERE id = ?", (db.now_iso(), user["id"]))
    return {"access_token": db.make_token(user["id"]), "token_type": "bearer"}


# ---------- users ----------

@app.get("/users/me")
def me(request: Request, user=Depends(current_user)):
    return profile(request, user)


@app.put("/users/me")
def update_me(request: Request, user=Depends(current_user), body: dict = Body(...)):
    changes: dict[str, str | None] = {}
    if "name" in body:
        if not (name := text(body["name"])):
            raise invalid("Name cannot be empty")
        changes["name"] = name
    for key in ("phone", "location"):
        if key in body:
            changes[key] = text(body[key])
    if "preferred_crops" in body:
        crops = body["preferred_crops"]
        if not isinstance(crops, list) or any(not isinstance(c, str) or c not in CROPS for c in crops):
            raise invalid("preferred_crops must be a list of supported crops")
        changes["preferred_crops"] = json.dumps(list(dict.fromkeys(crops)))
    with db.connect() as conn:
        for column, value in changes.items():  # column names come from the fixed list above
            conn.execute(f"UPDATE users SET {column} = ? WHERE id = ?", (value, user["id"]))
        return profile(request, conn.execute("SELECT * FROM users WHERE id = ?", (user["id"],)).fetchone())


@app.post("/users/me/photo")
def upload_photo(request: Request, user=Depends(current_user), file: UploadFile = File(...)):
    name = save_image(read_image(file, (400, "INVALID_FILE_TYPE")), 320)
    with db.connect() as conn:
        conn.execute("UPDATE users SET photo = ? WHERE id = ?", (name, user["id"]))
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user["id"],)).fetchone()
    if user["photo"]:
        (db.UPLOADS / user["photo"]).unlink(missing_ok=True)
    return profile(request, row)


@app.get("/users/me/stats")
def stats(user=Depends(current_user)):
    with db.connect() as conn:
        rows = conn.execute("SELECT crop, disease FROM predictions WHERE user_id = ?", (user["id"],)).fetchall()
    healthy = sum(find_disease(r["crop"], r["disease"])["is_healthy"] for r in rows)
    return {"total_scans": len(rows), "diseases_detected": len(rows) - healthy, "healthy_confirmed": healthy}


# ---------- predictions ----------

@app.post("/predict")
def predict(request: Request, user=Depends(current_user), file: UploadFile = File(...)):
    image = read_image(file, (415, "UNSUPPORTED_MEDIA_TYPE"))
    try:
        crop, disease, confidence = inference.predict(image, file.filename or "")
        find_disease(crop, disease)  # the model must only return known classes
    except Exception as exc:
        raise ApiError(500, "Prediction failed. Please try again.", "INFERENCE_FAILED") from exc
    name = save_image(image, 480)
    with db.connect() as conn:
        new_id = conn.execute(
            "INSERT INTO predictions (user_id, crop, disease, confidence, image, created_at) VALUES (?,?,?,?,?,?)",
            (user["id"], crop, disease, confidence, name, db.now_iso()),
        ).lastrowid
        return prediction(request, conn.execute("SELECT * FROM predictions WHERE id = ?", (new_id,)).fetchone())


@app.get("/predictions/history")
def history(request: Request, user=Depends(current_user), page: int = 1, page_size: int = 20,
            crop: str = "", disease: str = "", sort_by: str = "created_at", sort_order: str = "desc"):
    if not 1 <= page <= 1_000_000 or not 1 <= page_size <= 100:
        raise invalid("page or page_size is out of range")
    if sort_by not in ("created_at", "confidence"):
        raise invalid("sort_by must be one of: created_at, confidence")
    if sort_order not in ("asc", "desc"):
        raise invalid("sort_order must be one of: asc, desc")
    where, args = "user_id = ?", [user["id"]]
    for column, value in (("crop", crop), ("disease", disease)):
        if value:
            where += f" AND lower({column}) = lower(?)"
            args.append(value)
    with db.connect() as conn:
        total = conn.execute(f"SELECT COUNT(*) FROM predictions WHERE {where}", args).fetchone()[0]
        rows = conn.execute(  # sort_by and sort_order were checked against fixed lists above
            f"SELECT * FROM predictions WHERE {where} ORDER BY {sort_by} {sort_order}, id DESC LIMIT ? OFFSET ?",
            [*args, page_size, (page - 1) * page_size],
        ).fetchall()
    return {"items": [prediction(request, r) for r in rows], "total": total, "page": page,
            "page_size": page_size, "total_pages": math.ceil(total / page_size)}


def own_prediction(user: sqlite3.Row, prediction_id: int) -> sqlite3.Row:
    with db.connect() as conn:
        row = None
        if 0 < prediction_id < 2**63:
            row = conn.execute("SELECT * FROM predictions WHERE id = ? AND user_id = ?", (prediction_id, user["id"])).fetchone()
    if not row:
        raise ApiError(404, "Prediction not found", "PREDICTION_NOT_FOUND")
    return row


@app.get("/predictions/{prediction_id}")
def get_prediction(prediction_id: int, request: Request, user=Depends(current_user)):
    return prediction(request, own_prediction(user, prediction_id))


@app.post("/predictions/{prediction_id}/feedback")
def feedback(prediction_id: int, user=Depends(current_user), body: dict = Body(...)):
    own_prediction(user, prediction_id)
    correct = body.get("is_correct")
    if not isinstance(correct, bool):
        raise invalid("is_correct must be true or false")
    try:
        with db.connect() as conn:
            new_id = conn.execute(
                "INSERT INTO feedback (prediction_id, user_id, is_correct, actual_disease, comment, created_at) VALUES (?,?,?,?,?,?)",
                (prediction_id, user["id"], correct, text(body.get("actual_disease")), text(body.get("comment")), db.now_iso()),
            ).lastrowid
    except sqlite3.IntegrityError as exc:
        raise ApiError(409, "Feedback has already been submitted for this prediction", "FEEDBACK_ALREADY_EXISTS") from exc
    return {"id": new_id, "prediction_id": prediction_id, "is_correct": correct}


@app.get("/diseases")
def diseases():
    return inference.DISEASES
