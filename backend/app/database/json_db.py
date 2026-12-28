import copy
import json
import os
from pathlib import Path
import threading
from typing import Any, Callable, Iterable, TypeVar


class ColumnExpr:
    def __init__(
        self,
        name: str,
        transform: Callable[[Any], Any] | None = None,
        model_cls: type | None = None,
    ):
        self.name = name
        self.transform = transform
        self.model_cls = model_cls

    def __eq__(self, other: Any):
        return BinaryPredicate(self, "==", other)

    def __ne__(self, other: Any):
        return BinaryPredicate(self, "!=", other)

    def __gt__(self, other: Any):
        return BinaryPredicate(self, ">", other)

    def __ge__(self, other: Any):
        return BinaryPredicate(self, ">=", other)

    def __lt__(self, other: Any):
        return BinaryPredicate(self, "<", other)

    def __le__(self, other: Any):
        return BinaryPredicate(self, "<=", other)

    def in_(self, collection: Any):
        return BinaryPredicate(self, "in", collection)

    def ilike(self, pattern: str):
        return BinaryPredicate(self, "ilike", pattern)

    def is_(self, val: Any):
        return BinaryPredicate(self, "is", val)

    def is_not(self, val: Any):
        return BinaryPredicate(self, "is_not", val)

    def __invert__(self):
        return NotPredicate(self)

    def desc(self):
        return SortOrder(self.name, reverse=True)

    def asc(self):
        return SortOrder(self.name, reverse=False)


class SortOrder:
    def __init__(self, name: str, reverse: bool = False):
        self.name = name
        self.reverse = reverse


class BinaryPredicate:
    def __init__(self, column: ColumnExpr, op: str, value: Any):
        self.column = column
        self.op = op
        self.value = value

    def evaluate(self, obj: Any) -> bool:
        val = getattr(obj, self.column.name, None)
        if self.column.transform:
            val = self.column.transform(val)

        target = self.value
        if isinstance(target, ColumnExpr):
            target = getattr(obj, target.name, None)

        if self.op == "==":
            return val == target
        elif self.op == "!=":
            return val != target
        elif self.op == "in":
            if hasattr(target, "all"):
                target = target.all()
            if isinstance(target, (list, tuple, set)):
                target_vals = []
                for item in target:
                    if isinstance(item, tuple) and len(item) == 1:
                        target_vals.append(item[0])
                    elif hasattr(item, self.column.name):
                        target_vals.append(getattr(item, self.column.name))
                    else:
                        target_vals.append(item)
                return val in target_vals
            return val in target
        elif self.op == "ilike":
            if val is None:
                return False
            clean_pat = str(target).strip("%").lower()
            return clean_pat in str(val).lower()
        elif self.op == "is":
            if target is True:
                return bool(val) is True
            elif target is False:
                return bool(val) is False
            elif target is None:
                return val is None
            return val is target
        elif self.op == "is_not":
            if target is None:
                return val is not None
            return val is not target
        elif self.op == ">":
            return val is not None and val > target
        elif self.op == ">=":
            return val is not None and val >= target
        elif self.op == "<":
            return val is not None and val < target
        elif self.op == "<=":
            return val is not None and val <= target
        return False

    def __invert__(self):
        return NotPredicate(self)


class NotPredicate:
    def __init__(self, predicate: Any):
        self.predicate = predicate

    def evaluate(self, obj: Any) -> bool:
        if hasattr(self.predicate, "evaluate"):
            return not self.predicate.evaluate(obj)
        elif callable(self.predicate):
            return not self.predicate(obj)
        return False


class OrPredicate:
    def __init__(self, *predicates: Any):
        self.predicates = predicates

    def evaluate(self, obj: Any) -> bool:
        for p in self.predicates:
            if hasattr(p, "evaluate") and p.evaluate(obj):
                return True
            elif callable(p) and p(obj):
                return True
        return False


class AndPredicate:
    def __init__(self, *predicates: Any):
        self.predicates = predicates

    def evaluate(self, obj: Any) -> bool:
        for p in self.predicates:
            if hasattr(p, "evaluate") and not p.evaluate(obj):
                return False
            elif callable(p) and not p(obj):
                return False
        return True


def or_(*predicates: Any) -> OrPredicate:
    return OrPredicate(*predicates)


def and_(*predicates: Any) -> AndPredicate:
    return AndPredicate(*predicates)


class _Func:
    @staticmethod
    def lower(col: ColumnExpr) -> ColumnExpr:
        return ColumnExpr(
            col.name,
            transform=lambda v: str(v).lower() if v is not None else "",
            model_cls=col.model_cls,
        )


func = _Func()


class JSONModel:
    __table_name__: str = ""
    __primary_key__: str = "id"

    def __init__(self, **kwargs: Any):
        self._db_ref: Any = kwargs.get("_db_ref", None)
        for k, v in kwargs.items():
            if k != "_db_ref":
                setattr(self, k, v)

    def to_dict(self) -> dict[str, Any]:
        return {
            k: v
            for k, v in self.__dict__.items()
            if not k.startswith("_") and not callable(v)
        }


class UserInfo(JSONModel):
    __table_name__ = "users"
    __primary_key__ = "user_id"

    user_id = ColumnExpr("user_id")
    email_id = ColumnExpr("email_id")
    name = ColumnExpr("name")
    gituser_name = ColumnExpr("gituser_name")
    git_token = ColumnExpr("git_token")
    password_hash = ColumnExpr("password_hash")
    issue_notifications = ColumnExpr("issue_notifications")
    project_notifications = ColumnExpr("project_notifications")
    read_notification_ids = ColumnExpr("read_notification_ids")

    def __init__(
        self,
        user_id: str,
        email_id: str,
        name: str | None = "",
        gituser_name: str | None = "",
        git_token: str | None = "",
        password_hash: str = "",
        issue_notifications: bool = True,
        project_notifications: bool = True,
        read_notification_ids: str | None = "[]",
        **kwargs: Any,
    ):
        super().__init__(**kwargs)
        self.user_id = str(user_id)
        self.email_id = str(email_id)
        self.name = str(name or "")
        self.gituser_name = str(gituser_name or "")
        self.git_token = str(git_token or "")
        self.password_hash = str(password_hash or "")
        self.issue_notifications = bool(issue_notifications)
        self.project_notifications = bool(project_notifications)
        self.read_notification_ids = str(read_notification_ids or "[]")

    @property
    def owned_projects(self) -> list["ProjectInfo"]:
        if self._db_ref:
            return self._db_ref.query(ProjectInfo).filter(
                ProjectInfo.owner_user_id == self.user_id
            ).all()
        return []


UserInfo.user_id.model_cls = UserInfo
UserInfo.email_id.model_cls = UserInfo
UserInfo.name.model_cls = UserInfo
UserInfo.gituser_name.model_cls = UserInfo
UserInfo.git_token.model_cls = UserInfo
UserInfo.password_hash.model_cls = UserInfo
UserInfo.issue_notifications.model_cls = UserInfo
UserInfo.project_notifications.model_cls = UserInfo
UserInfo.read_notification_ids.model_cls = UserInfo


class ProjectInfo(JSONModel):
    __table_name__ = "projects"
    __primary_key__ = "project_id"

    project_id = ColumnExpr("project_id")
    project_name = ColumnExpr("project_name")
    project_description = ColumnExpr("project_description")
    issues_id = ColumnExpr("issues_id")
    version = ColumnExpr("version")
    github_repo_name = ColumnExpr("github_repo_name")
    local_path = ColumnExpr("local_path")
    owner_user_id = ColumnExpr("owner_user_id")
    due_date = ColumnExpr("due_date")
    created_at = ColumnExpr("created_at")

    def __init__(
        self,
        project_id: str,
        project_name: str,
        project_description: str,
        github_repo_name: str | None = "",
        owner_user_id: str = "",
        issues_id: str | None = None,
        version: str | None = "",
        due_date: str | None = None,
        created_at: str | None = None,
        local_path: str | None = "",
        **kwargs: Any,
    ):
        super().__init__(**kwargs)
        self.project_id = str(project_id)
        self.project_name = str(project_name)
        self.project_description = str(project_description)
        self.issues_id = str(issues_id) if issues_id else None
        self.version = str(version or "")
        self.github_repo_name = str(github_repo_name or "")
        self.local_path = str(local_path or "")
        self.owner_user_id = str(owner_user_id)
        self.due_date = str(due_date) if due_date else None
        self.created_at = str(created_at) if created_at else None

    @property
    def owner(self) -> UserInfo | None:
        if self._db_ref:
            return self._db_ref.query(UserInfo).filter(
                UserInfo.user_id == self.owner_user_id
            ).first()
        return None

    @property
    def issues(self) -> list["IssueInfo"]:
        if self._db_ref:
            return self._db_ref.query(IssueInfo).filter(
                IssueInfo.project_id == self.project_id
            ).all()
        return []


ProjectInfo.project_id.model_cls = ProjectInfo
ProjectInfo.project_name.model_cls = ProjectInfo
ProjectInfo.project_description.model_cls = ProjectInfo
ProjectInfo.issues_id.model_cls = ProjectInfo
ProjectInfo.version.model_cls = ProjectInfo
ProjectInfo.github_repo_name.model_cls = ProjectInfo
ProjectInfo.local_path.model_cls = ProjectInfo
ProjectInfo.owner_user_id.model_cls = ProjectInfo
ProjectInfo.due_date.model_cls = ProjectInfo
ProjectInfo.created_at.model_cls = ProjectInfo


class IssueInfo(JSONModel):
    __table_name__ = "issues"
    __primary_key__ = "issue_id"

    issue_id = ColumnExpr("issue_id")
    project_id = ColumnExpr("project_id")
    type = ColumnExpr("type")
    title = ColumnExpr("title")
    description = ColumnExpr("description")
    priority = ColumnExpr("priority")
    status = ColumnExpr("status")
    entry_date = ColumnExpr("entry_date")
    due_date = ColumnExpr("due_date")
    notification = ColumnExpr("notification")

    def __init__(
        self,
        issue_id: str,
        project_id: str,
        type: str = "Task",
        title: str = "",
        description: str = "",
        priority: str = "Medium",
        status: str = "Open",
        entry_date: str = "",
        due_date: str = "",
        notification: bool = True,
        **kwargs: Any,
    ):
        super().__init__(**kwargs)
        self.issue_id = str(issue_id)
        self.project_id = str(project_id)
        self.type = str(type)
        self.title = str(title)
        self.description = str(description)
        self.priority = str(priority)
        self.status = str(status)
        self.entry_date = str(entry_date)
        self.due_date = str(due_date)
        self.notification = bool(notification)

    @property
    def project(self) -> ProjectInfo | None:
        if self._db_ref:
            return self._db_ref.query(ProjectInfo).filter(
                ProjectInfo.project_id == self.project_id
            ).first()
        return None

    @property
    def comments(self) -> list["CommentInfo"]:
        if self._db_ref:
            return self._db_ref.query(CommentInfo).filter(
                CommentInfo.issue_id == self.issue_id
            ).all()
        return []


IssueInfo.issue_id.model_cls = IssueInfo
IssueInfo.project_id.model_cls = IssueInfo
IssueInfo.type.model_cls = IssueInfo
IssueInfo.title.model_cls = IssueInfo
IssueInfo.description.model_cls = IssueInfo
IssueInfo.priority.model_cls = IssueInfo
IssueInfo.status.model_cls = IssueInfo
IssueInfo.entry_date.model_cls = IssueInfo
IssueInfo.due_date.model_cls = IssueInfo
IssueInfo.notification.model_cls = IssueInfo


class CommentInfo(JSONModel):
    __table_name__ = "comments"
    __primary_key__ = "comment_id"

    comment_id = ColumnExpr("comment_id")
    issue_id = ColumnExpr("issue_id")
    content = ColumnExpr("content")
    date = ColumnExpr("date")
    author_user_id = ColumnExpr("author_user_id")

    def __init__(
        self,
        issue_id: str,
        content: str,
        date: str,
        author_user_id: str | None = None,
        comment_id: int | None = None,
        **kwargs: Any,
    ):
        super().__init__(**kwargs)
        self.comment_id = int(comment_id) if comment_id is not None else None
        self.issue_id = str(issue_id)
        self.content = str(content)
        self.date = str(date)
        self.author_user_id = str(author_user_id) if author_user_id else None

    @property
    def issue(self) -> IssueInfo | None:
        if self._db_ref:
            return self._db_ref.query(IssueInfo).filter(
                IssueInfo.issue_id == self.issue_id
            ).first()
        return None


CommentInfo.comment_id.model_cls = CommentInfo
CommentInfo.issue_id.model_cls = CommentInfo
CommentInfo.content.model_cls = CommentInfo
CommentInfo.date.model_cls = CommentInfo
CommentInfo.author_user_id.model_cls = CommentInfo


MODEL_MAP: dict[str, type[JSONModel]] = {
    "users": UserInfo,
    "projects": ProjectInfo,
    "issues": IssueInfo,
    "comments": CommentInfo,
}

CLASS_TO_TABLE: dict[type, str] = {
    UserInfo: "users",
    ProjectInfo: "projects",
    IssueInfo: "issues",
    CommentInfo: "comments",
}


class Subquery:
    def __init__(self, query: "JSONQuery", column_name: str):
        self.query = query
        self.column_name = column_name

    @property
    def c(self) -> Any:
        class ColumnHolder:
            def __getattr__(_, name: str) -> ColumnExpr:
                return ColumnExpr(name)

        return ColumnHolder()

    def all(self) -> list[Any]:
        return [getattr(item, self.column_name) for item in self.query.all()]


class JSONQuery:
    def __init__(
        self,
        db: "JSONDatabase",
        model_cls: type[JSONModel],
        specific_column: str | None = None,
    ):
        self.db = db
        self.model_cls = model_cls
        self.specific_column = specific_column
        self.predicates: list[Any] = []
        self.sort_keys: list[Any] = []

    def filter(self, *predicates: Any) -> "JSONQuery":
        q = copy.copy(self)
        q.predicates = list(self.predicates) + list(predicates)
        return q

    def order_by(self, *sort_keys: Any) -> "JSONQuery":
        q = copy.copy(self)
        q.sort_keys = list(self.sort_keys) + list(sort_keys)
        return q

    def subquery(self) -> Subquery:
        col = self.specific_column or self.model_cls.__primary_key__
        return Subquery(self, col)

    def _execute(self) -> list[Any]:
        items = self.db._get_items_for_model(self.model_cls)
        filtered = []
        for item in items:
            match = True
            for p in self.predicates:
                if hasattr(p, "evaluate"):
                    if not p.evaluate(item):
                        match = False
                        break
                elif callable(p):
                    if not p(item):
                        match = False
                        break
            if match:
                filtered.append(item)

        if self.sort_keys:
            for s in reversed(self.sort_keys):
                name = getattr(s, "name", str(s))
                rev = getattr(s, "reverse", False)
                filtered.sort(
                    key=lambda x: str(getattr(x, name, "") or ""),
                    reverse=rev,
                )

        if self.specific_column:
            return [(getattr(item, self.specific_column),) for item in filtered]

        return filtered

    def all(self) -> list[Any]:
        return self._execute()

    def first(self) -> Any | None:
        res = self._execute()
        return res[0] if res else None

    def count(self) -> int:
        return len(self._execute())


class JSONDatabase:
    _lock = threading.RLock()

    def __init__(self, data_dir: str | Path | None = None):
        if data_dir:
            self.data_dir = Path(data_dir)
        else:
            backend_data = Path("backend/data")
            if backend_data.exists():
                self.data_dir = backend_data.resolve()
            elif Path("data").exists():
                self.data_dir = Path("data").resolve()
            else:
                self.data_dir = Path(__file__).resolve().parent.parent.parent / "data"

        self.data_dir.mkdir(parents=True, exist_ok=True)
        self._collections: dict[str, list[Any]] = {
            "users": [],
            "projects": [],
            "issues": [],
            "comments": [],
        }
        self.load_all()

    def _get_file_path(self, table_name: str) -> Path:
        return self.data_dir / f"{table_name}.json"

    def load_all(self) -> None:
        with self._lock:
            for table_name, cls in MODEL_MAP.items():
                file_path = self._get_file_path(table_name)
                items: list[Any] = []
                if file_path.exists():
                    try:
                        with open(file_path, "r", encoding="utf-8") as f:
                            raw_data = json.load(f)
                            if isinstance(raw_data, list):
                                for d in raw_data:
                                    if isinstance(d, dict):
                                        obj = cls(_db_ref=self, **d)
                                        items.append(obj)
                    except Exception:
                        items = []
                else:
                    # Write initial empty array file
                    with open(file_path, "w", encoding="utf-8") as f:
                        json.dump([], f, indent=2)
                self._collections[table_name] = items

    def _atomic_save(self, table_name: str) -> None:
        file_path = self._get_file_path(table_name)
        tmp_path = self.data_dir / f"{table_name}.tmp"
        items = self._collections.get(table_name, [])
        data = [item.to_dict() for item in items]
        with open(tmp_path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        try:
            os.chmod(tmp_path, 0o600)
        except OSError:
            pass
        os.replace(tmp_path, file_path)
        try:
            os.chmod(file_path, 0o600)
        except OSError:
            pass

    def commit(self) -> None:
        with self._lock:
            for table_name in self._collections:
                self._atomic_save(table_name)

    def flush(self) -> None:
        with self._lock:
            # Assign auto-increment IDs if any
            for c in self._collections["comments"]:
                if c.comment_id is None:
                    existing_ids = [
                        x.comment_id
                        for x in self._collections["comments"]
                        if x.comment_id is not None
                    ]
                    c.comment_id = (max(existing_ids) if existing_ids else 0) + 1

    def rollback(self) -> None:
        self.load_all()

    def refresh(self, obj: Any) -> None:
        obj._db_ref = self

    def _get_items_for_model(self, model_cls: type[JSONModel]) -> list[Any]:
        table_name = CLASS_TO_TABLE.get(model_cls, model_cls.__table_name__)
        return self._collections.get(table_name, [])

    def query(self, *entities: Any) -> JSONQuery:
        if not entities:
            raise ValueError("query() requires at least one entity")

        first = entities[0]
        if isinstance(first, ColumnExpr):
            model_cls = first.model_cls or UserInfo
            return JSONQuery(self, model_cls, specific_column=first.name)
        elif isinstance(first, type) and issubclass(first, JSONModel):
            return JSONQuery(self, first)
        else:
            raise ValueError(f"Unsupported query target: {first}")

    def add(self, obj: Any) -> None:
        with self._lock:
            obj._db_ref = self
            table_name = CLASS_TO_TABLE.get(type(obj), getattr(obj, "__table_name__", ""))
            if not table_name or table_name not in self._collections:
                return

            collection = self._collections[table_name]
            pk_name = getattr(obj, "__primary_key__", "id")
            pk_val = getattr(obj, pk_name, None)

            if pk_name == "comment_id" and pk_val is None:
                existing_ids = [
                    x.comment_id for x in collection if x.comment_id is not None
                ]
                obj.comment_id = (max(existing_ids) if existing_ids else 0) + 1
                pk_val = obj.comment_id

            # Check if object or primary key already in collection
            found_idx = -1
            for idx, existing in enumerate(collection):
                if existing is obj:
                    found_idx = idx
                    break
                if pk_val is not None and getattr(existing, pk_name, None) == pk_val:
                    found_idx = idx
                    break

            if found_idx >= 0:
                collection[found_idx] = obj
            else:
                collection.append(obj)

    def delete(self, obj: Any) -> None:
        with self._lock:
            if isinstance(obj, ProjectInfo):
                # Cascade 1: Find all project issues and delete comments
                issue_ids = {
                    i.issue_id
                    for i in self._collections["issues"]
                    if i.project_id == obj.project_id
                }
                self._collections["comments"] = [
                    c for c in self._collections["comments"] if c.issue_id not in issue_ids
                ]
                self._collections["issues"] = [
                    i
                    for i in self._collections["issues"]
                    if i.project_id != obj.project_id
                ]
                # Delete project itself
                self._collections["projects"] = [
                    p
                    for p in self._collections["projects"]
                    if p.project_id != obj.project_id
                ]

            elif isinstance(obj, UserInfo):
                # Cascade 1: Delete all owned projects (which cascades issues, comments)
                owned_projects = [
                    p
                    for p in self._collections["projects"]
                    if p.owner_user_id == obj.user_id
                ]
                for p in owned_projects:
                    self.delete(p)
                # Cascade 2: Update comments author to None
                for c in self._collections["comments"]:
                    if c.author_user_id == obj.user_id:
                        c.author_user_id = None
                # Delete user
                self._collections["users"] = [
                    u for u in self._collections["users"] if u.user_id != obj.user_id
                ]

            elif isinstance(obj, IssueInfo):
                # Cascade: Delete issue comments
                self._collections["comments"] = [
                    c
                    for c in self._collections["comments"]
                    if c.issue_id != obj.issue_id
                ]
                self._collections["issues"] = [
                    i for i in self._collections["issues"] if i.issue_id != obj.issue_id
                ]

            elif isinstance(obj, CommentInfo):
                self._collections["comments"] = [
                    c
                    for c in self._collections["comments"]
                    if c.comment_id != obj.comment_id
                ]

            else:
                table_name = CLASS_TO_TABLE.get(type(obj), "")
                if table_name in self._collections:
                    self._collections[table_name] = [
                        x for x in self._collections[table_name] if x is not obj
                    ]

    def reset_database(self) -> None:
        """Clears all data in memory and on disk (useful for test resets)."""
        with self._lock:
            for table_name in self._collections:
                self._collections[table_name] = []
                self._atomic_save(table_name)


# Global singleton instance
json_db = JSONDatabase()
