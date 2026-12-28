export interface UserGithub {
  gituser_name: string;
  git_token_masked: string;
  has_git_token: boolean;
}

export interface UserInfo {
  user_id: string;
  email_id: string;
  name: string;
  github: UserGithub;
  profile_completed: boolean;
}

export interface AuthResponse {
  user: UserInfo;
  token: string;
  message: string;
}

export interface UserSettings {
  issue_notifications: boolean;
  project_notifications: boolean;
}

export interface ProjectSummary {
  project_id: string;
  project_name: string;
  project_description: string;
  issues_id: string | null;
  version: string;
  github_repo_name?: string;
  local_path?: string;
  issue_count: number;
  status: string;
  is_owner: boolean;
  github_connected: boolean;
  due_date?: string | null;
  created_at?: string | null;
}

export interface IssueOverviewCounts {
  total_issues: number;
  open: number;
  in_progress: number;
  completed: number;
  resolved: number;
  closed: number;
}

export interface ProjectGithubSection {
  github_repo_name: string;
  gituser_name: string;
  connection_status: string;
  connected: boolean;
  repository_url?: string;
}

export interface PackageItem {
  name: string;
  version?: string | null;
  is_dev: boolean;
  category?: string | null;
}

export interface FrontendInspection {
  has_frontend: boolean;
  folder_path?: string | null;
  framework?: string | null;
  build_tool?: string | null;
  package_manager?: string | null;
  is_typescript: boolean;
  scripts: Record<string, string>;
  packages: PackageItem[];
  package_count: number;
}

export interface BackendInspection {
  primary_language?: string | null;
  package_manager?: string | null;
  is_uv: boolean;
  framework?: string | null;
  language_version?: string | null;
  packages: PackageItem[];
  package_count: number;
}

export interface ReadmeInspection {
  found: boolean;
  file_name?: string | null;
  source: 'local' | 'github' | 'none';
  size_bytes: number;
  word_count: number;
  content?: string | null;
  headings: string[];
}

export interface LicenseInspection {
  found: boolean;
  file_name?: string | null;
  spdx_id?: string | null;
  name?: string | null;
  source: 'local' | 'github' | 'none';
  content?: string | null;
}

export interface LocalGitStatus {
  is_git_repo: boolean;
  branch?: string | null;
  commit_hash?: string | null;
  commit_short_hash?: string | null;
  commit_message?: string | null;
  commit_author?: string | null;
  commit_date?: string | null;
  is_dirty: boolean;
  uncommitted_changes_count: number;
  remote_origin_url?: string | null;
  detected_github_repo?: string | null;
}

export interface RemoteGitStatus {
  connected: boolean;
  owner?: string | null;
  repo?: string | null;
  full_name?: string | null;
  repository_url?: string | null;
  description?: string | null;
  default_branch?: string | null;
  is_private: boolean;
  stars_count: number;
  forks_count: number;
  open_issues_count: number;
  latest_release_tag?: string | null;
  latest_release_name?: string | null;
  latest_release_date?: string | null;
  latest_commit_hash?: string | null;
  latest_commit_message?: string | null;
  latest_commit_date?: string | null;
  error_message?: string | null;
}

export interface VersioningComparison {
  sync_status:
    | 'in_sync'
    | 'update_available'
    | 'ahead_of_remote'
    | 'diverged'
    | 'local_only'
    | 'remote_only'
    | 'no_remote_releases';
  status_label: string;
  status_color: 'green' | 'blue' | 'amber' | 'gray' | 'purple' | string;
  local_version?: string | null;
  detected_manifest_version?: string | null;
  remote_version?: string | null;
  local_commit?: string | null;
  remote_commit?: string | null;
  notes?: string | null;
}

export interface ProjectOverview {
  project_id: string;
  project_name: string;
  architecture_type: 'fullstack' | 'frontend' | 'backend' | 'monorepo' | 'unknown' | string;
  architecture_label: string;
  primary_stack: string[];
  local_path?: string | null;
  local_path_valid: boolean;
  github_repo_name?: string | null;
  frontend: FrontendInspection;
  backend: BackendInspection;
  readme: ReadmeInspection;
  license: LicenseInspection;
  local_git: LocalGitStatus;
  remote_git: RemoteGitStatus;
  versioning: VersioningComparison;
  scanned_at: string;
}

export interface IssueItem {
  issue_id: string;
  project_id: string;
  project_name: string;
  type: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  entry_date: string;
  due_date: string;
  notification: boolean;
}

export interface CommentItem {
  comment_id: number;
  issue_id: string;
  content: string;
  date: string;
  author_user_id?: string | null;
  author_name?: string | null;
}

export interface IssueDetail extends IssueItem {
  comments: CommentItem[];
}

export interface ProjectDetail {
  project_id: string;
  project_name: string;
  project_description: string;
  issues_id: string | null;
  version: string;
  github_repo_name?: string;
  local_path?: string;
  is_owner: boolean;
  owner_user_id: string;
  issue_overview: IssueOverviewCounts;
  recent_issues: IssueItem[];
  github: ProjectGithubSection;
  due_date?: string | null;
  created_at?: string | null;
}

export interface UpcomingDeadlineItem {
  issue_id: string;
  title: string;
  project_id: string;
  project_name: string;
  due_date: string;
  days_remaining: number;
}

export interface DashboardData {
  recent_projects: ProjectSummary[];
  upcoming_deadlines: UpcomingDeadlineItem[];
  recent_issues: IssueItem[];
  total_projects?: number;
  total_issues?: number;
  issue_status: {
    Draft?: number;
    'In-progress'?: number;
    'In-review'?: number;
    'In Review'?: number;
    Completed?: number;
    Open?: number;
    'In Progress'?: number;
    Resolved?: number;
    Closed?: number;
    [key: string]: number | undefined;
  };
}

export interface NotificationItem {
  id: string;
  event_type:
    | 'upcoming_due_date'
    | 'due_today'
    | 'issue_status_changed'
    | 'new_comment'
    | 'new_issue'
    | string;
  category?: 'issues' | 'projects' | string;
  title: string;
  message: string;
  actor_name?: string | null;
  target_name?: string | null;
  project_id: string | null;
  project_name: string | null;
  issue_id: string | null;
  date: string;
  time_group?: string;
  read: boolean;
}

export interface NotificationsResponse {
  items: NotificationItem[];
  unread_count: number;
  total_count: number;
}

export class ApiRequestError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

const TOKEN_STORAGE_KEY = 'devtrace_session_token';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  let data: unknown = null;
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const errObj = (data || {}) as {
      message?: string;
      detail?: string | { message?: string; field_errors?: Record<string, string> };
      field_errors?: Record<string, string>;
    };
    const msg =
      errObj.message ||
      (typeof errObj.detail === 'string'
        ? errObj.detail
        : errObj.detail?.message) ||
      'An unexpected error occurred.';
    const fieldErrors =
      errObj.field_errors ||
      (typeof errObj.detail === 'object' ? errObj.detail?.field_errors : undefined);

    throw new ApiRequestError(msg, response.status, fieldErrors);
  }

  return data as T;
}

export const authApi = {
  register(payload: {
    user_id: string;
    email_id: string;
    password: string;
  }): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: {
    identifier: string;
    password: string;
    remember_me?: boolean;
  }): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  logout(): Promise<{ message: string }> {
    return apiRequest<{ message: string }>('/auth/logout', {
      method: 'POST',
    });
  },

  me(): Promise<UserInfo> {
    return apiRequest<UserInfo>('/auth/me');
  },

  updateProfile(payload: {
    name: string;
    gituser_name?: string;
    git_token?: string;
  }): Promise<UserInfo> {
    return apiRequest<UserInfo>('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  verifyGithub(): Promise<{
    connected: boolean;
    connection_status: string;
    gituser_name?: string;
    message: string;
  }> {
    return apiRequest('/users/github/verify', {
      method: 'POST',
    });
  },

  getGithubToken(): Promise<{ git_token: string; has_token: boolean; decrypt_error?: boolean }> {
    return apiRequest<{ git_token: string; has_token: boolean; decrypt_error?: boolean }>('/users/github/token');
  },

  connectGithub(payload: {
    git_token: string;
    gituser_name?: string;
  }): Promise<{
    success: boolean;
    message: string;
    user: UserInfo;
    github: {
      gituser_name: string;
      name?: string;
      avatar_url?: string;
      html_url?: string;
      scopes?: string[];
      rate_limit_remaining?: string;
    };
  }> {
    return apiRequest('/users/github/connect', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  disconnectGithub(): Promise<UserInfo> {
    return apiRequest<UserInfo>('/users/github', {
      method: 'DELETE',
    });
  },

  getSettings(): Promise<UserSettings> {
    return apiRequest<UserSettings>('/users/settings');
  },

  updateSettings(payload: UserSettings): Promise<UserSettings> {
    return apiRequest<UserSettings>('/users/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  changePassword(payload: {
    current_password: string;
    new_password: string;
    confirm_new_password: string;
  }): Promise<{ message: string }> {
    return apiRequest<{ message: string }>('/users/password', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteAccount(): Promise<{ message: string }> {
    return apiRequest<{ message: string }>('/users/account', {
      method: 'DELETE',
    });
  },
};

export const projectsApi = {
  list(q?: string): Promise<ProjectSummary[]> {
    const query = q?.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
    return apiRequest<ProjectSummary[]>(`/projects${query}`);
  },

  create(payload: {
    project_name: string;
    project_description: string;
    version?: string;
    github_repo_name?: string;
    local_path?: string;
    due_date?: string;
    created_at?: string;
  }): Promise<ProjectDetail> {
    return apiRequest<ProjectDetail>('/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getDetail(projectId: string): Promise<ProjectDetail> {
    return apiRequest<ProjectDetail>(`/projects/${encodeURIComponent(projectId)}`);
  },

  getGithubStatus(projectId: string): Promise<ProjectGithubSection> {
    return apiRequest<ProjectGithubSection>(
      `/projects/${encodeURIComponent(projectId)}/github`
    );
  },

  getOverview(projectId: string): Promise<ProjectOverview> {
    return apiRequest<ProjectOverview>(
      `/projects/${encodeURIComponent(projectId)}/overview`
    );
  },

  syncOverview(projectId: string): Promise<ProjectOverview> {
    return apiRequest<ProjectOverview>(
      `/projects/${encodeURIComponent(projectId)}/sync-overview`,
      { method: 'POST' }
    );
  },

  updateRepoConfig(
    projectId: string,
    payload: { github_repo_name?: string; local_path?: string }
  ): Promise<ProjectDetail> {
    return apiRequest<ProjectDetail>(
      `/projects/${encodeURIComponent(projectId)}/repo-config`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      }
    );
  },

  detectLocal(path: string): Promise<{
    valid: boolean;
    path?: string;
    is_git_repo?: boolean;
    branch?: string;
    commit_short_hash?: string;
    commit_message?: string;
    remote_origin_url?: string;
    detected_github_repo?: string;
    message?: string;
  }> {
    return apiRequest('/projects/detect-local', {
      method: 'POST',
      body: JSON.stringify({ path }),
    });
  },

  update(
    projectId: string,
    payload: {
      project_name: string;
      project_description: string;
      version?: string;
      github_repo_name?: string;
      local_path?: string;
      due_date?: string | null;
      created_at?: string | null;
    }
  ): Promise<ProjectDetail> {
    return apiRequest<ProjectDetail>(`/projects/${encodeURIComponent(projectId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  delete(projectId: string): Promise<{ message: string }> {
    return apiRequest<{ message: string }>(`/projects/${encodeURIComponent(projectId)}`, {
      method: 'DELETE',
    });
  },
};

export const issuesApi = {
  list(params?: {
    q?: string;
    type?: string;
    status?: string;
    priority?: string;
    project_id?: string;
  }): Promise<IssueItem[]> {
    const search = new URLSearchParams();
    if (params?.q?.trim()) search.set('q', params.q.trim());
    if (params?.type && params.type !== 'all') search.set('type', params.type);
    if (params?.status && params.status !== 'all') search.set('status', params.status);
    if (params?.priority && params.priority !== 'all') {
      search.set('priority', params.priority);
    }
    if (params?.project_id && params.project_id !== 'all') {
      search.set('project_id', params.project_id);
    }
    const qs = search.toString();
    return apiRequest<IssueItem[]>(`/issues${qs ? `?${qs}` : ''}`);
  },

  create(payload: {
    project_id: string;
    type: string;
    title: string;
    description: string;
    priority: string;
    status: string;
    entry_date: string;
    due_date: string;
    notification: boolean;
  }): Promise<IssueDetail> {
    return apiRequest<IssueDetail>('/issues', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getDetail(issueId: string): Promise<IssueDetail> {
    return apiRequest<IssueDetail>(`/issues/${encodeURIComponent(issueId)}`);
  },

  update(
    issueId: string,
    payload: {
      type: string;
      title: string;
      description: string;
      priority: string;
      status: string;
      entry_date: string;
      due_date: string;
      notification: boolean;
    }
  ): Promise<IssueDetail> {
    return apiRequest<IssueDetail>(`/issues/${encodeURIComponent(issueId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  patch(
    issueId: string,
    payload: Partial<{
      type: string;
      title: string;
      description: string;
      priority: string;
      status: string;
      entry_date: string;
      due_date: string;
      notification: boolean;
    }>
  ): Promise<IssueDetail> {
    return apiRequest<IssueDetail>(`/issues/${encodeURIComponent(issueId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  delete(issueId: string): Promise<{ message: string }> {
    return apiRequest<{ message: string }>(`/issues/${encodeURIComponent(issueId)}`, {
      method: 'DELETE',
    });
  },

  addComment(issueId: string, content: string): Promise<CommentItem> {
    return apiRequest<CommentItem>(
      `/issues/${encodeURIComponent(issueId)}/comments`,
      {
        method: 'POST',
        body: JSON.stringify({ content }),
      }
    );
  },

  updateComment(
    issueId: string,
    commentId: number,
    content: string
  ): Promise<CommentItem> {
    return apiRequest<CommentItem>(
      `/issues/${encodeURIComponent(issueId)}/comments/${commentId}`,
      {
        method: 'PUT',
        body: JSON.stringify({ content }),
      }
    );
  },

  deleteComment(issueId: string, commentId: number): Promise<{ message: string }> {
    return apiRequest<{ message: string }>(
      `/issues/${encodeURIComponent(issueId)}/comments/${commentId}`,
      {
        method: 'DELETE',
      }
    );
  },
};

export const notificationsApi = {
  list(filter: 'all' | 'unread' = 'all'): Promise<NotificationsResponse> {
    return apiRequest<NotificationsResponse>(`/notifications?filter=${filter}`);
  },

  markRead(notificationId: string): Promise<{ message: string }> {
    return apiRequest<{ message: string }>(
      `/notifications/${encodeURIComponent(notificationId)}/read`,
      {
        method: 'POST',
      }
    );
  },

  markAllRead(): Promise<{ message: string; unread_count: number }> {
    return apiRequest<{ message: string; unread_count: number }>(
      '/notifications/read-all',
      {
        method: 'POST',
      }
    );
  },
};

export const dashboardApi = {
  getDashboard(): Promise<DashboardData> {
    return apiRequest<DashboardData>('/dashboard');
  },
};
