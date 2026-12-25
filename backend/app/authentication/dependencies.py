from fastapi import Depends, Request, status
from app.database.session import Session
from app.authentication.security import decode_session_token
from app.config import settings
from app.database.session import get_db
from app.models.user import UserInfo
from app.utilities.errors import AppError


def extract_token_from_request(request: Request) -> str | None:
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.lower().startswith("bearer "):
        return auth_header[7:].strip()
    cookie_token = request.cookies.get(settings.SESSION_COOKIE_NAME)
    if cookie_token:
        return cookie_token
    return None


def get_current_user(
    request: Request,
    db: Session = Depends(get_db),
) -> UserInfo:
    token = extract_token_from_request(request)
    if not token:
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            message="Authentication required. Please log in.",
        )

    user_id = decode_session_token(token)
    if not user_id:
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            message="Session expired or invalid. Please log in again.",
        )

    user = db.query(UserInfo).filter(UserInfo.user_id == user_id).first()
    if not user:
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            message="Session user no longer exists. Please log in again.",
        )

    return user
