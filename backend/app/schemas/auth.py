import re
from pydantic import BaseModel, EmailStr, field_validator


USERNAME_REGEX = re.compile(r"^[a-zA-Z0-9_.-]{3,32}$")


class RegisterRequest(BaseModel):
    user_id: str
    email_id: EmailStr
    password: str

    @field_validator("user_id")
    @classmethod
    def validate_user_id(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Username is required.")
        if not USERNAME_REGEX.match(cleaned):
            raise ValueError(
                "Username must be 3–32 characters using letters, numbers, underscores, dots, or hyphens."
            )
        return cleaned

    @field_validator("email_id")
    @classmethod
    def validate_email_id(cls, v: str) -> str:
        return v.strip().lower()

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters long.")
        return v


class LoginRequest(BaseModel):
    identifier: str
    password: str
    remember_me: bool = False

    @field_validator("identifier")
    @classmethod
    def validate_identifier(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Email ID or User ID is required.")
        return cleaned

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if not v:
            raise ValueError("Password is required.")
        return v


class UserGithubOut(BaseModel):
    gituser_name: str
    git_token_masked: str
    has_git_token: bool


class UserInfoOut(BaseModel):
    user_id: str
    email_id: str
    name: str
    github: UserGithubOut
    profile_completed: bool


class AuthResponse(BaseModel):
    user: UserInfoOut
    token: str
    message: str
