from datetime import datetime
from pydantic import BaseModel, field_validator, model_validator

ALLOWED_ISSUE_TYPES = {"Task", "Bug", "Feature", "Other"}
ALLOWED_PRIORITIES = {"High", "Medium", "Low"}
ALLOWED_STATUSES = {
    "Draft",
    "In-progress",
    "In-review",
    "Completed",
    "Open",
    "In Progress",
    "Resolved",
    "Closed",
}


class IssueCreateRequest(BaseModel):
    project_id: str
    type: str = "Task"
    title: str
    description: str
    priority: str = "Medium"
    status: str = "Open"
    entry_date: str
    due_date: str
    notification: bool = True

    @field_validator("project_id")
    @classmethod
    def validate_project_id(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Project is required.")
        return cleaned

    @field_validator("type")
    @classmethod
    def validate_type(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Issue type is required.")
        return cleaned

    @field_validator("title")
    @classmethod
    def validate_title(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Issue title is required.")
        if len(cleaned) > 255:
            raise ValueError("Issue title must not exceed 255 characters.")
        return cleaned

    @field_validator("description")
    @classmethod
    def validate_description(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Issue description is required.")
        return cleaned

    @field_validator("priority")
    @classmethod
    def validate_priority(cls, v: str) -> str:
        cleaned = v.strip()
        if cleaned not in ALLOWED_PRIORITIES:
            raise ValueError("Priority must be High, Medium, or Low.")
        return cleaned

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        cleaned = v.strip()
        if cleaned not in ALLOWED_STATUSES:
            raise ValueError("Status must be Draft, In-progress, In-review, or Completed.")
        return cleaned

    @field_validator("entry_date", "due_date")
    @classmethod
    def validate_dates(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Date is required.")
        try:
            datetime.strptime(cleaned, "%Y-%m-%d")
        except ValueError:
            raise ValueError("Date must be in YYYY-MM-DD format.")
        return cleaned

    @model_validator(mode="after")
    def check_due_after_entry(self) -> "IssueCreateRequest":
        try:
            entry_dt = datetime.strptime(self.entry_date, "%Y-%m-%d")
            due_dt = datetime.strptime(self.due_date, "%Y-%m-%d")
            if due_dt < entry_dt:
                raise ValueError("Due date cannot be earlier than entry date.")
        except ValueError as e:
            if "Due date" in str(e):
                raise
        return self


class IssueUpdateRequest(BaseModel):
    type: str
    title: str
    description: str
    priority: str
    status: str
    entry_date: str
    due_date: str
    notification: bool

    @field_validator("type")
    @classmethod
    def validate_type(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Issue type is required.")
        return cleaned

    @field_validator("title")
    @classmethod
    def validate_title(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Issue title is required.")
        return cleaned

    @field_validator("description")
    @classmethod
    def validate_description(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Issue description is required.")
        return cleaned

    @field_validator("priority")
    @classmethod
    def validate_priority(cls, v: str) -> str:
        cleaned = v.strip()
        if cleaned not in ALLOWED_PRIORITIES:
            raise ValueError("Priority must be High, Medium, or Low.")
        return cleaned

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        cleaned = v.strip()
        if cleaned not in ALLOWED_STATUSES:
            raise ValueError("Status must be Draft, In-progress, In-review, or Completed.")
        return cleaned

    @field_validator("entry_date", "due_date")
    @classmethod
    def validate_dates(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Date is required.")
        try:
            datetime.strptime(cleaned, "%Y-%m-%d")
        except ValueError:
            raise ValueError("Date must be in YYYY-MM-DD format.")
        return cleaned

    @model_validator(mode="after")
    def check_due_after_entry(self) -> "IssueUpdateRequest":
        entry_dt = datetime.strptime(self.entry_date, "%Y-%m-%d")
        due_dt = datetime.strptime(self.due_date, "%Y-%m-%d")
        if due_dt < entry_dt:
            raise ValueError("Due date cannot be earlier than entry date.")
        return self


class IssuePatchRequest(BaseModel):
    type: str | None = None
    title: str | None = None
    description: str | None = None
    priority: str | None = None
    status: str | None = None
    entry_date: str | None = None
    due_date: str | None = None
    notification: bool | None = None

    @field_validator("type")
    @classmethod
    def validate_type(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Issue type cannot be empty.")
        return cleaned

    @field_validator("title")
    @classmethod
    def validate_title(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Issue title cannot be empty.")
        if len(cleaned) > 255:
            raise ValueError("Issue title must not exceed 255 characters.")
        return cleaned

    @field_validator("description")
    @classmethod
    def validate_description(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Issue description cannot be empty.")
        return cleaned

    @field_validator("priority")
    @classmethod
    def validate_priority(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if cleaned not in ALLOWED_PRIORITIES:
            raise ValueError("Priority must be High, Medium, or Low.")
        return cleaned

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if cleaned not in ALLOWED_STATUSES:
            raise ValueError("Status must be Draft, In-progress, In-review, or Completed.")
        return cleaned

    @field_validator("entry_date", "due_date")
    @classmethod
    def validate_dates(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Date cannot be empty.")
        try:
            datetime.strptime(cleaned, "%Y-%m-%d")
        except ValueError:
            raise ValueError("Date must be in YYYY-MM-DD format.")
        return cleaned


class CommentCreateRequest(BaseModel):
    content: str

    @field_validator("content")
    @classmethod
    def validate_content(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Comment content cannot be empty.")
        return cleaned


class CommentOut(BaseModel):
    comment_id: int
    issue_id: str
    content: str
    date: str
    author_user_id: str | None = None
    author_name: str | None = None


class IssueOut(BaseModel):
    issue_id: str
    project_id: str
    project_name: str
    type: str
    title: str
    description: str
    priority: str
    status: str
    entry_date: str
    due_date: str
    notification: bool


class IssueDetailOut(IssueOut):
    comments: list[CommentOut] = []
