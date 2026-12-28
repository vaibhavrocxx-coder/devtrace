import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bug,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  CircleDot,
  ClipboardCheck,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Folder,
  LayoutGrid,
  Lock,
  MoreHorizontal,
  Plus,
  Settings,
  Star,
  Tag,
  Trash2,
  User,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { DTButton } from '../../components/ui/DTButton';
import { DTCard } from '../../components/ui/DTCard';
import { DTInput } from '../../components/ui/DTInput';
import { DTTextarea } from '../../components/ui/DTTextarea';
import { DTTable } from '../../components/ui/DTTable';
import { DTToggle } from '../../components/ui/DTToggle';
import {
  PriorityBadge,
  StatusBadge,
  TypeBadge,
} from '../../components/ui/DTBadge';
import {
  InlinePriorityPicker,
  InlineStatusPicker,
  InlineTypePicker,
} from '../../components/issues/InlineIssuePickers';
import { IconGitHub } from '../../components/ui/DTIcons';
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog';
import { DTModal } from '../../components/ui/DTModal';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/feedback/StateViews';
import { useToast } from '../../components/feedback/ToastContext';
import {
  ApiRequestError,
  issuesApi,
  projectsApi,
  type IssueItem,
  type ProjectDetail,
  type ProjectOverview,
} from '../../services/api';
import { CreateIssueModal } from '../issues/CreateIssueModal';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { registerCacheClearer } from '../../utils/cacheRegistry';
import { ProjectOverviewSection } from './ProjectOverviewSection';

const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function formatProjectDate(raw: string | undefined | null): string {
  if (!raw) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw.trim());
  if (match) {
    const year = match[1];
    const monthIdx = parseInt(match[2], 10) - 1;
    const day = match[3];
    if (monthIdx >= 0 && monthIdx < 12) {
      return `${day} ${MONTHS_SHORT[monthIdx]} ${year}`;
    }
  }
  return raw;
}

const InProgressArcIcon: React.FC<{ size?: number; style?: React.CSSProperties }> = ({
  size = 12.5,
  style,
}) => (
  <Circle
    size={size}
    strokeWidth={1.8}
    style={{ flexShrink: 0, ...style }}
    aria-hidden="true"
  />
);

const PrioritySignalIcon: React.FC<{ priority: string; size?: number }> = ({
  priority,
  size = 11.5,
}) => {
  const norm = (priority || '').toLowerCase();
  const isHigh = norm === 'high';
  const isMed = norm === 'medium';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="currentColor"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      {/* Bar 1 (low) */}
      <rect x="1" y="8" width="2.5" height="5" rx="0.8" opacity={1} />
      {/* Bar 2 (med) */}
      <rect x="5.5" y="4.5" width="2.5" height="8.5" rx="0.8" opacity={isHigh || isMed ? 1 : 0.28} />
      {/* Bar 3 (high) */}
      <rect x="10" y="1" width="2.5" height="12" rx="0.8" opacity={isHigh ? 1 : 0.28} />
    </svg>
  );
};

const renderIssueTypeInline = (type: string) => {
  const normalized = (type || '').trim().toLowerCase();
  let label = type || 'Task';
  let Icon = Tag;
  if (normalized === 'bug') {
    label = 'Bug';
    Icon = Bug;
  } else if (normalized === 'feature') {
    label = 'Feature';
    Icon = Star;
  } else if (normalized === 'task' || !normalized) {
    label = 'Task';
    Icon = ClipboardCheck;
  }
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: 'var(--dt-secondary)', fontSize: 13 }}>
      <Icon size={14} style={{ color: 'var(--dt-secondary)' }} />
      <span>{label}</span>
    </span>
  );
};

const formatStatusText = (status: string) => {
  const norm = (status || '').trim().toLowerCase();
  if (norm === 'in-progress' || norm === 'in progress') return 'In Progress';
  if (norm === 'completed' || norm === 'resolved' || norm === 'closed') return 'Completed';
  if (norm === 'open') return 'Open';
  return status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Open';
};

const formatPriorityText = (priority: string) => {
  const norm = (priority || '').trim().toLowerCase();
  if (norm === 'high') return 'High';
  if (norm === 'medium' || norm === 'med') return 'Medium';
  if (norm === 'low') return 'Low';
  return priority ? priority.charAt(0).toUpperCase() + priority.slice(1) : 'Medium';
};

const renderRecentIssueStatusPill = (status: string) => {
  const norm = (status || '').trim().toLowerCase();
  if (norm === 'in-progress' || norm === 'in progress') {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '3px 10px',
          borderRadius: 999,
          fontSize: 12,
          fontWeight: 500,
          background: 'rgba(59, 130, 246, 0.12)',
          border: '1px solid rgba(59, 130, 246, 0.35)',
          color: '#3b82f6',
        }}
      >
        <InProgressArcIcon size={12.5} />
        <span>In Progress</span>
      </span>
    );
  }
  if (norm === 'completed' || norm === 'resolved' || norm === 'closed') {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '3px 10px',
          borderRadius: 999,
          fontSize: 12,
          fontWeight: 500,
          background: 'rgba(34, 197, 94, 0.12)',
          border: '1px solid rgba(34, 197, 94, 0.35)',
          color: '#22c55e',
        }}
      >
        <CheckCircle2 size={12.5} />
        <span>Completed</span>
      </span>
    );
  }
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '3px 10px',
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 500,
        background: 'rgba(239, 68, 68, 0.12)',
        border: '1px solid rgba(239, 68, 68, 0.35)',
        color: '#ef4444',
      }}
    >
      <Clock size={12.5} />
      <span>Open</span>
    </span>
  );
};

const renderRecentIssuePriorityPill = (priority: string) => {
  const norm = (priority || '').trim().toLowerCase();
  if (norm === 'high') {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '3px 10px',
          borderRadius: 999,
          fontSize: 12,
          fontWeight: 500,
          background: 'rgba(239, 68, 68, 0.12)',
          border: '1px solid rgba(239, 68, 68, 0.35)',
          color: '#ef4444',
        }}
      >
        <PrioritySignalIcon priority="high" size={11.5} />
        <span>High</span>
      </span>
    );
  }
  if (norm === 'medium') {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '3px 10px',
          borderRadius: 999,
          fontSize: 12,
          fontWeight: 500,
          background: 'rgba(245, 158, 11, 0.12)',
          border: '1px solid rgba(245, 158, 11, 0.35)',
          color: '#f59e0b',
        }}
      >
        <PrioritySignalIcon priority="medium" size={11.5} />
        <span>Medium</span>
      </span>
    );
  }
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '3px 10px',
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 500,
        background: 'rgba(59, 130, 246, 0.12)',
        border: '1px solid rgba(59, 130, 246, 0.35)',
        color: '#3b82f6',
      }}
    >
      <PrioritySignalIcon priority="low" size={11.5} />
      <span>Low</span>
    </span>
  );
};

const renderPriorityPill = (priority: string) => {
  return renderRecentIssuePriorityPill(priority);
};

const renderStatusPill = (statusLabel: string) => {
  return <StatusBadge status={statusLabel} />;
};

interface ProjectCacheEntry {
  detail: ProjectDetail;
  issues: IssueItem[];
  timestamp: number;
}
const projectMemoryCache = new Map<string, ProjectCacheEntry>();
const projectOverviewMemoryCache = new Map<string, ProjectOverview>();

const getStoredProjectDetail = (id: string): ProjectCacheEntry | undefined => {
  const mem = projectMemoryCache.get(id);
  if (mem) return mem;
  try {
    const raw = localStorage.getItem(`devtrace_proj_${id}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.detail && parsed?.issues) {
        projectMemoryCache.set(id, parsed);
        return parsed;
      }
    }
  } catch {}
  return undefined;
};

const getStoredProjectOverview = (id: string): ProjectOverview | undefined => {
  const mem = projectOverviewMemoryCache.get(id);
  if (mem) return mem;
  try {
    const raw = localStorage.getItem(`devtrace_overview_${id}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.project_id) {
        projectOverviewMemoryCache.set(id, parsed);
        return parsed;
      }
    }
  } catch {}
  return undefined;
};

const saveStoredProjectDetail = (id: string, entry: ProjectCacheEntry) => {
  projectMemoryCache.set(id, entry);
  try {
    localStorage.setItem(`devtrace_proj_${id}`, JSON.stringify(entry));
  } catch {}
};

const saveStoredProjectOverview = (id: string, ovw: ProjectOverview) => {
  projectOverviewMemoryCache.set(id, ovw);
  try {
    localStorage.setItem(`devtrace_overview_${id}`, JSON.stringify(ovw));
  } catch {}
};

export function clearProjectDetailCache(): void {
  projectMemoryCache.clear();
  projectOverviewMemoryCache.clear();
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith('devtrace_proj_') || k.startsWith('devtrace_overview_'))) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {}
}
registerCacheClearer(clearProjectDetailCache);

export const ProjectDetailPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const navState = location.state as { from?: string; fromLabel?: string } | null;
  const { showToast } = useToast();

  const handleBack = () => {
    if (
      navState?.from &&
      navState.from !== location.pathname + location.search &&
      navState.from !== location.pathname
    ) {
      navigate(navState.from);
    } else {
      navigate('/projects');
    }
  };

  const backLabel = navState?.fromLabel
    ? (navState.fromLabel.startsWith('Back to') ? navState.fromLabel : `Back to ${navState.fromLabel}`)
    : 'Back to Projects';

  const initialCached = projectId ? getStoredProjectDetail(projectId) : undefined;
  const initialOverview = projectId ? getStoredProjectOverview(projectId) : undefined;

  const [project, setProject] = useState<ProjectDetail | null>(() => initialCached?.detail || null);
  const [projectIssues, setProjectIssues] = useState<IssueItem[]>(() => initialCached?.issues || []);
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [loading, setLoading] = useState(!initialCached);
  const [error, setError] = useState('');

  useDocumentTitle(
    project ? `${project.project_name} — Project Details` : 'Project Details'
  );

  // Edit Project state (Settings tab)
  const [editName, setEditName] = useState(() => initialCached?.detail.project_name || '');
  const [editDesc, setEditDesc] = useState(() => initialCached?.detail.project_description || '');
  const [editVersion, setEditVersion] = useState(() => initialCached?.detail.version || '');
  const [editRepo, setEditRepo] = useState(() => initialCached?.detail.github_repo_name || '');
  const [editLocalPath, setEditLocalPath] = useState(() => initialCached?.detail.local_path || '');
  const [editDueDate, setEditDueDate] = useState(() => initialCached?.detail.due_date || '');
  const [editCreatedAt, setEditCreatedAt] = useState(() => initialCached?.detail.created_at || '');
  const [savingSettings, setSavingSettings] = useState(false);
  const [nameRowHovered, setNameRowHovered] = useState(false);

  // Dynamic Project Overview & Inspection State
  const [overview, setOverview] = useState<ProjectOverview | null>(() => initialOverview || null);
  const [loadingOverview, setLoadingOverview] = useState(!initialOverview);
  const [syncingOverview, setSyncingOverview] = useState(false);

  // Modals & Confirmations
  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [addIssueOpen, setAddIssueOpen] = useState(false);
  const [editingIssue, setEditingIssue] = useState<IssueItem | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingProject, setDeletingProject] = useState(false);

  interface ActiveMenuState {
    id: string;
    issue: IssueItem;
    top?: number;
    bottom?: number;
    right: number;
    openUpward: boolean;
  }
  const [activeIssueMenu, setActiveIssueMenu] = useState<ActiveMenuState | null>(null);
  const actionMenuRef = useRef<HTMLDivElement | null>(null);

  const copyToClipboard = (text: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    showToast(`${label} copied.`, 'info');
  };

  useEffect(() => {
    if (!activeIssueMenu) return;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (actionMenuRef.current?.contains(target)) return;
      if (target?.closest('.dt-action-trigger-btn')) return;
      setActiveIssueMenu(null);
    };

    const handleScrollOrResize = () => {
      setActiveIssueMenu(null);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIssueMenu(null);
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeIssueMenu]);

  const loadProject = useCallback(
    async (silent = false) => {
      if (!projectId) return;
      if (!silent && !getStoredProjectDetail(projectId)) {
        setLoading(true);
      }
      setError('');
      try {
        const [detail, allIssues] = await Promise.all([
          projectsApi.getDetail(projectId),
          issuesApi.list({ project_id: projectId }),
        ]);
        saveStoredProjectDetail(projectId, {
          detail,
          issues: allIssues,
          timestamp: Date.now(),
        });
        setProject(detail);
        setProjectIssues(allIssues);
        setEditName(detail.project_name);
        setEditDesc(detail.project_description);
        setEditVersion(detail.version || '');
        setEditRepo(detail.github_repo_name || '');
        setEditLocalPath(detail.local_path || '');
        setEditDueDate(detail.due_date || '');
        setEditCreatedAt(detail.created_at || '');
      } catch (err) {
        if (err instanceof ApiRequestError) {
          setError(err.message);
        } else {
          setError('Project not found or unavailable.');
        }
      } finally {
        setLoading(false);
      }
    },
    [projectId]
  );

  const loadOverview = useCallback(
    async (isSync = false) => {
      if (!projectId) return;
      if (isSync) {
        setSyncingOverview(true);
      } else {
        const cachedOvw = getStoredProjectOverview(projectId);
        if (cachedOvw) {
          setOverview(cachedOvw);
        } else {
          setLoadingOverview(true);
        }
      }
      try {
        const data = isSync
          ? await projectsApi.syncOverview(projectId)
          : await projectsApi.getOverview(projectId);
        saveStoredProjectOverview(projectId, data);
        setOverview(data);
        if (isSync) {
          try {
            const detail = await projectsApi.getDetail(projectId);
            setProject(detail);
            const cached = getStoredProjectDetail(projectId);
            if (cached) {
              saveStoredProjectDetail(projectId, { ...cached, detail });
            }
          } catch {
            // Silently ignore secondary detail refresh
          }
          showToast('Git repository status synced.', 'success');
        }
      } catch {
        // Fallback gracefully
      } finally {
        setLoadingOverview(false);
        setSyncingOverview(false);
      }
    },
    [projectId, showToast]
  );

  const handleIssueTypeChange = useCallback((issueId: string, newType: string) => {
    setProjectIssues((prev) =>
      prev.map((iss) => (iss.issue_id === issueId ? { ...iss, type: newType } : iss))
    );
    setProject((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        recent_issues: (prev.recent_issues || []).map((iss) =>
          iss.issue_id === issueId ? { ...iss, type: newType } : iss
        ),
      };
    });
  }, []);

  const handleIssuePriorityChange = useCallback((issueId: string, newPriority: string) => {
    setProjectIssues((prev) =>
      prev.map((iss) => (iss.issue_id === issueId ? { ...iss, priority: newPriority } : iss))
    );
    setProject((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        recent_issues: (prev.recent_issues || []).map((iss) =>
          iss.issue_id === issueId ? { ...iss, priority: newPriority } : iss
        ),
      };
    });
  }, []);

  const handleIssueStatusChange = useCallback(
    (issueId: string, newStatus: string) => {
      setProjectIssues((prev) =>
        prev.map((iss) => (iss.issue_id === issueId ? { ...iss, status: newStatus } : iss))
      );
      setProject((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          recent_issues: (prev.recent_issues || []).map((iss) =>
            iss.issue_id === issueId ? { ...iss, status: newStatus } : iss
          ),
        };
      });
      loadOverview();
    },
    [loadOverview]
  );

  useEffect(() => {
    if (!projectId) return;
    const cached = getStoredProjectDetail(projectId);
    if (cached) {
      setProject(cached.detail);
      setProjectIssues(cached.issues);
      setEditName(cached.detail.project_name);
      setEditDesc(cached.detail.project_description);
      setEditVersion(cached.detail.version || '');
      setEditRepo(cached.detail.github_repo_name || '');
      setEditLocalPath(cached.detail.local_path || '');
      setEditDueDate(cached.detail.due_date || '');
      setEditCreatedAt(cached.detail.created_at || '');
      setLoading(false);
    }
    const cachedOvw = getStoredProjectOverview(projectId);
    if (cachedOvw) {
      setOverview(cachedOvw);
      setLoadingOverview(false);
    }
    loadProject(Boolean(cached));
    loadOverview(false);
  }, [projectId, loadProject, loadOverview]);

  const handleSaveProjectSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!project) return;
    if (!editName.trim() || !editDesc.trim()) {
      showToast('Project name and description are required.', 'error');
      return;
    }
    setSavingSettings(true);
    try {
      const updated = await projectsApi.update(project.project_id, {
        project_name: editName.trim(),
        project_description: editDesc.trim(),
        version: editVersion.trim(),
        github_repo_name: editRepo.trim(),
        local_path: editLocalPath.trim(),
        due_date: editDueDate.trim() || null,
        created_at: editCreatedAt.trim() || null,
      });
      const repoChanged =
        editRepo.trim() !== (project.github_repo_name || '') ||
        editLocalPath.trim() !== (project.local_path || '');
      setProject(updated);
      setEditName(updated.project_name);
      setEditDesc(updated.project_description);
      setEditVersion(updated.version || '');
      setEditRepo(updated.github_repo_name || '');
      setEditLocalPath(updated.local_path || '');
      setEditDueDate(updated.due_date || '');
      setEditCreatedAt(updated.created_at || '');
      setEditProjectOpen(false);
      saveStoredProjectDetail(project.project_id, {
        detail: updated,
        issues: projectIssues,
        timestamp: Date.now(),
      });
      showToast('Project updated successfully.', 'success');
      if (repoChanged) {
        loadOverview(true);
      }
    } catch (err) {
      if (err instanceof ApiRequestError) {
        showToast(err.message, 'error');
      } else {
        showToast('Failed to update project.', 'error');
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!project) return;
    setDeletingProject(true);
    try {
      await projectsApi.delete(project.project_id);
      showToast('Project deleted.', 'info');
      if (navState?.from && !navState.from.includes(`/projects/${project.project_id}`)) {
        navigate(navState.from);
      } else {
        navigate('/projects');
      }
    } catch (err) {
      if (err instanceof ApiRequestError) {
        showToast(err.message, 'error');
      } else {
        showToast('Failed to delete project.', 'error');
      }
    } finally {
      setDeletingProject(false);
      setDeleteConfirmOpen(false);
    }
  };

  if (loading) {
    return <LoadingState label="Loading project details..." variant="detail" />;
  }

  if (error || !project) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <DTButton
            variant="ghost"
            size="sm"
            icon={<ArrowLeft size={15} />}
            onClick={handleBack}
          >
            {backLabel}
          </DTButton>
        </div>
        <ErrorState message={error || 'Project not found.'} onRetry={loadProject} />
      </div>
    );
  }

  // Derive earliest project activity date for "Created on DD MMM YYYY"
  const candidateDates = [
    ...(projectIssues || []).map((i) => i?.entry_date).filter(Boolean),
  ].sort();
  const createdOnDate = project.created_at
    ? formatProjectDate(project.created_at)
    : candidateDates.length > 0
    ? formatProjectDate(candidateDates[0])
    : formatProjectDate(new Date().toISOString());

  const sectionIconBadgeStyle: React.CSSProperties = {
    width: 30,
    height: 30,
    borderRadius: 9999,
    border: 'none',
    background: 'var(--dt-chip-bg)',
    boxShadow: 'var(--dt-chip-shadow)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--dt-secondary)',
    flexShrink: 0,
  };

  const tableHeaderCellStyle: React.CSSProperties = {
    padding: '10px 14px',
    fontSize: 12,
    fontWeight: 500,
    color: 'var(--dt-secondary)',
    textTransform: 'none',
    letterSpacing: '0',
    borderBottom: '1px solid var(--dt-border-subtle)',
    textAlign: 'left',
    whiteSpace: 'nowrap',
  };

  const isGitHubConnected = Boolean(
    (overview?.remote_git?.connected && overview?.remote_git?.repository_url) ||
    (project?.github?.connected && (project?.github?.repository_url || project.github_repo_name?.trim()))
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Top Navigation: Back to Projects (matching ref/project Detaile.jpeg) */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <button
          type="button"
          onClick={handleBack}
          className="dt-back-btn"
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--dt-secondary)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 13,
            fontWeight: 500,
            cursor: 'pointer',
            padding: 0,
            transition: 'color 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = 'var(--dt-white)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = 'var(--dt-secondary)';
          }}
        >
          <ArrowLeft size={15} />
          <span>{backLabel}</span>
        </button>
      </div>

      {/* Simplified Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 13,
              fontWeight: 500,
              color: 'var(--dt-secondary)',
              marginBottom: 4,
            }}
          >
            Project Detail
          </div>
          <h1
            className="dt-page-heading"
            style={{
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              margin: 0,
              color: 'var(--dt-white)',
            }}
          >
            {project.project_name}
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {Boolean(isGitHubConnected && (project.github?.repository_url || overview?.remote_git?.repository_url || project.github_repo_name)) && (
            <button
              type="button"
              onClick={() => {
                const repoUrl =
                  overview?.remote_git?.repository_url ||
                  project.github?.repository_url ||
                  (project.github_repo_name
                    ? project.github_repo_name.startsWith('http')
                      ? project.github_repo_name
                      : `https://github.com/${project.github_repo_name}`
                    : '');
                if (repoUrl) {
                  window.open(repoUrl, '_blank', 'noopener,noreferrer');
                }
              }}
              className="dt-btn dt-btn-outline dt-btn-sm"
              style={{
                height: 36,
                padding: '0 14px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 500,
                gap: 8,
              }}
            >
              <IconGitHub size={15} />
              <span>Open in GitHub</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (project) {
                setEditName(project.project_name);
                setEditDesc(project.project_description);
                setEditVersion(project.version || '');
                setEditRepo(project.github_repo_name || '');
                setEditLocalPath(project.local_path || '');
                setEditDueDate(project.due_date || '');
                setEditCreatedAt(project.created_at || '');
                setEditProjectOpen(true);
              }
            }}
            className="dt-btn dt-btn-outline dt-btn-sm"
            style={{
              height: 36,
              padding: '0 14px',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 500,
              gap: 7,
            }}
          >
            <Edit3 size={14} />
            <span>Edit Project</span>
          </button>
        </div>
      </div>

      {/* Project Navigation Tabs (Overview, Issues, GitHub, Settings) */}
      <div
        role="tablist"
        aria-label="Project Sections"
        className="dt-tabs-bar"
      >
        {[
          { id: 'overview', label: 'Overview', icon: <LayoutGrid size={14.5} /> },
          {
            id: 'issues',
            label: `Issues (${projectIssues.length})`,
            icon: <Clock size={14.5} />,
          },
          { id: 'settings', label: 'Settings', icon: <Settings size={14.5} /> },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`dt-tab-btn ${isActive ? 'is-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      <div
        role="tabpanel"
        id="panel-overview"
        aria-labelledby="tab-overview"
        style={{
          display: activeTab === 'overview' ? 'flex' : 'none',
          flexDirection: 'column',
          gap: 18,
        }}
      >
          {/* 1. First: Issue Overview (Full Width Top Strip) */}
          <div
            className="dt-card"
            style={{
              padding: '16px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={sectionIconBadgeStyle}>
                <FileText size={15} />
              </span>
              <h3
                style={{
                  margin: 0,
                  fontSize: 15,
                  fontWeight: 600,
                  color: 'var(--dt-white)',
                }}
              >
                Issue Overview
              </h3>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: 12,
              }}
            >
              {[
                {
                  label: 'Total Issues',
                  value: project.issue_overview.total_issues,
                  icon: <FileText size={20} strokeWidth={1.8} />,
                },
                {
                  label: 'Open',
                  value: project.issue_overview.open,
                  icon: <Clock size={20} strokeWidth={1.8} />,
                },
                {
                  label: 'In Progress',
                  value: project.issue_overview.in_progress,
                  icon: <Circle size={20} strokeWidth={1.8} />,
                },
                {
                  label: 'Completed',
                  value: project.issue_overview.completed,
                  icon: <CheckCircle2 size={20} strokeWidth={1.8} />,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  onClick={() => setActiveTab('issues')}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveTab('issues');
                    }
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '13px 16px',
                    borderRadius: 10,
                    border: '1px solid var(--dt-border-subtle)',
                    background: 'var(--dt-bg-subtle)',
                    minWidth: 0,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--dt-border-default)';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--dt-border-subtle)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <div
                    style={{
                      color: 'var(--dt-secondary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {stat.icon}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 19,
                        fontWeight: 700,
                        color: 'var(--dt-white)',
                        lineHeight: 1.15,
                        letterSpacing: '-0.02em',
                      }}
                    >
                      {stat.value}
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: 'var(--dt-secondary)',
                        marginTop: 3,
                        fontWeight: 500,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {stat.label}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Middle Row: Project Information (Left) + Codebase Overview (Right) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
              gap: 18,
              alignItems: 'stretch',
            }}
          >
            {/* Column 1: Project Information Card (Fixed Equal Height) */}
            <div
              className="dt-card"
              style={{
                padding: '18px 20px',
                display: 'flex',
                flexDirection: 'column',
                height: 460,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  paddingBottom: 14,
                  borderBottom: '1px solid var(--dt-border-subtle)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={sectionIconBadgeStyle}>
                    <FileText size={15} />
                  </span>
                  <h3
                    style={{
                      margin: 0,
                      fontSize: 15,
                      fontWeight: 600,
                      color: 'var(--dt-white)',
                    }}
                  >
                    Project Information
                  </h3>
                </div>
                {project.is_owner && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('settings')}
                    className="dt-btn dt-btn-outline dt-btn-sm"
                    style={{
                      height: 30,
                      padding: '0 12px',
                      borderRadius: 8,
                      fontSize: 12.5,
                      gap: 6,
                    }}
                  >
                    <Edit3 size={12.5} />
                    <span>Edit</span>
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflowY: 'auto' }}>
                {[
                  {
                    label: 'Project Name',
                    value: (
                      <div
                        onMouseEnter={() => setNameRowHovered(true)}
                        onMouseLeave={() => setNameRowHovered(false)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          minHeight: 24,
                        }}
                      >
                        <span style={{ color: 'var(--dt-white)', fontWeight: 500 }}>
                          {project.project_name}
                        </span>

                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            minWidth: 24,
                            justifyContent: 'flex-end',
                          }}
                        />
                      </div>
                    ),
                  },
                  {
                    label: 'Project ID',
                    value: (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                        }}
                      >
                        <span style={{ color: 'var(--dt-white)' }}>{project.project_id}</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(project.project_id);
                            showToast('Project ID copied.', 'info');
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--dt-secondary)',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            padding: 2,
                          }}
                          aria-label="Copy Project ID"
                        >
                          <Copy size={14} />
                        </button>
                      </div>
                    ),
                  },
                  {
                    label: 'Description',
                    value: (
                      <div
                        style={{
                          color: 'var(--dt-light)',
                          lineHeight: 1.55,
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word',
                        }}
                      >
                        {project.project_description}
                      </div>
                    ),
                  },
                  {
                    label: 'Local Path',
                    value: project.local_path ? (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          minWidth: 0,
                        }}
                      >
                        <span
                          title={project.local_path}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 7,
                            color: 'var(--dt-white)',
                            fontFamily: 'var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace)',
                            fontSize: 12,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            minWidth: 0,
                          }}
                        >
                          <Folder size={13.5} style={{ color: 'var(--dt-secondary)', flexShrink: 0 }} />
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {project.local_path}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(project.local_path || '');
                            showToast('Local folder path copied.', 'info');
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--dt-secondary)',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            padding: 2,
                            flexShrink: 0,
                          }}
                          aria-label="Copy Local Folder Path"
                        >
                          <Copy size={14} />
                        </button>
                      </div>
                    ) : (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 7,
                          color: 'var(--dt-secondary)',
                        }}
                      >
                        <Folder size={13.5} style={{ flexShrink: 0 }} />
                        <span>Not configured</span>
                      </span>
                    ),
                  },
                  {
                    label: 'Version',
                    value: (
                      <span style={{ color: 'var(--dt-white)' }}>
                        {project.version || '—'}
                      </span>
                    ),
                  },
                  {
                    label: 'Created Date',
                    value: (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          color: 'var(--dt-white)',
                        }}
                      >
                        <Calendar size={14} style={{ color: 'var(--dt-secondary)' }} />
                        <span>{formatProjectDate(project.created_at) || createdOnDate}</span>
                      </span>
                    ),
                  },
                  {
                    label: 'Due Date',
                    value: (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          color: project.due_date ? 'var(--dt-white)' : 'var(--dt-secondary)',
                        }}
                      >
                        <Calendar size={14} style={{ color: 'var(--dt-secondary)' }} />
                        <span>{project.due_date ? formatProjectDate(project.due_date) : 'No due date set'}</span>
                      </span>
                    ),
                  },
                  {
                    label: 'Total Issues',
                    value: (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          color: 'var(--dt-white)',
                        }}
                      >
                        <FileText size={14} style={{ color: 'var(--dt-secondary)' }} />
                        <span>{project.issue_overview.total_issues}</span>
                      </span>
                    ),
                  },
                ].map((row, idx, arr) => (
                  <div
                    key={row.label}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '150px 1fr',
                      borderBottom:
                        idx < arr.length - 1
                          ? '1px solid var(--dt-border-subtle)'
                          : 'none',
                      fontSize: 13,
                      alignItems: 'center',
                    }}
                  >
                    <span
                      style={{
                        color: 'var(--dt-secondary)',
                        padding: '9.5px 14px 9.5px 0',
                        borderRight: '1px solid var(--dt-border-subtle)',
                        height: '100%',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                    >
                      {row.label}
                    </span>
                    <div
                      style={{
                        padding: '9.5px 0 9.5px 14px',
                        wordBreak: 'break-word',
                        minWidth: 0,
                      }}
                    >
                      {row.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Column 2: Unified Codebase Overview (Fixed Equal Height) */}
            <div style={{ minWidth: 0, height: 460, display: 'flex', flexDirection: 'column' }}>
              <ProjectOverviewSection
                project={project}
                overview={overview}
                loading={loadingOverview}
                syncing={syncingOverview}
                onRefresh={() => loadOverview(true)}
                onProjectUpdated={(updated) => {
                  setProject(updated);
                  setEditRepo(updated.github_repo_name || '');
                  setEditLocalPath(updated.local_path || '');
                }}
              />
            </div>
          </div>
        </div>

      {/* TAB 2: ISSUES */}
      <div
        role="tabpanel"
        id="panel-issues"
        aria-labelledby="tab-issues"
        style={{
          display: activeTab === 'issues' ? 'flex' : 'none',
          flexDirection: 'column',
          gap: 16,
        }}
      >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <h2 className="dt-section-heading">Project Issues ({projectIssues.length})</h2>
            <DTButton
              variant="primary"
              size="sm"
              icon={<Plus size={14} />}
              onClick={() => setAddIssueOpen(true)}
            >
              Add Issue
            </DTButton>
          </div>

          <DTTable
            data={projectIssues}
            rowKey={(iss) => iss.issue_id}
            emptyMessage="No issues found."
            onRowClick={(iss) =>
              navigate(`/issues/${iss.issue_id}`, {
                state: {
                  from: location.pathname + location.search,
                  fromLabel: project?.project_name || 'Project',
                  origin: navState?.from || '/projects',
                  originLabel: navState?.fromLabel || 'Projects',
                },
              })
            }
            columns={[
              {
                key: 'issue_id',
                header: 'Issue ID',
                render: (iss) => <span className="dt-mono-id">{iss.issue_id}</span>,
              },
              {
                key: 'title',
                header: 'Title',
                render: (iss) => <span style={{ fontWeight: 500 }}>{iss.title}</span>,
              },
              {
                key: 'type',
                header: 'Type',
                render: (iss) => (
                  <InlineTypePicker
                    issueId={iss.issue_id}
                    type={iss.type}
                    onChange={(newType) => handleIssueTypeChange(iss.issue_id, newType)}
                  />
                ),
              },
              {
                key: 'priority',
                header: 'Priority',
                render: (iss) => (
                  <InlinePriorityPicker
                    issueId={iss.issue_id}
                    priority={iss.priority}
                    onChange={(newPriority) => handleIssuePriorityChange(iss.issue_id, newPriority)}
                  />
                ),
              },
              {
                key: 'status',
                header: 'Status',
                render: (iss) => (
                  <InlineStatusPicker
                    issueId={iss.issue_id}
                    status={iss.status}
                    onChange={(newStatus) => handleIssueStatusChange(iss.issue_id, newStatus)}
                  />
                ),
              },
              {
                key: 'due_date',
                header: 'Due Date',
                render: (iss) => (
                  <span style={{ color: 'var(--dt-secondary)', fontSize: 13 }}>
                    {formatProjectDate(iss.due_date)}
                  </span>
                ),
              },
              {
                key: 'actions',
                header: 'Actions',
                align: 'right',
                render: (iss) => (
                  <button
                    type="button"
                    aria-label={`Edit ${iss.issue_id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingIssue(iss);
                    }}
                    className="dt-btn dt-btn-outline dt-btn-sm"
                    style={{
                      height: 28,
                      padding: '0 10px',
                      borderRadius: 6,
                      fontSize: 12,
                      gap: 6,
                    }}
                  >
                    <Edit3 size={12.5} />
                    <span>Edit</span>
                  </button>
                ),
              },
            ]}
          />
        </div>

      {/* TAB 3: SETTINGS (Unified Single Block + Integrations & Danger Zone) */}
      <div
        role="tabpanel"
        id="panel-settings"
        aria-labelledby="tab-settings"
        style={{
          display: activeTab === 'settings' ? 'flex' : 'none',
          flexDirection: 'column',
          gap: 20,
        }}
      >
          <div
            className="dt-settings-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1.45fr) minmax(320px, 1fr)',
              gap: 20,
              alignItems: 'start',
            }}
          >
            {/* Unified Single Block containing 1. Project Settings, 2. Project Members, 3. Work Priority Section */}
            <div
              className="dt-card"
              style={{
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: 24,
              }}
            >
              {/* 1. Project Settings */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 9999,
                      background: 'var(--dt-chip-bg)',
                      boxShadow: 'var(--dt-chip-shadow)',
                      border: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--dt-white)',
                      flexShrink: 0,
                    }}
                  >
                    <Settings size={17} />
                  </div>
                  <div>
                    <h3
                      style={{
                        margin: 0,
                        fontSize: 16,
                        fontWeight: 600,
                        color: 'var(--dt-white)',
                      }}
                    >
                      Project Settings
                    </h3>
                    <p
                      style={{
                        margin: '2px 0 0 0',
                        fontSize: 12.5,
                        color: 'var(--dt-secondary)',
                      }}
                    >
                      Update project metadata, versioning, and milestone delivery dates.
                    </p>
                  </div>
                </div>

                <form
                  id="project-settings-form"
                  onSubmit={handleSaveProjectSettings}
                  style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
                >
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(0, 1.7fr) minmax(130px, 1fr)',
                      gap: 12,
                    }}
                  >
                    <DTInput
                      label="Project Name"
                      required
                      disabled={savingSettings}
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      leadingIcon={<Folder size={14} />}
                      placeholder="e.g. AI Code Review Assistant"
                    />

                    <DTInput
                      label="Version"
                      disabled={savingSettings}
                      value={editVersion}
                      onChange={(e) => setEditVersion(e.target.value)}
                      placeholder="e.g. v1.0.0"
                      leadingIcon={<Tag size={14} />}
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <label
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: 'var(--dt-white)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <span>Description</span>
                        <span style={{ color: 'var(--dt-red-text)', fontWeight: 600 }}>*</span>
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {editDesc && (
                          <span
                            style={{
                              fontSize: 11,
                              color: 'var(--dt-secondary)',
                              fontFamily: 'var(--dt-font-mono)',
                            }}
                          >
                            {editDesc.split(/\n+/).filter(Boolean).length}{' '}
                            {editDesc.split(/\n+/).filter(Boolean).length === 1
                              ? 'paragraph'
                              : 'paragraphs'}{' '}
                            · {editDesc.trim().split(/\s+/).filter(Boolean).length} words
                          </span>
                        )}
                        {editDesc && (
                          <button
                            type="button"
                            onClick={() => copyToClipboard(editDesc, 'Project Description')}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: 'var(--dt-secondary)',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: 11.5,
                              padding: '2px 4px',
                            }}
                            title="Copy Description"
                          >
                            <Copy size={12} />
                            <span>Copy</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <DTTextarea
                      required
                      autoResize
                      minHeight={120}
                      disabled={savingSettings}
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      placeholder="Describe the purpose, scope, and objectives of this project... (Supports multi-paragraph text)"
                      helperText="Supports multi-paragraph descriptions. Press Enter to create a new paragraph."
                    />
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: 12,
                    }}
                  >
                    <DTInput
                      label="Created Date"
                      type="date"
                      disabled={savingSettings}
                      value={editCreatedAt}
                      onChange={(e) => setEditCreatedAt(e.target.value)}
                      leadingIcon={<Calendar size={14} />}
                    />

                    <DTInput
                      label="Due Date"
                      type="date"
                      disabled={savingSettings}
                      value={editDueDate}
                      onChange={(e) => setEditDueDate(e.target.value)}
                      leadingIcon={<Calendar size={14} />}
                    />
                  </div>

                  <DTInput
                    label="Local Folder Path"
                    placeholder="/path/to/your/project"
                    disabled={savingSettings}
                    value={editLocalPath}
                    onChange={(e) => setEditLocalPath(e.target.value)}
                    leadingIcon={<Folder size={14} />}
                    helperText="Used by the Codebase Overview scanner and local Git status."
                  />
                </form>
              </div>

              {/* Elegant Section Divider */}
              <div
                style={{
                  height: 1,
                  background: 'var(--dt-border-subtle)',
                  width: '100%',
                }}
              />

              {/* End of Single Block: Project Identifier + Unified Save Changes */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 16,
                  flexWrap: 'wrap',
                  paddingTop: 2,
                }}
              >
                <span style={{ fontSize: 12, color: 'var(--dt-secondary)' }}>
                  Project Identifier: <strong className="dt-mono-id">{project.project_id}</strong>
                </span>
                <DTButton
                  type="submit"
                  form="project-settings-form"
                  variant="primary"
                  size="sm"
                  loading={savingSettings}
                  icon={<Check size={14} />}
                >
                  Save Changes
                </DTButton>
              </div>
            </div>

            {/* Right Column: GitHub Integration & Danger Zone */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {/* GitHub Integration Card */}
              <DTCard
                padding="20px 22px"
                title="GitHub Integration"
                subtitle="Connect your GitHub repository to track development activity."
                icon={<IconGitHub size={18} />}
                actions={
                  <DTButton
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      try {
                        const status = await projectsApi.getGithubStatus(project.project_id);
                        setProject((prev) => (prev ? { ...prev, github: status } : prev));
                        showToast('GitHub connection status verified.', 'success');
                      } catch {
                        showToast('Could not refresh GitHub status.', 'error');
                      }
                    }}
                  >
                    Test Connection
                  </DTButton>
                }
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <DTInput
                    label="Repository Name / Identifier"
                    value={editRepo}
                    disabled={savingSettings}
                    onChange={(e) => setEditRepo(e.target.value)}
                    placeholder="e.g. owner/repo, repo-name, or full URL (optional)"
                    helperText="Linked GitHub repository identifier (optional, can differ from local name)."
                    leadingIcon={<IconGitHub size={14} />}
                    trailingElement={
                      editRepo ? (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(editRepo);
                            showToast('Repository name copied.', 'info');
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--dt-secondary)',
                            cursor: 'pointer',
                            display: 'flex',
                            padding: 2,
                          }}
                          aria-label="Copy Repository Name"
                        >
                          <Copy size={13.5} />
                        </button>
                      ) : undefined
                    }
                  />

                  <DTInput
                    label="GitHub Username"
                    value={project.github.gituser_name || 'Not configured'}
                    readOnly
                    helperText="Your GitHub username linked to DevTrace."
                    leadingIcon={<User size={14} />}
                    trailingElement={
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(project.github.gituser_name || '');
                          showToast('GitHub Username copied.', 'info');
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--dt-secondary)',
                          cursor: 'pointer',
                          display: 'flex',
                          padding: 2,
                        }}
                        aria-label="Copy GitHub Username"
                      >
                        <Copy size={13.5} />
                      </button>
                    }
                  />

                  {/* Connection Status Banner matching Soodoh tokens */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      flexWrap: 'wrap',
                      padding: '12px 14px',
                      borderRadius: 'var(--dt-radius-md, 8px)',
                      border: project.github.connected
                        ? '1px solid rgba(34, 197, 94, 0.35)'
                        : '1px solid var(--dt-border-subtle)',
                      background: project.github.connected
                        ? 'rgba(34, 197, 94, 0.07)'
                        : 'var(--dt-bg-subtle)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: '50%',
                          background: project.github.connected
                            ? 'rgba(34, 197, 94, 0.18)'
                            : 'var(--soodoh-elevated-7)',
                          border: project.github.connected
                            ? '1px solid rgba(34, 197, 94, 0.45)'
                            : '1px solid var(--dt-border-default)',
                          color: project.github.connected ? '#22c55e' : 'var(--dt-secondary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {project.github.connected ? (
                          <Check size={15} strokeWidth={2.6} />
                        ) : (
                          <Check size={14} strokeWidth={2} style={{ opacity: 0.5 }} />
                        )}
                      </div>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--dt-white)' }}>
                          {project.github.connected ? 'Connected to GitHub' : 'GitHub Not Connected'}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--dt-secondary)', marginTop: 1 }}>
                          {project.github.connected
                            ? `Synced with ${project.github.gituser_name}/${project.github.github_repo_name}`
                            : 'Configure your GitHub Username and Token in Profile to connect.'}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {project.github.repository_url && (
                        <a
                          href={project.github.repository_url}
                          target="_blank"
                          rel="noreferrer"
                          className="dt-btn dt-btn-outline dt-btn-sm"
                          style={{ textDecoration: 'none' }}
                        >
                          <ExternalLink size={13} />
                          <span>Open Repo</span>
                        </a>
                      )}
                      <DTButton
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          navigate('/profile', {
                            state: {
                              from: location.pathname + location.search,
                              fromLabel: project?.project_name || 'Project',
                            },
                          })
                        }
                      >
                        Manage Account
                      </DTButton>
                    </div>
                  </div>
                </div>
              </DTCard>

              {/* Danger Zone (Owner Only) positioned cleanly in right column */}
              {project.is_owner && (
                <div
                  style={{
                    border: '1px solid rgba(239, 68, 68, 0.28)',
                    borderRadius: 'var(--dt-radius-lg, 12px)',
                    background: 'rgba(239, 68, 68, 0.035)',
                    padding: '16px 20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 14,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 9999,
                        background: 'rgba(239, 68, 68, 0.14)',
                        border: 'none',
                        color: '#ef4444',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Trash2 size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--dt-white)' }}>
                        Danger Zone: Delete Project
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--dt-secondary)', marginTop: 2 }}>
                        Irreversible project removal
                      </div>
                    </div>
                  </div>

                  <p
                    style={{
                      margin: 0,
                      fontSize: 12.5,
                      color: 'var(--dt-secondary)',
                      lineHeight: 1.5,
                    }}
                  >
                    Permanently delete <strong>{project.project_name}</strong> (
                    <code>{project.project_id}</code>) along with all child issues and discussion threads.
                  </p>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 4 }}>
                    <DTButton
                      variant="danger"
                      size="sm"
                      icon={<Trash2 size={14} />}
                      onClick={() => setDeleteConfirmOpen(true)}
                    >
                      Delete Project
                    </DTButton>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

      {/* Add Issue Modal scoped to this project */}
      <CreateIssueModal
        open={addIssueOpen}
        onClose={() => setAddIssueOpen(false)}
        fixedProjectId={project.project_id}
        fixedProjectName={project.project_name}
        onSaved={(newIssue) => {
          setAddIssueOpen(false);
          setProjectIssues((prev) => [
            newIssue,
            ...prev.filter((i) => i.issue_id !== newIssue.issue_id),
          ]);
          showToast(`Issue ${newIssue.issue_id} created.`, 'success');
          loadProject(true);
        }}
      />

      {/* Edit Issue Modal scoped to this project */}
      <CreateIssueModal
        open={Boolean(editingIssue)}
        onClose={() => setEditingIssue(null)}
        initialIssue={editingIssue}
        onSaved={(updated) => {
          setProjectIssues((prev) =>
            prev.map((item) => (item.issue_id === updated.issue_id ? updated : item))
          );
          setEditingIssue(null);
          showToast(`Issue ${updated.issue_id} updated.`, 'success');
          loadProject(true);
        }}
      />

      {/* Delete Project Confirmation Dialog */}
      <ConfirmDialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={handleDeleteProject}
        loading={deletingProject}
        title={`Delete ${project.project_name}?`}
        description={`Are you sure you want to permanently delete project ${project.project_id} ("${project.project_name}")? All issues and comments under this project will be permanently removed.`}
        confirmLabel="Delete Project"
      />

      {/* Edit Project Modal */}
      {project && (
        <DTModal
          open={editProjectOpen}
          onClose={() => setEditProjectOpen(false)}
          title="Edit Project"
          subtitle={`Update details for ${project.project_name} (${project.project_id})`}
          icon={<Edit3 size={18} />}
          maxWidth="560px"
        >
          <form
            onSubmit={handleSaveProjectSettings}
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1.8fr) minmax(130px, 1fr)',
                gap: 12,
              }}
            >
              <DTInput
                label="Project Name"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                leadingIcon={<Folder size={14} />}
                placeholder="e.g. DevTrace Web Platform"
              />

              <DTInput
                label="Version"
                value={editVersion}
                onChange={(e) => setEditVersion(e.target.value)}
                placeholder="e.g. v2.4.0"
                leadingIcon={<Tag size={14} />}
              />
            </div>

            <DTInput
              label="GitHub Repository"
              value={editRepo}
              onChange={(e) => setEditRepo(e.target.value)}
              leadingIcon={<IconGitHub size={14} />}
              placeholder="e.g. owner/repo, repo-name, or full URL (optional)"
              helperText="GitHub repo identifier (optional, can differ from local name)"
            />

            <DTInput
              label="Local Folder Path"
              value={editLocalPath}
              onChange={(e) => setEditLocalPath(e.target.value)}
              leadingIcon={<Folder size={14} />}
              placeholder="/path/to/your/project"
              helperText="Used to scan your codebase overview and local project files."
            />

            <DTTextarea
              label="Description"
              required
              autoResize
              minHeight={110}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              placeholder="Detailed summary of the project goals, tech stack, and scope..."
              helperText="Supports multi-paragraph descriptions. Press Enter to create new paragraphs."
            />

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 12,
              }}
            >
              <DTInput
                label="Created Date"
                type="date"
                value={editCreatedAt}
                onChange={(e) => setEditCreatedAt(e.target.value)}
                leadingIcon={<Calendar size={14} />}
              />

              <DTInput
                label="Due Date"
                type="date"
                value={editDueDate}
                onChange={(e) => setEditDueDate(e.target.value)}
                leadingIcon={<Calendar size={14} />}
              />
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 10,
                marginTop: 8,
                paddingTop: 12,
                borderTop: '1px solid var(--dt-border-subtle)',
              }}
            >
              <DTButton
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditProjectOpen(false)}
                disabled={savingSettings}
              >
                Cancel
              </DTButton>
              <DTButton
                type="submit"
                variant="primary"
                size="sm"
                loading={savingSettings}
              >
                Save Changes
              </DTButton>
            </div>
          </form>
        </DTModal>
      )}
    </div>
  );
};

export default ProjectDetailPage;
