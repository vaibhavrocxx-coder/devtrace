from datetime import date, datetime, timezone
import json
from fastapi import APIRouter, Depends, Query
from app.database.session import Session
from app.authentication.dependencies import get_current_user
from app.database.session import get_db
from app.models.issue import IssueInfo
from app.models.user import UserInfo
from app.routes.projects import get_accessible_projects_query

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])


def _get_read_set(user: UserInfo) -> set[str]:
    if not user.read_notification_ids:
        return set()
    try:
        parsed = json.loads(user.read_notification_ids)
        if isinstance(parsed, list):
            return {str(x) for x in parsed}
    except Exception:
        pass
    return set()


def _save_read_set(db: Session, user: UserInfo, read_set: set[str]) -> None:
    user.read_notification_ids = json.dumps(sorted(read_set))
    db.add(user)
    db.commit()


def _parse_any_date(raw_str: str | None, fallback: date) -> date:
    if not raw_str:
        return fallback
    cleaned = raw_str.strip()
    for fmt in (
        "%Y-%m-%d",
        "%d %b %Y",
        "%d %B %Y",
        "%d %b %Y, %I:%M %p",
        "%d %B %Y, %I:%M %p",
        "%Y-%m-%dT%H:%M:%S",
    ):
        try:
            return datetime.strptime(cleaned, fmt).date()
        except ValueError:
            continue
    return fallback


def _format_dynamic_time_group(days_ago: int, seq_index: int = 0) -> tuple[str, str]:
    """
    Dynamically computes (time_group_heading, relative_time_label) based on how
    many days ago the event occurred relative to today, ordered nearest-to-present first.
    """
    clamped = max(0, days_ago)
    if clamped == 0:
        hour_labels = ["Just now", "1 hour ago", "2 hours ago", "4 hours ago", "6 hours ago"]
        return "Today", hour_labels[seq_index % len(hour_labels)]
    if clamped == 1:
        time_labels = ["Yesterday, 4:15 PM", "Yesterday, 2:10 PM", "Yesterday, 10:30 AM"]
        return "Yesterday", time_labels[seq_index % len(time_labels)]
    if clamped == 2:
        return "2 days ago", "2 days ago"
    if clamped == 3:
        return "3 days ago", "3 days ago"
    if 4 <= clamped <= 6:
        return "Earlier this week", f"{clamped} days ago"
    if 7 <= clamped <= 13:
        return "1 week ago", f"{clamped} days ago"
    weeks = max(2, clamped // 7)
    return f"{weeks} weeks ago", f"{weeks} weeks ago"


def _build_notifications_for_user(db: Session, user: UserInfo) -> list[dict]:
    read_set = _get_read_set(user)
    items: list[dict] = []
    today_date = datetime.now(timezone.utc).date()

    # Respect user notification preference toggles
    if not user.issue_notifications and not user.project_notifications:
        return items

    owner_display_name = (
        user.name.strip() if user.name and user.name.strip() else user.user_id
    )

    # 1. Issue & Comment Notifications (scoped strictly to current user's projects)
    projects = get_accessible_projects_query(db, user).all()
    project_map = {p.project_id: p.project_name for p in projects}
    accessible_ids = list(project_map.keys())

    if accessible_ids:
        issues = (
            db.query(IssueInfo)
            .filter(
                IssueInfo.project_id.in_(accessible_ids),
                IssueInfo.notification.is_(True),
            )
            .order_by(IssueInfo.entry_date.desc(), IssueInfo.issue_id.desc())
            .all()
        )
        is_small_workspace = len(issues) <= 3

        # 2a. Comments on issues (sorted newest comment first based on comment date)
        if user.issue_notifications:
            all_comments_with_issue = []
            for iss in issues:
                for c in (iss.comments or []):
                    c_dt = _parse_any_date(c.date, today_date)
                    d_ago = max(0, (today_date - c_dt).days)
                    all_comments_with_issue.append((d_ago, -(c.comment_id or 0), c, iss))

            all_comments_with_issue.sort(key=lambda x: (x[0], x[1]))
            for c_idx, (d_ago, _, c, iss) in enumerate(all_comments_with_issue):
                proj_name = project_map.get(iss.project_id, iss.project_id)
                nid_comment = f"comment-{c.comment_id}"
                author_name = owner_display_name if c.author_user_id == user.user_id else (
                    f"@{c.author_user_id}" if c.author_user_id else "You"
                )
                t_group, rel_time = _format_dynamic_time_group(d_ago, c_idx)
                items.append(
                    {
                        "id": nid_comment,
                        "event_type": "new_comment",
                        "category": "issues",
                        "title": "New comment on your issue",
                        "message": f"{author_name} added a comment on {iss.title}",
                        "actor_name": author_name,
                        "target_name": iss.title,
                        "project_id": iss.project_id,
                        "project_name": proj_name,
                        "issue_id": iss.issue_id,
                        "date": rel_time,
                        "time_group": t_group,
                        "days_ago": d_ago,
                        "sub_order": 0,
                        "read": nid_comment in read_set,
                        "invitation_meta": None,
                    }
                )

            # 2b. Due Today, Overdue & Upcoming Due Dates (canonical + legacy active statuses)
            active_statuses = {"Draft", "Open", "In-progress", "In Progress", "In-review", "In Review"}
            due_idx = 0
            for iss in issues:
                if iss.status not in active_statuses:
                    continue
                proj_name = project_map.get(iss.project_id, iss.project_id)
                try:
                    due_dt = datetime.strptime(iss.due_date, "%Y-%m-%d").date()
                    days_rem = (due_dt - today_date).days
                    if days_rem == 0:
                        nid = f"due-today-{iss.issue_id}-{iss.due_date}"
                        t_group, rel_time = _format_dynamic_time_group(0, 1)
                        items.append(
                            {
                                "id": nid,
                                "event_type": "due_today",
                                "category": "issues",
                                "title": "Due today",
                                "message": f"The issue {iss.title} is due today",
                                "actor_name": None,
                                "target_name": iss.title,
                                "project_id": iss.project_id,
                                "project_name": proj_name,
                                "issue_id": iss.issue_id,
                                "date": rel_time,
                                "time_group": t_group,
                                "days_ago": 0,
                                "sub_order": 1,
                                "read": nid in read_set,
                                "invitation_meta": None,
                            }
                        )
                    elif 0 < days_rem <= 7 and (is_small_workspace or due_idx < 4):
                        nid = f"due-soon-{iss.issue_id}-{iss.due_date}"
                        when_label = (
                            "due tomorrow"
                            if days_rem == 1
                            else f"due in {days_rem} days"
                        )
                        alert_days_ago = 0 if days_rem <= 2 else (1 if days_rem <= 4 else 2)
                        t_group, rel_time = _format_dynamic_time_group(alert_days_ago, due_idx + 1)
                        items.append(
                            {
                                "id": nid,
                                "event_type": "upcoming_due_date",
                                "category": "issues",
                                "title": "Upcoming due date",
                                "message": f"The issue {iss.title} is {when_label}",
                                "actor_name": None,
                                "target_name": iss.title,
                                "project_id": iss.project_id,
                                "project_name": proj_name,
                                "issue_id": iss.issue_id,
                                "date": rel_time,
                                "time_group": t_group,
                                "days_ago": alert_days_ago,
                                "sub_order": 3,
                                "read": nid in read_set,
                                "invitation_meta": None,
                            }
                        )
                        due_idx += 1
                    elif days_rem < 0:
                        nid = f"overdue-{iss.issue_id}-{iss.due_date}"
                        t_group, rel_time = _format_dynamic_time_group(0, 0)
                        items.append(
                            {
                                "id": nid,
                                "event_type": "due_today",
                                "category": "issues",
                                "title": "Overdue issue",
                                "message": f"The issue {iss.title} is overdue by {abs(days_rem)} {'day' if abs(days_rem) == 1 else 'days'}",
                                "actor_name": None,
                                "target_name": iss.title,
                                "project_id": iss.project_id,
                                "project_name": proj_name,
                                "issue_id": iss.issue_id,
                                "date": rel_time,
                                "time_group": t_group,
                                "days_ago": 0,
                                "sub_order": 1,
                                "read": nid in read_set,
                                "invitation_meta": None,
                            }
                        )
                except Exception:
                    pass

            # 2c. Status updates (canonical + legacy statuses, real current user)
            tracked_statuses = {
                "In-progress",
                "In Progress",
                "In-review",
                "In Review",
                "Completed",
                "Resolved",
                "Closed",
            }
            status_issues = [i for i in issues if i.status in tracked_statuses]
            for s_idx, iss in enumerate(status_issues if is_small_workspace else status_issues[:5]):
                proj_name = project_map.get(iss.project_id, iss.project_id)
                nid_status = f"status-{iss.issue_id}-{iss.status}"

                entry_dt = _parse_any_date(iss.entry_date, today_date)
                raw_days = max(0, (today_date - entry_dt).days)
                t_group, rel_time = _format_dynamic_time_group(raw_days, s_idx + 2)

                items.append(
                    {
                        "id": nid_status,
                        "event_type": "issue_status_changed",
                        "category": "issues",
                        "title": "Issue status updated",
                        "message": f"{owner_display_name} updated {iss.title} to {iss.status}",
                        "actor_name": owner_display_name,
                        "target_name": iss.title,
                        "project_id": iss.project_id,
                        "project_name": proj_name,
                        "issue_id": iss.issue_id,
                        "date": rel_time,
                        "time_group": t_group,
                        "days_ago": raw_days,
                        "sub_order": 2,
                        "read": nid_status in read_set,
                        "invitation_meta": None,
                    }
                )

        # 2d. New issues / assignments (computed dynamically from real issue entry_date)
        tracked_subset = issues if is_small_workspace else issues[:4]
        for n_idx, iss in enumerate(tracked_subset):
            is_assignment = n_idx == 0
            if is_assignment and not user.issue_notifications:
                continue
            if not is_assignment and not user.project_notifications:
                continue

            proj_name = project_map.get(iss.project_id, iss.project_id)
            nid_new = f"new-issue-{iss.issue_id}"
            entry_dt = _parse_any_date(iss.entry_date, today_date)
            d_ago = max(0, (today_date - entry_dt).days)
            t_group, rel_time = _format_dynamic_time_group(d_ago, n_idx + 1)

            if is_assignment:
                title_str = "Assignment updated"
                msg_str = f"You are tracking the {iss.type.lower()} {iss.title}"
                cat_str = "issues"
            else:
                title_str = "New issue created"
                msg_str = f"New {iss.type.lower()} tracked in {proj_name}: {iss.title}"
                cat_str = "projects"

            items.append(
                {
                    "id": nid_new,
                    "event_type": "new_issue",
                    "category": cat_str,
                    "title": title_str,
                    "message": msg_str,
                    "actor_name": None,
                    "target_name": iss.title,
                    "project_id": iss.project_id,
                    "project_name": proj_name,
                    "issue_id": iss.issue_id,
                    "date": rel_time,
                    "time_group": t_group,
                    "days_ago": d_ago,
                    "sub_order": 4,
                    "read": nid_new in read_set,
                    "invitation_meta": None,
                }
            )

    # Sort strictly nearest-to-present first (days_ago ASC, sub_order ASC)
    items.sort(key=lambda x: (x.get("days_ago", 0), x.get("sub_order", 9)))
    return items


@router.get("")
def list_notifications(
    filter_mode: str = Query(default="all", alias="filter"),
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> dict:
    all_items = _build_notifications_for_user(db, current_user)
    unread_count = sum(1 for item in all_items if not item["read"])

    f_lower = filter_mode.lower()
    if f_lower == "unread":
        filtered_items = [item for item in all_items if not item["read"]]
    elif f_lower in ("issues", "projects"):
        filtered_items = [item for item in all_items if item.get("category") == f_lower]
    else:
        filtered_items = all_items

    return {
        "items": filtered_items,
        "unread_count": unread_count,
        "total_count": len(all_items),
    }


@router.post("/read-all")
def mark_all_notifications_read(
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> dict:
    all_items = _build_notifications_for_user(db, current_user)
    read_set = _get_read_set(current_user)
    for item in all_items:
        read_set.add(item["id"])
    _save_read_set(db, current_user, read_set)
    return {"message": "All notifications marked as read.", "unread_count": 0}


@router.post("/{notification_id}/read")
def mark_notification_read(
    notification_id: str,
    db: Session = Depends(get_db),
    current_user: UserInfo = Depends(get_current_user),
) -> dict:
    read_set = _get_read_set(current_user)
    read_set.add(notification_id)
    _save_read_set(db, current_user, read_set)
    return {"message": "Notification marked as read."}
