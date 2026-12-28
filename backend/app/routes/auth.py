from fastapi import APIRouter, Depends, Response, status
from app.database.session import Session, func, or_
from app.authentication.dependencies import get_current_user
from app.authentication.security import (
    create_session_token,
    hash_password,
    verify_password,
)
from app.config import settings
from app.database.session import get_db
from app.models.user import UserInfo
from app.schemas.auth import AuthResponse, LoginRequest, RegisterRequest, UserInfoOut
from app.services.auth_service import serialize_user_info
from app.services.demo_seeder import seed_demo_workspace_for_user
from app.utilities.errors import AppError

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _set_session_cookie(response: Response, token: str, max_age: int) -> None:
    response.set_cookie(
        key=settings.SESSION_COOKIE_NAME,
        value=token,
        max_age=max_age,
        httponly=True,
        samesite="lax",
        secure=settings.SESSION_COOKIE_SECURE,
        path="/",
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    field_errors: dict[str, str] = {}

    existing_user_id = (
        db.query(UserInfo)
        .filter(func.lower(UserInfo.user_id) == payload.user_id.lower())
        .first()
    )
    if existing_user_id:
        field_errors["user_id"] = "This username is already taken."

    existing_email = (
        db.query(UserInfo)
        .filter(func.lower(UserInfo.email_id) == payload.email_id.lower())
        .first()
    )
    if existing_email:
        field_errors["email_id"] = "This email ID is already registered."

    if field_errors:
        raise AppError(
            status_code=status.HTTP_409_CONFLICT,
            message=next(iter(field_errors.values())),
            field_errors=field_errors,
        )

    new_user = UserInfo(
        user_id=payload.user_id,
        email_id=payload.email_id,
        name="",
        gituser_name="",
        git_token="",
        password_hash=hash_password(payload.password),
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    if settings.SEED_DEMO_ON_SIGNUP:
        seed_demo_workspace_for_user(db, new_user)
        db.refresh(new_user)

    token, max_age = create_session_token(new_user.user_id, remember_me=False)
    _set_session_cookie(response, token, max_age)

    return AuthResponse(
        user=serialize_user_info(new_user),
        token=token,
        message="Account created successfully.",
    )


@router.post("/login", response_model=AuthResponse)
def login(
    payload: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    identifier_lower = payload.identifier.lower()
    user = (
        db.query(UserInfo)
        .filter(
            or_(
                func.lower(UserInfo.user_id) == identifier_lower,
                func.lower(UserInfo.email_id) == identifier_lower,
            )
        )
        .first()
    )

    if not user or not verify_password(payload.password, user.password_hash):
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            message="Invalid credentials.",
        )

    if settings.SEED_DEMO_ON_SIGNUP:
        seed_demo_workspace_for_user(db, user)
        db.refresh(user)

    token, max_age = create_session_token(
        user.user_id,
        remember_me=payload.remember_me,
    )
    _set_session_cookie(response, token, max_age)

    return AuthResponse(
        user=serialize_user_info(user),
        token=token,
        message="Logged in successfully.",
    )


@router.post("/logout")
def logout(response: Response) -> dict[str, str]:
    response.delete_cookie(
        key=settings.SESSION_COOKIE_NAME,
        path="/",
        httponly=True,
        samesite="lax",
        secure=settings.SESSION_COOKIE_SECURE,
    )
    return {"message": "Logged out successfully."}


@router.get("/me", response_model=UserInfoOut)
def get_me(current_user: UserInfo = Depends(get_current_user)) -> UserInfoOut:
    return serialize_user_info(current_user)
