from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from app.database.session import Session
from app.authentication.dependencies import get_current_user
from app.database.session import get_db
from app.models.issue import IssueInfo
from app.models.user import UserInfo
from app.routes.projects import (
    _serialize_project_summary,
    get_accessible_projects_query,
)

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("")
def get_dashboard_data(
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> dict:
    projects = get_accessible_projects_query(db, current_user).all()
    project_map = {p.project_id: p.project_name for p in projects}
    accessible_ids = list(project_map.keys())

    recent_projects = [
        _serialize_project_summary(p, current_user).model_dump()
        for p in projects[:5]
    ]

    if accessible_ids:
        all_issues = (
            db.query(IssueInfo)
            .filter(IssueInfo.project_id.in_(accessible_ids))
            .all()
        )
    else:
        all_issues = []

    # Issue Status counts (Open, In Progress, Resolved, Closed)
    status_counts = {
        "Draft": 0,
        "In-progress": 0,
        "In-review": 0,
        "Completed": 0,
        "Open": 0,
        "In Progress": 0,
        "Resolved": 0,
        "Closed": 0,
    }
    for iss in all_issues:
        st = iss.status or "Draft"
        if st in status_counts:
            status_counts[st] += 1
        # Also cross-populate legacy/new counts for UI consistency
        if st in ("Draft", "Open"):
            status_counts["Draft"] = status_counts.get("Draft", 0)
            status_counts["Open"] = status_counts.get("Open", 0)
        elif st in ("In-progress", "In Progress"):
            status_counts["In-progress"] = status_counts.get("In-progress", 0)
            status_counts["In Progress"] = status_counts.get("In Progress", 0)
        elif st == "In-review":
            status_counts["In-review"] = status_counts.get("In-review", 0)
        elif st in ("Completed", "Resolved", "Closed"):
            status_counts["Completed"] = status_counts.get("Completed", 0)
            status_counts["Resolved"] = status_counts.get("Resolved", 0)

    # Recent Issues (sorted by entry_date desc, issue_id desc)
    sorted_recent = sorted(
        all_issues,
        key=lambda x: (x.entry_date or "", x.issue_id or ""),
        reverse=True,
    )[:6]

    recent_issues = [
        {
            "issue_id": i.issue_id,
            "title": i.title,
            "project_id": i.project_id,
            "project_name": project_map.get(i.project_id, i.project_id),
            "type": i.type,
            "priority": i.priority,
            "status": i.status,
            "due_date": i.due_date,
        }
        for i in sorted_recent
    ]

    # Upcoming Deadlines (Open / In Progress issues with due_date, sorted by due_date asc)
    today_date = datetime.now(timezone.utc).date()
    upcoming_candidates = []
    for i in all_issues:
        if i.status in ("Completed", "Resolved", "Closed"):
            continue
        try:
            due_dt = datetime.strptime(i.due_date, "%Y-%m-%d").date()
            days_rem = (due_dt - today_date).days
            upcoming_candidates.append(
                {
                    "issue_id": i.issue_id,
                    "title": i.title,
                    "project_id": i.project_id,
                    "project_name": project_map.get(i.project_id, i.project_id),
                    "due_date": i.due_date,
                    "days_remaining": days_rem,
                }
            )
        except Exception:
            continue

    upcoming_deadlines = sorted(
        upcoming_candidates, key=lambda x: x["days_remaining"]
    )[:5]

    return {
        "total_projects": len(projects),
        "total_issues": len(all_issues),
        "recent_projects": recent_projects,
        "upcoming_deadlines": upcoming_deadlines,
        "recent_issues": recent_issues,
        "issue_status": status_counts,
    }
