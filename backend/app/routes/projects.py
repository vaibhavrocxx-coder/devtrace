from fastapi import APIRouter, Depends, Query, status
from app.database.session import Session, func, get_db, or_
from app.authentication.dependencies import get_current_user
from app.authentication.security import decrypt_sensitive_value
from app.authorization.permissions import is_project_owner, require_project_access
from app.models.issue import IssueInfo
from app.models.project import ProjectInfo
from app.models.user import UserInfo
from app.schemas.project import (
    IssueOverviewCounts,
    ProjectCreateRequest,
    ProjectDetailOut,
    ProjectGithubSectionOut,
    ProjectOverviewOut,
    ProjectRepoConfigRequest,
    ProjectSummaryOut,
    ProjectUpdateRequest,
)
from app.integrations.github import (
    clear_github_cache,
    fetch_github_repo_details,
    get_project_github_status,
    parse_github_repo_identifier,
)
from app.services.project_scanner import (
    clear_project_overview_cache,
    scan_local_git,
    scan_project_overview,
)
from app.services.id_generator import (
    current_iso_date,
    generate_project_id,
)
from app.utilities.errors import AppError

router = APIRouter(prefix="/api/projects", tags=["Projects"])


def _compute_project_status(issues: list[IssueInfo]) -> str:
    if not issues:
        return "Open"
    norm_statuses = [
        (iss.status or "").strip().lower().replace("_", " ").replace("-", " ")
        for iss in issues
    ]
    if any(s in ("in progress", "in review") for s in norm_statuses):
        return "In Progress"
    if all(s in ("resolved", "closed", "completed") for s in norm_statuses):
        return "Resolved"
    return "Open"


def _is_github_connected(owner: UserInfo | None, repo_name: str) -> bool:
    if not repo_name or not repo_name.strip():
        return False
    gituser = (owner.gituser_name or "").strip() if owner else ""
    token = decrypt_sensitive_value(owner.git_token) if owner else ""
    gh_owner, gh_repo = parse_github_repo_identifier(repo_name, default_owner=gituser)
    if not (gh_owner and gh_repo):
        return False
    remote_info = fetch_github_repo_details(gh_owner, gh_repo, token=token)
    return bool(remote_info.get("connected"))


def _serialize_project_summary(
    project: ProjectInfo, current_user: UserInfo
) -> ProjectSummaryOut:
    issues = project.issues or []
    owner = project.owner
    return ProjectSummaryOut(
        project_id=project.project_id,
        project_name=project.project_name,
        project_description=project.project_description,
        issues_id=project.issues_id,
        version=project.version or "",
        github_repo_name=project.github_repo_name or "",
        local_path=getattr(project, "local_path", "") or "",
        issue_count=len(issues),
        status=_compute_project_status(issues),
        is_owner=is_project_owner(project, current_user),
        github_connected=_is_github_connected(owner, project.github_repo_name or ""),
        due_date=getattr(project, "due_date", None),
        created_at=getattr(project, "created_at", None),
    )


def _serialize_project_detail(
    project: ProjectInfo, current_user: UserInfo
) -> ProjectDetailOut:
    issues = list(project.issues or [])
    total_issues = len(issues)
    open_cnt = sum(1 for i in issues if i.status in ("Open", "Draft"))
    in_prog_cnt = sum(1 for i in issues if i.status in ("In Progress", "In-progress", "In-review"))
    resolved_cnt = sum(1 for i in issues if i.status == "Resolved")
    closed_cnt = sum(1 for i in issues if i.status == "Closed")
    completed_cnt = sum(1 for i in issues if i.status in ("Resolved", "Closed", "Completed"))

    # Sort recent issues by entry_date desc, then issue_id desc
    sorted_issues = sorted(
        issues,
        key=lambda x: (x.entry_date or "", x.issue_id or ""),
        reverse=True,
    )
    recent_issues = [
        {
            "issue_id": i.issue_id,
            "project_id": i.project_id,
            "project_name": project.project_name,
            "title": i.title,
            "description": i.description,
            "type": i.type,
            "priority": i.priority,
            "status": i.status,
            "entry_date": i.entry_date,
            "due_date": i.due_date,
            "notification": i.notification,
        }
        for i in sorted_issues[:8]
    ]

    owner = project.owner
    gituser_name = (owner.gituser_name or "").strip() if owner else ""
    gh_status = get_project_github_status(project)
    gh_connected = bool(gh_status.get("connected"))

    return ProjectDetailOut(
        project_id=project.project_id,
        project_name=project.project_name,
        project_description=project.project_description,
        issues_id=project.issues_id,
        version=project.version or "",
        github_repo_name=project.github_repo_name or "",
        local_path=getattr(project, "local_path", "") or "",
        is_owner=is_project_owner(project, current_user),
        owner_user_id=project.owner_user_id,
        issue_overview=IssueOverviewCounts(
            total_issues=total_issues,
            open=open_cnt,
            in_progress=in_prog_cnt,
            completed=completed_cnt,
            resolved=resolved_cnt,
            closed=closed_cnt,
        ),
        recent_issues=recent_issues,
        github=ProjectGithubSectionOut(
            github_repo_name=project.github_repo_name or "",
            gituser_name=gituser_name,
            connection_status="Connected" if gh_connected else "Not connected",
            connected=gh_connected,
            repository_url=gh_status.get("repository_url") or "",
        ),
        due_date=getattr(project, "due_date", None),
        created_at=getattr(project, "created_at", None),
    )


def get_accessible_projects_query(db: Session, user: UserInfo):
    return db.query(ProjectInfo).filter(
        ProjectInfo.owner_user_id == user.user_id
    )


@router.get("", response_model=list[ProjectSummaryOut])
def list_projects(
    q: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> list[ProjectSummaryOut]:
    query = get_accessible_projects_query(db, current_user)
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(
                ProjectInfo.project_name.ilike(pattern),
                ProjectInfo.project_description.ilike(pattern),
                ProjectInfo.project_id.ilike(pattern),
                ProjectInfo.github_repo_name.ilike(pattern),
            )
        )
    projects = query.all()
    return [_serialize_project_summary(p, current_user) for p in projects]


@router.post("", response_model=ProjectDetailOut, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreateRequest,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> ProjectDetailOut:
    new_project_id = generate_project_id(db)
    created_val = (payload.created_at or "").strip() or current_iso_date()
    due_val = (payload.due_date or "").strip() or None
    project = ProjectInfo(
        project_id=new_project_id,
        project_name=payload.project_name,
        project_description=payload.project_description,
        issues_id=None,
        version=payload.version or "",
        github_repo_name=(payload.github_repo_name or "").strip(),
        local_path=(payload.local_path or "").strip(),
        owner_user_id=current_user.user_id,
        due_date=due_val,
        created_at=created_val,
    )
    db.add(project)
    db.flush()

    db.commit()
    db.refresh(project)
    return _serialize_project_detail(project, current_user)


@router.get("/{project_id}/github")
def get_project_github(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> dict:
    project = require_project_access(db, project_id, current_user, owner_only=False)
    return get_project_github_status(project)


@router.get("/{project_id}/overview", response_model=ProjectOverviewOut)
def get_project_overview(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> ProjectOverviewOut:
    """
    Returns full dynamic project overview: architecture classification,
    frontend & backend inspection, uv/python dependencies, node/react,
    README preview, license analysis, and local vs git version comparison.
    Uses cached inspection when available for fast responses.
    """
    project = require_project_access(db, project_id, current_user, owner_only=False)
    return scan_project_overview(project, current_user, force_refresh=False)


@router.post("/{project_id}/sync-overview", response_model=ProjectOverviewOut)
def sync_project_overview(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> ProjectOverviewOut:
    """
    Clears cached GitHub API responses and performs a fresh live inspection.
    """
    project = require_project_access(db, project_id, current_user, owner_only=False)
    clear_github_cache()
    clear_project_overview_cache(project.project_id)
    return scan_project_overview(project, current_user, force_refresh=True)


@router.put("/{project_id}/repo-config", response_model=ProjectDetailOut)
def update_project_repo_config(
    project_id: str,
    payload: ProjectRepoConfigRequest,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> ProjectDetailOut:
    """
    Quickly updates the GitHub repository identifier (e.g. 'owner/repo')
    and/or local filesystem directory path independently.
    """
    project = require_project_access(db, project_id, current_user, owner_only=True)
    if payload.github_repo_name is not None:
        project.github_repo_name = payload.github_repo_name.strip()
    if payload.local_path is not None:
        project.local_path = payload.local_path.strip()
    db.add(project)
    db.commit()
    db.refresh(project)
    clear_github_cache()
    clear_project_overview_cache(project.project_id)
    return _serialize_project_detail(project, current_user)


@router.post("/detect-local")
def detect_local_directory(
    payload: dict,
    current_user: UserInfo = Depends(get_current_user),
) -> dict:
    """
    Scans a local path on the host system to check validity, detect Git repository,
    and find remote GitHub origin URL if configured.
    """
    from pathlib import Path
    raw_path = str(payload.get("path") or "").strip()
    if not raw_path or "\x00" in raw_path:
        return {"valid": False, "message": "Invalid or empty path."}

    p = Path(raw_path).expanduser().resolve()
    if not p.exists() or not p.is_dir():
        if raw_path.startswith("home/") and Path("/" + raw_path).is_dir():
            p = Path("/" + raw_path).resolve()
        elif Path("/" + raw_path.lstrip("/")).is_dir():
            p = Path("/" + raw_path.lstrip("/")).resolve()
        else:
            return {
                "valid": False,
                "path": str(p),
                "message": f"Directory does not exist on disk: {p}",
            }

    git_status = scan_local_git(p)
    return {
        "valid": True,
        "path": str(p),
        "is_git_repo": git_status.is_git_repo,
        "branch": git_status.branch,
        "commit_short_hash": git_status.commit_short_hash,
        "commit_message": git_status.commit_message,
        "remote_origin_url": git_status.remote_origin_url,
        "detected_github_repo": git_status.detected_github_repo,
    }


@router.get("/{project_id}", response_model=ProjectDetailOut)
def get_project_detail(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> ProjectDetailOut:
    project = require_project_access(db, project_id, current_user, owner_only=False)
    return _serialize_project_detail(project, current_user)


@router.put("/{project_id}", response_model=ProjectDetailOut)
def update_project(
    project_id: str,
    payload: ProjectUpdateRequest,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> ProjectDetailOut:
    project = require_project_access(db, project_id, current_user, owner_only=True)
    project.project_name = payload.project_name
    project.project_description = payload.project_description
    project.version = (payload.version or "").strip()
    project.github_repo_name = (payload.github_repo_name or "").strip()
    if payload.local_path is not None:
        project.local_path = payload.local_path.strip()
    if payload.due_date is not None:
        project.due_date = payload.due_date.strip() if payload.due_date.strip() else None
    if payload.created_at is not None:
        project.created_at = payload.created_at.strip() if payload.created_at.strip() else None

    db.add(project)
    db.commit()
    db.refresh(project)
    clear_github_cache()
    clear_project_overview_cache(project.project_id)
    return _serialize_project_detail(project, current_user)


@router.delete("/{project_id}")
def delete_project(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> dict[str, str]:
    project = require_project_access(db, project_id, current_user, owner_only=True)
    db.delete(project)
    db.commit()
    return {"message": "Project deleted successfully."}
