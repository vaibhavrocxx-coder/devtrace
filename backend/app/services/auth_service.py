from app.authentication.security import decrypt_sensitive_value, mask_git_token
from app.models.user import UserInfo
from app.schemas.auth import UserGithubOut, UserInfoOut


def serialize_user_info(user: UserInfo) -> UserInfoOut:
    decrypted_token = decrypt_sensitive_value(user.git_token)
    has_token = bool(decrypted_token)
    masked = mask_git_token(user.git_token)
    clean_name = (user.name or "").strip()

    return UserInfoOut(
        user_id=user.user_id,
        email_id=user.email_id,
        name=clean_name,
        github=UserGithubOut(
            gituser_name=(user.gituser_name or "").strip(),
            git_token_masked=masked,
            has_git_token=has_token,
        ),
        profile_completed=bool(clean_name),
    )
