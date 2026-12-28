from fastapi import APIRouter, Depends, Response, status
from app.database.session import Session
from app.authentication.dependencies import get_current_user
from app.authentication.security import (
    decrypt_sensitive_value,
    encrypt_sensitive_value,
    hash_password,
    verify_password,
)
from app.config import settings
from app.database.session import get_db
from app.integrations.github import (
    clear_github_cache,
    fetch_authenticated_user,
    verify_user_github_credentials,
)
from app.models.user import UserInfo
from app.schemas.auth import UserInfoOut
from app.schemas.user import (
    GitHubConnectRequest,
    PasswordChangeRequest,
    ProfileUpdateRequest,
    UserSettingsOut,
    UserSettingsUpdateRequest,
)
from app.services.auth_service import serialize_user_info
from app.services.project_scanner import clear_project_overview_cache
from app.utilities.errors import AppError

router = APIRouter(prefix="/api/users", tags=["Users"])


@router.put("/profile", response_model=UserInfoOut)
def update_profile(
    payload: ProfileUpdateRequest,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> UserInfoOut:
    current_user.name = payload.name.strip()
    github_changed = False

    if payload.gituser_name is not None:
        next_gh_user = payload.gituser_name.strip()
        if next_gh_user != (current_user.gituser_name or ""):
            github_changed = True
        current_user.gituser_name = next_gh_user

    if payload.git_token is not None:
        raw_token = payload.git_token.strip()
        if raw_token == "":
            if current_user.git_token:
                github_changed = True
            current_user.git_token = ""
        elif not all(ch == "•" for ch in raw_token):
            current_user.git_token = encrypt_sensitive_value(raw_token)
            github_changed = True

    db.add(current_user)
    db.commit()
    db.refresh(current_user)

    if github_changed:
        clear_github_cache()
        clear_project_overview_cache()

    return serialize_user_info(current_user)


@router.post("/github/verify")
def verify_github(
    current_user: UserInfo = Depends(get_current_user),
) -> dict:
    return verify_user_github_credentials(current_user)


@router.get("/github/token")
def get_github_token(
    response: Response,
    current_user: UserInfo = Depends(get_current_user),
) -> dict:
    """
    Returns the decrypted GitHub personal access token for the authenticated user.
    Strictly disables browser and proxy caching.
    """
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private"
    response.headers["Pragma"] = "no-cache"
    response.headers["Expires"] = "0"
    decrypted = decrypt_sensitive_value(current_user.git_token)
    has_stored_token = bool((current_user.git_token or "").strip())
    return {
        "git_token": decrypted,
        "has_token": bool(decrypted),
        "decrypt_error": bool(has_stored_token and not decrypted),
    }


@router.post("/github/connect")
def connect_github(
    payload: GitHubConnectRequest,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> dict:
    """
    Connects the user's GitHub account using a Personal Access Token.
    Validates token live against GitHub /user endpoint, automatically detects
    the authenticated GitHub username, and encrypts the token.
    Gracefully handles offline or network-isolated environments without 500 errors.
    """
    raw_token = payload.git_token.strip()
    if not raw_token or "•" in raw_token:
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            message="Please enter a valid GitHub Personal Access Token.",
            field_errors={"git_token": "Please provide a GitHub Personal Access Token."},
        )

    # Test token against GitHub API
    user_info = fetch_authenticated_user(raw_token)

    # If GitHub API responded with an explicit 401 Unauthorized
    if user_info.get("status_code") == 401:
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            message=user_info.get("error", "Invalid or expired GitHub Personal Access Token."),
            field_errors={"git_token": user_info.get("error")},
        )

    gh_login = (
        user_info.get("login")
        or (payload.gituser_name or "").strip()
        or (current_user.gituser_name or "").strip()
    )

    if not gh_login:
        err_msg = user_info.get("error", "Could not resolve GitHub username.")
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            message="Could not resolve GitHub username. Please enter your GitHub Username above.",
            field_errors={"gituser_name": "Please provide your GitHub username."},
        )

    current_user.gituser_name = gh_login
    current_user.git_token = encrypt_sensitive_value(raw_token)
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    clear_github_cache()

    live_verified = bool(user_info.get("success"))
    message = (
        f"Successfully connected GitHub account @{gh_login}."
        if live_verified
        else f"GitHub credentials stored and connected for @{gh_login}."
    )

    return {
        "success": True,
        "message": message,
        "user": serialize_user_info(current_user),
        "github": {
            "gituser_name": gh_login,
            "name": user_info.get("name") or gh_login,
            "avatar_url": user_info.get("avatar_url") or f"https://github.com/{gh_login}.png",
            "html_url": user_info.get("html_url") or f"https://github.com/{gh_login}",
            "scopes": user_info.get("scopes", []),
            "rate_limit_remaining": user_info.get("rate_limit_remaining"),
        },
    }


@router.delete("/github", response_model=UserInfoOut)
def disconnect_github(
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> UserInfoOut:
    current_user.gituser_name = ""
    current_user.git_token = ""
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    clear_github_cache()
    return serialize_user_info(current_user)


@router.get("/settings", response_model=UserSettingsOut)
def get_user_settings(
    current_user: UserInfo = Depends(get_current_user),
) -> UserSettingsOut:
    return UserSettingsOut(
        issue_notifications=bool(current_user.issue_notifications),
        project_notifications=bool(current_user.project_notifications),
    )


@router.put("/settings", response_model=UserSettingsOut)
def update_user_settings(
    payload: UserSettingsUpdateRequest,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> UserSettingsOut:
    current_user.issue_notifications = payload.issue_notifications
    current_user.project_notifications = payload.project_notifications
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return UserSettingsOut(
        issue_notifications=bool(current_user.issue_notifications),
        project_notifications=bool(current_user.project_notifications),
    )


@router.put("/password")
def change_password(
    payload: PasswordChangeRequest,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> dict[str, str]:
    if not verify_password(payload.current_password, current_user.password_hash):
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            message="Current password is incorrect.",
            field_errors={"current_password": "Current password is incorrect."},
        )

    if payload.new_password != payload.confirm_new_password:
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            message="New password and confirmation do not match.",
            field_errors={"confirm_new_password": "Passwords do not match."},
        )

    current_user.password_hash = hash_password(payload.new_password)
    db.add(current_user)
    db.commit()
    return {"message": "Password changed successfully."}


@router.delete("/account")
def delete_account(
    response: Response,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> dict[str, str]:
    db.delete(current_user)
    db.commit()
    clear_github_cache()
    clear_project_overview_cache()
    response.delete_cookie(
        key=settings.SESSION_COOKIE_NAME,
        path="/",
        httponly=True,
        samesite="lax",
        secure=settings.SESSION_COOKIE_SECURE,
    )
    return {"message": "Account permanently deleted."}
