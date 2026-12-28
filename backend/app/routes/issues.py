from datetime import datetime, timezone
from fastapi import APIRouter, Depends, Query, status
from app.database.session import Session, or_
from app.authentication.dependencies import get_current_user
from app.authorization.permissions import is_project_owner, require_project_access
from app.database.session import get_db
from app.models.comment import CommentInfo
from app.models.issue import IssueInfo
from app.models.project import ProjectInfo
from app.models.user import UserInfo
from app.routes.projects import get_accessible_projects_query
from app.schemas.issue import (
    CommentCreateRequest,
    CommentOut,
    IssueCreateRequest,
    IssueDetailOut,
    IssueOut,
    IssuePatchRequest,
    IssueUpdateRequest,
)
from app.services.id_generator import generate_issue_id
from app.utilities.errors import AppError

router = APIRouter(prefix="/api/issues", tags=["Issues"])


def _serialize_comment(comment: CommentInfo, db: Session) -> CommentOut:
    author_name = comment.author_user_id or "Developer"
    if comment.author_user_id:
        u = db.query(UserInfo).filter(UserInfo.user_id == comment.author_user_id).first()
        if u and (u.name or "").strip():
            author_name = u.name.strip()
    return CommentOut(
        comment_id=comment.comment_id,
        issue_id=comment.issue_id,
        content=comment.content,
        date=comment.date,
        author_user_id=comment.author_user_id,
        author_name=author_name,
    )


def _serialize_issue(issue: IssueInfo) -> IssueOut:
    proj_name = issue.project.project_name if issue.project else issue.project_id
    return IssueOut(
        issue_id=issue.issue_id,
        project_id=issue.project_id,
        project_name=proj_name,
        type=issue.type,
        title=issue.title,
        description=issue.description,
        priority=issue.priority,
        status=issue.status,
        entry_date=issue.entry_date,
        due_date=issue.due_date,
        notification=bool(issue.notification),
    )


def _serialize_issue_detail(issue: IssueInfo, db: Session) -> IssueDetailOut:
    proj_name = issue.project.project_name if issue.project else issue.project_id
    comments_out = [_serialize_comment(c, db) for c in (issue.comments or [])]

    return IssueDetailOut(
        issue_id=issue.issue_id,
        project_id=issue.project_id,
        project_name=proj_name,
        type=issue.type,
        title=issue.title,
        description=issue.description,
        priority=issue.priority,
        status=issue.status,
        entry_date=issue.entry_date,
        due_date=issue.due_date,
        notification=bool(issue.notification),
        comments=comments_out,
    )


@router.get("", response_model=list[IssueOut])
def list_issues(
    q: str | None = Query(default=None),
    type: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    priority: str | None = Query(default=None),
    project_id: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> list[IssueOut]:
    accessible_projects = get_accessible_projects_query(db, current_user).all()
    accessible_ids = [p.project_id for p in accessible_projects]
    query = db.query(IssueInfo).filter(
        IssueInfo.project_id.in_(accessible_ids)
    )

    if project_id and project_id.strip() and project_id != "all":
        require_project_access(db, project_id.strip(), current_user, owner_only=False)
        query = query.filter(IssueInfo.project_id == project_id.strip())

    if type and type.strip() and type.lower() != "all":
        cleaned_type = type.strip()
        if cleaned_type == "Other":
            query = query.filter(~IssueInfo.type.in_(["Task", "Bug", "Feature"]))
        else:
            query = query.filter(IssueInfo.type == cleaned_type)

    if status_filter and status_filter.strip() and status_filter.lower() != "all":
        sf = status_filter.strip().lower()
        if sf in ("draft", "open"):
            query = query.filter(IssueInfo.status.in_(["Draft", "Open"]))
        elif sf in ("in-progress", "in progress", "in_progress"):
            query = query.filter(IssueInfo.status.in_(["In-progress", "In Progress"]))
        elif sf in ("in-review", "in review", "in_review"):
            query = query.filter(IssueInfo.status.in_(["In-review", "In Review"]))
        elif sf in ("completed", "resolved", "closed"):
            query = query.filter(IssueInfo.status.in_(["Completed", "Resolved", "Closed"]))
        else:
            query = query.filter(IssueInfo.status == status_filter.strip())

    if priority and priority.strip() and priority.lower() != "all":
        query = query.filter(IssueInfo.priority == priority.strip())

    if q and q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(
                IssueInfo.issue_id.ilike(pattern),
                IssueInfo.title.ilike(pattern),
                IssueInfo.description.ilike(pattern),
            )
        )

    issues = query.order_by(IssueInfo.entry_date.desc(), IssueInfo.issue_id.desc()).all()
    return [_serialize_issue(i) for i in issues]


@router.post("", response_model=IssueDetailOut, status_code=status.HTTP_201_CREATED)
def create_issue(
    payload: IssueCreateRequest,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> IssueDetailOut:
    project: ProjectInfo = require_project_access(
        db, payload.project_id, current_user, owner_only=False
    )

    new_issue_id = generate_issue_id(db, project.project_id)
    issue = IssueInfo(
        issue_id=new_issue_id,
        project_id=project.project_id,
        type=payload.type,
        title=payload.title,
        description=payload.description,
        priority=payload.priority,
        status=payload.status,
        entry_date=payload.entry_date,
        due_date=payload.due_date,
        notification=payload.notification,
    )
    project.issues_id = new_issue_id

    db.add(issue)
    db.add(project)
    db.commit()
    db.refresh(issue)
    return _serialize_issue_detail(issue, db)


@router.get("/{issue_id}", response_model=IssueDetailOut)
def get_issue_detail(
    issue_id: str,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> IssueDetailOut:
    issue = db.query(IssueInfo).filter(IssueInfo.issue_id == issue_id).first()
    if not issue:
        raise AppError(
            status_code=status.HTTP_404_NOT_FOUND,
            message="Issue not found.",
        )
    require_project_access(db, issue.project_id, current_user, owner_only=False)
    return _serialize_issue_detail(issue, db)


@router.put("/{issue_id}", response_model=IssueDetailOut)
def update_issue(
    issue_id: str,
    payload: IssueUpdateRequest,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> IssueDetailOut:
    issue = db.query(IssueInfo).filter(IssueInfo.issue_id == issue_id).first()
    if not issue:
        raise AppError(
            status_code=status.HTTP_404_NOT_FOUND,
            message="Issue not found.",
        )
    require_project_access(db, issue.project_id, current_user, owner_only=False)

    issue.type = payload.type
    issue.title = payload.title
    issue.description = payload.description
    issue.priority = payload.priority
    issue.status = payload.status
    issue.entry_date = payload.entry_date
    issue.due_date = payload.due_date
    issue.notification = payload.notification

    db.add(issue)
    db.commit()
    db.refresh(issue)
    return _serialize_issue_detail(issue, db)


@router.patch("/{issue_id}", response_model=IssueDetailOut)
def patch_issue(
    issue_id: str,
    payload: IssuePatchRequest,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> IssueDetailOut:
    issue = db.query(IssueInfo).filter(IssueInfo.issue_id == issue_id).first()
    if not issue:
        raise AppError(
            status_code=status.HTTP_404_NOT_FOUND,
            message="Issue not found.",
        )
    require_project_access(db, issue.project_id, current_user, owner_only=False)

    next_entry = payload.entry_date if payload.entry_date is not None else issue.entry_date
    next_due = payload.due_date if payload.due_date is not None else issue.due_date
    if next_entry and next_due:
        try:
            entry_dt = datetime.strptime(next_entry, "%Y-%m-%d")
            due_dt = datetime.strptime(next_due, "%Y-%m-%d")
            if due_dt < entry_dt:
                raise AppError(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    message="Due date cannot be earlier than entry date.",
                    field_errors={"due_date": "Due date cannot be earlier than entry date."},
                )
        except ValueError:
            pass

    if payload.type is not None:
        issue.type = payload.type
    if payload.title is not None:
        issue.title = payload.title
    if payload.description is not None:
        issue.description = payload.description
    if payload.priority is not None:
        issue.priority = payload.priority
    if payload.status is not None:
        issue.status = payload.status
    if payload.entry_date is not None:
        issue.entry_date = payload.entry_date
    if payload.due_date is not None:
        issue.due_date = payload.due_date
    if payload.notification is not None:
        issue.notification = payload.notification

    db.add(issue)
    db.commit()
    db.refresh(issue)
    return _serialize_issue_detail(issue, db)


@router.delete("/{issue_id}")
def delete_issue(
    issue_id: str,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> dict[str, str]:
    issue = db.query(IssueInfo).filter(IssueInfo.issue_id == issue_id).first()
    if not issue:
        raise AppError(
            status_code=status.HTTP_404_NOT_FOUND,
            message="Issue not found.",
        )
    require_project_access(db, issue.project_id, current_user, owner_only=False)
    db.delete(issue)
    db.commit()
    return {"message": "Issue deleted successfully."}


@router.get("/{issue_id}/comments", response_model=list[CommentOut])
def list_issue_comments(
    issue_id: str,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> list[CommentOut]:
    issue = db.query(IssueInfo).filter(IssueInfo.issue_id == issue_id).first()
    if not issue:
        raise AppError(
            status_code=status.HTTP_404_NOT_FOUND,
            message="Issue not found.",
        )
    require_project_access(db, issue.project_id, current_user, owner_only=False)
    return [_serialize_comment(c, db) for c in (issue.comments or [])]


@router.post(
    "/{issue_id}/comments",
    response_model=CommentOut,
    status_code=status.HTTP_201_CREATED,
)
def add_issue_comment(
    issue_id: str,
    payload: CommentCreateRequest,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> CommentOut:
    issue = db.query(IssueInfo).filter(IssueInfo.issue_id == issue_id).first()
    if not issue:
        raise AppError(
            status_code=status.HTTP_404_NOT_FOUND,
            message="Issue not found.",
        )
    require_project_access(db, issue.project_id, current_user, owner_only=False)

    timestamp_str = datetime.now(timezone.utc).strftime("%d %b %Y, %I:%M %p")
    comment = CommentInfo(
        issue_id=issue.issue_id,
        content=payload.content,
        date=timestamp_str,
        author_user_id=current_user.user_id,
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return _serialize_comment(comment, db)


@router.put("/{issue_id}/comments/{comment_id}", response_model=CommentOut)
def update_issue_comment(
    issue_id: str,
    comment_id: int,
    payload: CommentCreateRequest,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> CommentOut:
    issue = db.query(IssueInfo).filter(IssueInfo.issue_id == issue_id).first()
    if not issue:
        raise AppError(
            status_code=status.HTTP_404_NOT_FOUND,
            message="Issue not found.",
        )
    project = require_project_access(db, issue.project_id, current_user, owner_only=False)

    comment = (
        db.query(CommentInfo)
        .filter(
            CommentInfo.comment_id == comment_id,
            CommentInfo.issue_id == issue.issue_id,
        )
        .first()
    )
    if not comment:
        raise AppError(
            status_code=status.HTTP_404_NOT_FOUND,
            message="Comment not found.",
        )

    if comment.author_user_id != current_user.user_id and not is_project_owner(
        project, current_user
    ):
        raise AppError(
            status_code=status.HTTP_403_FORBIDDEN,
            message="You do not have permission to edit this comment.",
        )

    comment.content = payload.content.strip()
    db.commit()
    db.refresh(comment)
    return _serialize_comment(comment, db)


@router.delete("/{issue_id}/comments/{comment_id}")
def delete_issue_comment(
    issue_id: str,
    comment_id: int,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> dict[str, str]:
    issue = db.query(IssueInfo).filter(IssueInfo.issue_id == issue_id).first()
    if not issue:
        raise AppError(
            status_code=status.HTTP_404_NOT_FOUND,
            message="Issue not found.",
        )
    project = require_project_access(db, issue.project_id, current_user, owner_only=False)

    comment = (
        db.query(CommentInfo)
        .filter(
            CommentInfo.comment_id == comment_id,
            CommentInfo.issue_id == issue.issue_id,
        )
        .first()
    )
    if not comment:
        raise AppError(
            status_code=status.HTTP_404_NOT_FOUND,
            message="Comment not found.",
        )

    if comment.author_user_id != current_user.user_id and not is_project_owner(
        project, current_user
    ):
        raise AppError(
            status_code=status.HTTP_403_FORBIDDEN,
            message="You do not have permission to delete this comment.",
        )

    db.delete(comment)
    db.commit()
    return {"message": "Comment deleted."}
