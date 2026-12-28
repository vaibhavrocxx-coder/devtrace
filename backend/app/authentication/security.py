from datetime import datetime, timedelta, timezone
import bcrypt
from cryptography.fernet import Fernet, InvalidToken
import jwt
from app.config import settings


def hash_password(plain_password: str) -> str:
    salt = bcrypt.gensalt(rounds=12)
    hashed = bcrypt.hashpw(plain_password.encode("utf-8"), salt)
    return hashed.decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"),
            hashed_password.encode("utf-8"),
        )
    except Exception:
        return False


def create_session_token(user_id: str, remember_me: bool = False) -> tuple[str, int]:
    now = datetime.now(timezone.utc)
    if remember_me:
        delta = timedelta(days=min(settings.REMEMBER_ME_EXPIRE_DAYS, 30))
    else:
        delta = timedelta(hours=settings.SESSION_EXPIRE_HOURS)

    expires_at = now + delta
    max_age_seconds = int(delta.total_seconds())
    payload = {
        "sub": user_id,
        "iat": int(now.timestamp()),
        "exp": int(expires_at.timestamp()),
        "remember": bool(remember_me),
    }
    token = jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return token, max_age_seconds


def decode_session_token(token: str) -> str | None:
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
        sub = payload.get("sub")
        return str(sub) if sub else None
    except Exception:
        return None


def encrypt_sensitive_value(raw_value: str) -> str:
    cleaned = (raw_value or "").strip()
    if not cleaned:
        return ""
    if "•" in cleaned:
        return ""
    fernet = Fernet(settings.fernet_key)
    return fernet.encrypt(cleaned.encode("utf-8")).decode("utf-8")


def decrypt_sensitive_value(encrypted_value: str | None) -> str:
    cleaned = (encrypted_value or "").strip()
    if not cleaned:
        return ""
    try:
        fernet = Fernet(settings.fernet_key)
        return fernet.decrypt(cleaned.encode("utf-8")).decode("utf-8")
    except (InvalidToken, Exception):
        return ""


def mask_git_token(encrypted_value: str | None) -> str:
    decrypted = decrypt_sensitive_value(encrypted_value)
    if not decrypted:
        return ""
    return "•" * 20
