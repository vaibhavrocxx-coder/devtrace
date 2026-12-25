from datetime import datetime, timezone
import secrets
import string
from app.database.session import Session
from app.models.issue import IssueInfo
from app.models.project import ProjectInfo

ALPHABET = string.ascii_uppercase + string.digits


def generate_project_id(db: Session) -> str:
    """
    Generates a unique project_id in the format PROJ-XXXX (e.g., PROJ-7K92).
    """
    for _ in range(50):
        suffix = "".join(secrets.choice(ALPHABET) for _ in range(4))
        candidate = f"PROJ-{suffix}"
        exists = (
            db.query(ProjectInfo)
            .filter(ProjectInfo.project_id == candidate)
            .first()
        )
        if not exists:
            return candidate
    raise RuntimeError("Failed to generate a unique project_id.")


def generate_issue_id(db: Session, project_id: str) -> str:
    """
    Generates the next sequential issue_id associated with the project
    in the format {project_id}_{number}, e.g., PROJ-7K92_1, PROJ-7K92_2.
    """
    existing_ids = (
        db.query(IssueInfo.issue_id)
        .filter(IssueInfo.project_id == project_id)
        .all()
    )
    max_seq = 0
    prefix = f"{project_id}_"
    for (iss_id,) in existing_ids:
        if iss_id and iss_id.startswith(prefix):
            tail = iss_id[len(prefix):]
            if tail.isdigit():
                max_seq = max(max_seq, int(tail))

    next_seq = max_seq + 1
    while True:
        candidate = f"{project_id}_{next_seq}"
        collision = (
            db.query(IssueInfo)
            .filter(IssueInfo.issue_id == candidate)
            .first()
        )
        if not collision:
            return candidate
        next_seq += 1


def current_date_display() -> str:
    """Returns a clean date string, e.g. '29 Sep 2026'."""
    return datetime.now(timezone.utc).strftime("%d %b %Y")


def current_iso_date() -> str:
    """Returns YYYY-MM-DD."""
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")
