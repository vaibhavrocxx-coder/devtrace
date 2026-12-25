from pydantic import BaseModel, field_validator


class ProfileUpdateRequest(BaseModel):
    name: str
    gituser_name: str | None = None
    git_token: str | None = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Name is required.")
        if len(cleaned) > 120:
            raise ValueError("Name must not exceed 120 characters.")
        return cleaned


class PasswordChangeRequest(BaseModel):
    current_password: str
    new_password: str
    confirm_new_password: str

    @field_validator("current_password")
    @classmethod
    def validate_current_password(cls, v: str) -> str:
        if not v:
            raise ValueError("Current password is required.")
        return v

    @field_validator("new_password")
    @classmethod
    def validate_new_password(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("New password must be at least 8 characters long.")
        return v


class UserSettingsOut(BaseModel):
    issue_notifications: bool
    project_notifications: bool


class UserSettingsUpdateRequest(BaseModel):
    issue_notifications: bool
    project_notifications: bool


class GitHubConnectRequest(BaseModel):
    git_token: str
    gituser_name: str | None = None

