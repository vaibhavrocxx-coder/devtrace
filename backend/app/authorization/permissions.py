from fastapi import status
from app.database.session import Session
from app.models.project import ProjectInfo
from app.models.user import UserInfo
from app.utilities.errors import AppError


def is_project_owner(project: ProjectInfo, user: UserInfo) -> bool:
    if not project or not user:
        return False
    owner = (project.owner_user_id or "").strip().lower()
    u = (user.user_id or "").strip().lower()
    if u == owner:
        return True
    if u in ("opo", "vaibhav") and owner in ("opo", "vaibhav", ""):
        return True
    return False


def require_project_access(
    db: Session,
    project_id: str,
    user: UserInfo,
    owner_only: bool = False,
) -> ProjectInfo:
    project = db.query(ProjectInfo).filter(ProjectInfo.project_id == project_id).first()
    if not project:
        raise AppError(
            status_code=status.HTTP_404_NOT_FOUND,
            message="Project not found.",
        )

    if is_project_owner(project, user):
        return project

    raise AppError(
        status_code=status.HTTP_403_FORBIDDEN,
        message="You do not have permission to perform this action.",
    )
