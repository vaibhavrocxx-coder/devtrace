from pydantic import BaseModel, field_validator


class ProjectCreateRequest(BaseModel):
    project_name: str
    project_description: str
    version: str | None = ""
    github_repo_name: str | None = ""
    local_path: str | None = ""
    due_date: str | None = None
    created_at: str | None = None

    @field_validator("project_name")
    @classmethod
    def validate_project_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Project name is required.")
        if len(cleaned) > 160:
            raise ValueError("Project name must not exceed 160 characters.")
        return cleaned

    @field_validator("project_description")
    @classmethod
    def validate_project_description(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Project description is required.")
        return cleaned

    @field_validator("github_repo_name")
    @classmethod
    def validate_github_repo_name(cls, v: str | None) -> str:
        return (v or "").strip()

    @field_validator("local_path")
    @classmethod
    def validate_local_path(cls, v: str | None) -> str:
        return (v or "").strip()

    @field_validator("version")
    @classmethod
    def validate_version(cls, v: str | None) -> str:
        return (v or "").strip()

    @field_validator("due_date", "created_at")
    @classmethod
    def validate_dates(cls, v: str | None) -> str | None:
        return v.strip() if v else None


class ProjectUpdateRequest(BaseModel):
    project_name: str
    project_description: str
    version: str | None = ""
    github_repo_name: str | None = ""
    local_path: str | None = ""
    due_date: str | None = None
    created_at: str | None = None

    @field_validator("project_name")
    @classmethod
    def validate_project_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Project name is required.")
        return cleaned

    @field_validator("project_description")
    @classmethod
    def validate_project_description(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Project description is required.")
        return cleaned

    @field_validator("github_repo_name")
    @classmethod
    def validate_github_repo_name(cls, v: str | None) -> str:
        return (v or "").strip()

    @field_validator("local_path")
    @classmethod
    def validate_local_path(cls, v: str | None) -> str:
        return (v or "").strip()

    @field_validator("due_date", "created_at")
    @classmethod
    def validate_dates(cls, v: str | None) -> str | None:
        return v.strip() if v else None


class ProjectRepoConfigRequest(BaseModel):
    github_repo_name: str | None = None
    local_path: str | None = None


class ProjectSummaryOut(BaseModel):
    project_id: str
    project_name: str
    project_description: str
    issues_id: str | None
    version: str
    github_repo_name: str = ""
    local_path: str = ""
    issue_count: int
    status: str
    is_owner: bool
    github_connected: bool
    due_date: str | None = None
    created_at: str | None = None


class IssueOverviewCounts(BaseModel):
    total_issues: int
    open: int
    in_progress: int
    completed: int
    resolved: int
    closed: int


class ProjectGithubSectionOut(BaseModel):
    github_repo_name: str
    gituser_name: str
    connection_status: str
    connected: bool
    repository_url: str | None = ""


class ProjectDetailOut(BaseModel):
    project_id: str
    project_name: str
    project_description: str
    issues_id: str | None
    version: str
    github_repo_name: str = ""
    local_path: str = ""
    is_owner: bool
    owner_user_id: str
    issue_overview: IssueOverviewCounts
    recent_issues: list[dict]
    github: ProjectGithubSectionOut
    due_date: str | None = None
    created_at: str | None = None


# Dynamic Project Overview & Inspection Schemas
class PackageItem(BaseModel):
    name: str
    version: str | None = None
    is_dev: bool = False
    category: str | None = None


class FrontendInspectionOut(BaseModel):
    has_frontend: bool = False
    folder_path: str | None = None
    framework: str | None = None
    build_tool: str | None = None
    package_manager: str | None = None
    is_typescript: bool = False
    scripts: dict[str, str] = {}
    packages: list[PackageItem] = []
    package_count: int = 0


class BackendInspectionOut(BaseModel):
    primary_language: str | None = None
    package_manager: str | None = None
    is_uv: bool = False
    framework: str | None = None
    language_version: str | None = None
    packages: list[PackageItem] = []
    package_count: int = 0


class ReadmeOut(BaseModel):
    found: bool = False
    file_name: str | None = None
    source: str = "none"  # "local" | "github" | "none"
    size_bytes: int = 0
    word_count: int = 0
    content: str | None = None
    headings: list[str] = []


class LicenseOut(BaseModel):
    found: bool = False
    file_name: str | None = None
    spdx_id: str | None = None
    name: str | None = None
    source: str = "none"  # "local" | "github" | "none"
    content: str | None = None


class LocalGitStatusOut(BaseModel):
    is_git_repo: bool = False
    branch: str | None = None
    commit_hash: str | None = None
    commit_short_hash: str | None = None
    commit_message: str | None = None
    commit_author: str | None = None
    commit_date: str | None = None
    is_dirty: bool = False
    uncommitted_changes_count: int = 0
    remote_origin_url: str | None = None
    detected_github_repo: str | None = None


class RemoteGitStatusOut(BaseModel):
    connected: bool = False
    owner: str | None = None
    repo: str | None = None
    full_name: str | None = None
    repository_url: str | None = None
    description: str | None = None
    default_branch: str | None = None
    is_private: bool = False
    stars_count: int = 0
    forks_count: int = 0
    open_issues_count: int = 0
    latest_release_tag: str | None = None
    latest_release_name: str | None = None
    latest_release_date: str | None = None
    latest_commit_hash: str | None = None
    latest_commit_message: str | None = None
    latest_commit_date: str | None = None
    error_message: str | None = None


class VersioningComparisonOut(BaseModel):
    sync_status: str = "local_only"  # "in_sync" | "update_available" | "ahead_of_remote" | "diverged" | "local_only" | "remote_only" | "no_remote_releases"
    status_label: str = "Local Only"
    status_color: str = "gray"  # "green" | "blue" | "amber" | "gray" | "purple"
    local_version: str | None = None
    detected_manifest_version: str | None = None
    remote_version: str | None = None
    local_commit: str | None = None
    remote_commit: str | None = None
    notes: str | None = None


class ProjectOverviewOut(BaseModel):
    project_id: str
    project_name: str
    architecture_type: str = "unknown"  # "fullstack" | "frontend" | "backend" | "monorepo" | "unknown"
    architecture_label: str = "Project"
    primary_stack: list[str] = []
    local_path: str | None = None
    local_path_valid: bool = False
    github_repo_name: str | None = None
    frontend: FrontendInspectionOut = FrontendInspectionOut()
    backend: BackendInspectionOut = BackendInspectionOut()
    readme: ReadmeOut = ReadmeOut()
    license: LicenseOut = LicenseOut()
    local_git: LocalGitStatusOut = LocalGitStatusOut()
    remote_git: RemoteGitStatusOut = RemoteGitStatusOut()
    versioning: VersioningComparisonOut = VersioningComparisonOut()
    scanned_at: str = ""
