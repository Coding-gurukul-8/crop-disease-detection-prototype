"""SQLite storage and password/token helpers (standard library only)."""
import base64
import hashlib
import hmac
import json
import os
import secrets
import sqlite3
import time
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path

DATA = Path(os.getenv("DATA_DIR", Path(__file__).parent / "data"))
UPLOADS = DATA / "uploads"
UPLOADS.mkdir(parents=True, exist_ok=True)
TOKEN_SECONDS = 7 * 24 * 3600

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL, phone TEXT, location TEXT, photo TEXT, preferred_crops TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL, last_login_at TEXT);
CREATE TABLE IF NOT EXISTS predictions (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, crop TEXT NOT NULL,
  disease TEXT NOT NULL, confidence REAL NOT NULL, image TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS feedback (id INTEGER PRIMARY KEY, prediction_id INTEGER NOT NULL, user_id INTEGER NOT NULL,
  is_correct INTEGER NOT NULL, actual_disease TEXT, comment TEXT, created_at TEXT NOT NULL,
  UNIQUE (prediction_id, user_id));
"""


@contextmanager
def connect():
    conn = sqlite3.connect(DATA / "cropcare.db")
    conn.row_factory = sqlite3.Row
    try:
        with conn:  # commits, or rolls back on error
            yield conn
    finally:
        conn.close()


def now_iso(days_ago: float = 0) -> str:
    moment = datetime.now(timezone.utc) - timedelta(days=days_ago)
    return moment.isoformat(timespec="milliseconds").replace("+00:00", "Z")


def _secret() -> bytes:
    if value := os.getenv("SECRET_KEY"):
        return value.encode()
    path = DATA / "secret.key"
    if not path.exists():
        path.write_text(secrets.token_hex(32))
    return path.read_text().encode()


def hash_password(password: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)
    return f"{salt.hex()}:{digest.hex()}"


def check_password(password: str, stored: str) -> bool:
    return hmac.compare_digest(hash_password(password, bytes.fromhex(stored.split(":")[0])), stored)


def _sign(payload: str) -> str:
    return hmac.new(_secret(), payload.encode(), hashlib.sha256).hexdigest()


def make_token(user_id: int) -> str:
    payload = base64.urlsafe_b64encode(f"{user_id}:{int(time.time()) + TOKEN_SECONDS}".encode()).decode()
    return f"{payload}.{_sign(payload)}"


def read_token(token: str) -> int | None:
    payload, _, signature = token.partition(".")
    if not hmac.compare_digest(signature.encode(), _sign(payload).encode()):
        return None
    user_id, expires = base64.urlsafe_b64decode(payload).decode().split(":")
    return int(user_id) if int(expires) > time.time() else None


def seed_demo() -> None:
    """Adds the demo account and its scans once. Only for demos (SEED_DEMO=1)."""
    demo = json.loads((Path(__file__).parent / "demo_seed.json").read_text(encoding="utf-8"))
    with connect() as conn:
        if conn.execute("SELECT 1 FROM users WHERE email = ?", (demo["email"],)).fetchone():
            return
        user_id = conn.execute(
            "INSERT INTO users (name, email, password, location, preferred_crops, created_at, last_login_at) VALUES (?,?,?,?,?,?,?)",
            (demo["name"], demo["email"], hash_password(demo["password"]), demo["location"],
             json.dumps(demo["preferred_crops"]), now_iso(45), now_iso(1)),
        ).lastrowid
        conn.executemany(
            "INSERT INTO predictions (user_id, crop, disease, confidence, created_at) VALUES (?,?,?,?,?)",
            [(user_id, s["crop"], s["disease"], s["confidence"], now_iso(s["days_ago"])) for s in demo["scans"]],
        )


with connect() as _conn:
    _conn.executescript(SCHEMA)
