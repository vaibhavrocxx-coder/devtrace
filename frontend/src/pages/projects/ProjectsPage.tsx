import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  FileText,
  FolderKanban,
  Plus,
  Search,
  Star,
  X,
} from 'lucide-react';
import { DTButton } from '../../components/ui/DTButton';
import { DTCard } from '../../components/ui/DTCard';
import { DTBadge, StatusBadge } from '../../components/ui/DTBadge';
import { DTSelect } from '../../components/ui/DTSelect';
import { IconGitHub } from '../../components/ui/DTIcons';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/feedback/StateViews';
import { useToast } from '../../components/feedback/ToastContext';
import { useKeyboardShortcut } from '../../hooks/useKeyboardShortcut';
import {
  projectsApi,
  type ProjectSummary,
} from '../../services/api';
import { CreateProjectModal } from './CreateProjectModal';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { registerCacheClearer } from '../../utils/cacheRegistry';

const projectsCache = {
  data: null as ProjectSummary[] | null,
  timestamp: 0,
};

export function clearProjectsCache(): void {
  projectsCache.data = null;
  projectsCache.timestamp = 0;
}
registerCacheClearer(clearProjectsCache);

export const ProjectsPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  useDocumentTitle('Projects');

  const [projects, setProjects] = useState<ProjectSummary[]>(() => projectsCache.data || []);
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recent');
  const [loading, setLoading] = useState(!projectsCache.data);
  const [error, setError] = useState('');
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // Keyboard shortcut 'P' to create a new project
  useKeyboardShortcut('p', () => setCreateModalOpen(true), {
    ignoreInputs: true,
    enabled: !createModalOpen,
  });

  const fetchProjects = useCallback(async (query?: string, silent = false) => {
    if (!silent && !projectsCache.data) {
      setLoading(true);
    }
    setError('');
    try {
      const projList = await projectsApi.list(query);
      projectsCache.data = projList;
      projectsCache.timestamp = Date.now();
      setProjects(projList);
    } catch {
      if (!projectsCache.data) {
        setError('Unable to load projects. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const qParam = searchParams.get('q') || '';
    setSearch(qParam);
    fetchProjects(qParam, Boolean(projectsCache.data));
  }, [searchParams, fetchProjects]);

  const filteredProjects = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = (projects || []).filter((p) => {
      if (!p) return false;
      if (term) {
        const matchName = (p.project_name || '').toLowerCase().includes(term);
        const matchDesc = (p.project_description || '').toLowerCase().includes(term);
        const matchId = (p.project_id || '').toLowerCase().includes(term);
        const matchRepo = (p.github_repo_name || '').toLowerCase().includes(term);
        if (!matchName && !matchDesc && !matchId && !matchRepo) return false;
      }
      if (statusFilter === 'all') return true;
      const statusText = (p.status || '').trim().toLowerCase();
      return statusText === statusFilter.toLowerCase();
    });
    if (sortBy === 'name') {
      return [...list].sort((a, b) => (a.project_name || '').localeCompare(b.project_name || ''));
    }
    if (sortBy === 'issues') {
      return [...list].sort((a, b) => (b.issue_count ?? 0) - (a.issue_count ?? 0));
    }
    return list;
  }, [projects, search, statusFilter, sortBy]);

  const formatShortDate = (raw: string | undefined | null): string => {
    if (!raw) return '';
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw.trim());
    if (match) {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const year = match[1];
      const monthIdx = parseInt(match[2], 10) - 1;
      const day = match[3];
      if (monthIdx >= 0 && monthIdx < 12) {
        return `${day} ${months[monthIdx]} ${year}`;
      }
    }
    return raw;
  };

  const renderProjectCard = (project: ProjectSummary) => (
    <DTCard
      key={project.project_id}
      clickable
      onClick={() =>
        navigate(`/projects/${project.project_id}`, {
          state: {
            from: location.pathname + location.search,
            fromLabel: 'Projects',
          },
        })
      }
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 16,
      }}
    >
      {/* Card Top: Icon + Project Name + Description + Hover Arrow Affordance */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 13,
            minWidth: 0,
            flex: 1,
          }}
        >
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 600,
              fontSize: 14,
              flexShrink: 0,
              background: 'var(--dt-chip-bg)',
              border: 'none',
              boxShadow: 'var(--dt-chip-shadow)',
              color: 'var(--dt-white)',
            }}
          >
            {(project.project_name || 'P').charAt(0).toUpperCase()}
          </div>

          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <h3
                style={{
                  margin: 0,
                  fontSize: 15,
                  fontWeight: 600,
                  color: 'var(--dt-white)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {project.project_name || 'Untitled Project'}
              </h3>
            </div>
            <p
              style={{
                margin: '4px 0 0 0',
                fontSize: 12.5,
                color: 'var(--dt-secondary)',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                lineHeight: 1.45,
                minHeight: 36,
              }}
            >
              {project.project_description}
            </p>
          </div>
        </div>

        <span className="dt-card-arrow-hint" aria-hidden="true" style={{ marginTop: 4 }}>
          <ArrowRight size={15} />
        </span>
      </div>

      {/* Card Middle: Project ID & Version pills on Left + Status Badge on Right */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <DTBadge variant="muted">
            <span className="dt-mono-id">{project.project_id}</span>
          </DTBadge>
          {project.version && (
            <DTBadge variant="muted">
              <span className="dt-mono-id">{project.version}</span>
            </DTBadge>
          )}
          {project.created_at && (
            <span
              title={`Created: ${formatShortDate(project.created_at)}`}
              style={{ fontSize: 11.5, color: 'var(--dt-secondary)', display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              Created {formatShortDate(project.created_at)}
            </span>
          )}
        </div>

        <StatusBadge status={project.status || 'Draft'} />
      </div>

      {/* Card Footer: Issue Count & Due / GitHub */}
      <div
        style={{
          borderTop: '1px solid var(--dt-border-subtle)',
          paddingTop: 12,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          fontSize: 12.5,
          color: 'var(--dt-secondary)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <FileText size={14} />
            <strong style={{ color: 'var(--dt-white)' }}>{project.issue_count ?? 0}</strong>{' '}
            {(project.issue_count ?? 0) === 1 ? 'Issue' : 'Issues'}
          </span>

          {project.due_date && (
            <span
              title={`Due date: ${formatShortDate(project.due_date)}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                color: 'var(--dt-light)',
                fontSize: 12,
              }}
            >
              <Calendar size={13} style={{ color: 'var(--dt-secondary)' }} />
              <span>Due {formatShortDate(project.due_date)}</span>
            </span>
          )}
        </div>

        {project.github_repo_name ? (
          <span
            title={project.github_repo_name}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              color: project.github_connected ? 'var(--dt-light)' : 'var(--dt-secondary)',
              maxWidth: 180,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            <IconGitHub size={14} />
            <span>{project.github_repo_name}</span>
          </span>
        ) : null}
      </div>
    </DTCard>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header: Projects + Create Project with breadcrumb navigation */}
      <div className="dt-page-header-container">
        <button
          type="button"
          onClick={() => {
            const state = location.state as { from?: string } | null;
            if (
              state?.from &&
              state.from !== location.pathname + location.search &&
              state.from !== location.pathname
            ) {
              navigate(state.from);
            } else {
              navigate('/dashboard');
            }
          }}
          className="dt-back-nav-link"
        >
          <ArrowLeft size={13} />
          <span>
            {(location.state as { fromLabel?: string } | null)?.fromLabel
              ? `Back to ${(location.state as { fromLabel?: string }).fromLabel}`
              : 'Back to Dashboard'}
          </span>
        </button>

        <div className="dt-page-header">
          <div className="dt-page-header-title-group">
            <h1 className="dt-page-heading">Projects</h1>
            <p className="dt-page-subtitle">
              Manage your projects, track progress, and keep everything organized.
            </p>
          </div>

          <div className="dt-page-header-actions">
            <DTButton
              variant="primary"
              size="sm"
              icon={<Plus size={15} />}
              onClick={() => setCreateModalOpen(true)}
            >
              Create Project
            </DTButton>
          </div>
        </div>
      </div>

      {/* Search & Filter Toolbar (Single Row + Live Count) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            flex: 1,
          }}
        >
          <div style={{ flex: 1, minWidth: 220, maxWidth: 380 }}>
            <div className="dt-input-wrapper">
              <span className="dt-input-leading">
                <Search size={14} />
              </span>
              <input
                type="search"
                className="dt-native-input"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search projects..."
                aria-label="Search projects"
              />
            </div>
          </div>

          <div style={{ width: 146 }}>
            <DTSelect
              aria-label="Filter by Status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: 'all', label: 'All Status' },
                { value: 'In Progress', label: 'In Progress' },
                { value: 'Open', label: 'Open' },
                { value: 'Resolved', label: 'Resolved' },
              ]}
            />
          </div>

          <div style={{ width: 158 }}>
            <DTSelect
              aria-label="Sort Projects"
              value={sortBy}
              onChange={setSortBy}
              options={[
                { value: 'recent', label: 'Sort: Recent' },
                { value: 'name', label: 'Sort: Name' },
                { value: 'issues', label: 'Sort: Issues' },
              ]}
            />
          </div>
        </div>

        <span
          style={{
            height: 34,
            display: 'inline-flex',
            alignItems: 'center',
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--dt-secondary)',
            background: 'var(--dt-bg-subtle)',
            border: '1px solid var(--dt-border-subtle)',
            padding: '0 12px',
            borderRadius: 999,
            whiteSpace: 'nowrap',
          }}
        >
          {filteredProjects.length}{' '}
          {filteredProjects.length === 1 ? 'project' : 'projects'}
        </span>
      </div>

      {/* Project List */}
      {loading ? (
        <LoadingState label="Loading projects..." rows={3} variant="cards" />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => fetchProjects(search)}
        />
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          title="No projects yet."
          description="Create your first project to start tracking development work and issues."
          icon={<FolderKanban size={18} />}
          action={
            <DTButton
              variant="primary"
              size="sm"
              icon={<Plus size={15} />}
              onClick={() => setCreateModalOpen(true)}
            >
              Create Project
            </DTButton>
          }
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))',
            gap: 16,
          }}
        >
          {filteredProjects.map(renderProjectCard)}
        </div>
      )}

      <CreateProjectModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreated={(created) => {
          setCreateModalOpen(false);
          navigate(`/projects/${created.project_id}`, {
            state: {
              from: location.pathname + location.search,
              fromLabel: 'Projects',
            },
          });
        }}
      />
    </div>
  );
};
