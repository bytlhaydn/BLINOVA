
import os
import time
import hmac
import hashlib
import secrets
import sqlite3
from contextlib import closing

from threading import RLock
from fastapi import HTTPException, Request, WebSocket

from backend.config import DB_PATH


COOKIE_NAME = "blinova_session"

SESSION_DURATION = 8 * 60 * 60

PBKDF2_ITERATIONS = 600_000

ALLOWED_ORIGINS = {
    "http://localhost:3000",
    "http://127.0.0.1:3000",
}

sessions = {}

session_lock = RLock()


def hash_password(password: str) -> str:

    salt = secrets.token_bytes(32)

    password_hash = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        PBKDF2_ITERATIONS,
    )

    return (
        f"{PBKDF2_ITERATIONS}$"
        f"{salt.hex()}$"
        f"{password_hash.hex()}"
    )


def verify_password(
    password: str,
    stored_hash: str,
) -> bool:

    try:

        iterations, salt, expected_hash = (
            stored_hash.split("$")
        )

        iterations = int(iterations)

        if not 100_000 <= iterations <= 2_000_000:
            return False

        calculated_hash = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            bytes.fromhex(salt),
            iterations,
        )

        return hmac.compare_digest(
            calculated_hash,
            bytes.fromhex(expected_hash),
        )

    except (ValueError, TypeError):
        return False


def init_users():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(DB_PATH)) as conn, conn:
        conn.execute("CREATE TABLE IF NOT EXISTS local_admin (id INTEGER PRIMARY KEY CHECK(id=1), username TEXT NOT NULL, password_hash TEXT NOT NULL)")
        username = os.getenv("WEB_USERNAME", "")
        password_hash = os.getenv("WEB_PASSWORD_HASH", "")
        if username and password_hash:
            conn.execute("INSERT OR IGNORE INTO local_admin VALUES (1, ?, ?)", (username, password_hash))


def setup_required():
    with closing(sqlite3.connect(DB_PATH)) as conn:
        return conn.execute("SELECT 1 FROM local_admin WHERE id=1").fetchone() is None


def register_admin(username, password):
    if not 1 <= len(username) <= 128 or not all(c.isascii() and (c.isalnum() or c in "_.-") for c in username):
        raise HTTPException(400, "Invalid username")
    if not 12 <= len(password) <= 256:
        raise HTTPException(400, "Password must contain 12-256 characters")
    if not setup_required():
        raise HTTPException(409, "Account already exists")
    try:
        with closing(sqlite3.connect(DB_PATH)) as conn, conn:
            conn.execute("INSERT INTO local_admin VALUES (1, ?, ?)", (username, hash_password(password)))
    except sqlite3.IntegrityError:
        raise HTTPException(409, "Account already exists")


def authenticate(username, password):
    with closing(sqlite3.connect(DB_PATH)) as conn:
        row = conn.execute("SELECT username, password_hash FROM local_admin WHERE id=1").fetchone()
    if not row or len(username)>128 or len(password)>256:
        return False
    valid = verify_password(password, row[1])
    return valid and hmac.compare_digest(username.encode(), row[0].encode())


def cleanup_sessions():

    now = time.monotonic()

    with session_lock:

        expired = [
            token
            for token, session in sessions.items()
            if session["expires_at"] <= now
        ]

        for token in expired:
            sessions.pop(token, None)


def create_session(username: str) -> str:

    cleanup_sessions()

    token = secrets.token_urlsafe(48)

    with session_lock:

        sessions[token] = {
            "username": username,
            "expires_at": (
                time.monotonic() + SESSION_DURATION
            ),
        }

    return token


def get_session(token: str | None):

    if not token:
        return None

    with session_lock:

        session = sessions.get(token)

        if not session:
            return None

        if session["expires_at"] <= time.monotonic():

            sessions.pop(token, None)

            return None

        return dict(session)


def destroy_session(token: str | None):

    if token:

        with session_lock:
            sessions.pop(token, None)


def require_auth(request: Request):

    token = request.cookies.get(COOKIE_NAME)

    session = get_session(token)

    if session is None:

        raise HTTPException(
            status_code=401,
            detail="Authentication required",
        )

    return session


def require_allowed_origin(request: Request):

    origin = request.headers.get("origin")

    if origin not in ALLOWED_ORIGINS:

        raise HTTPException(
            status_code=403,
            detail="Origin not allowed",
        )


def websocket_authenticated(
    websocket: WebSocket,
) -> bool:

    origin = websocket.headers.get("origin")

    if origin not in ALLOWED_ORIGINS:
        return False

    token = websocket.cookies.get(COOKIE_NAME)

    return get_session(token) is not None


