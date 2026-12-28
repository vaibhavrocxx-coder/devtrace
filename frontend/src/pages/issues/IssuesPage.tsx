import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, CircleDot, Plus, Search, X } from 'lucide-react';
import { DTButton } from '../../components/ui/DTButton';
import { DTSelect } from '../../components/ui/DTSelect';
import { DTTable } from '../../components/ui/DTTable';
import { PriorityBadge, StatusBadge } from '../../components/ui/DTBadge';
import {
  InlinePriorityPicker,
  InlineStatusPicker,
} from '../../components/issues/InlineIssuePickers';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/feedback/StateViews';
import { useKeyboardShortcut } from '../../hooks/useKeyboardShortcut';
import {
  issuesApi,
  projectsApi,
  type IssueItem,
  type ProjectSummary,
} from '../../services/api';
import { CreateIssueModal } from './CreateIssueModal';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { registerCacheClearer } from '../../utils/cacheRegistry';

const issuesCache = {
  issues: null as IssueItem[] | null,
  projects: null as ProjectSummary[] | null,
  timestamp: 0,
};

export function clearIssuesCache(): void {
  issuesCache.issues = null;
  issuesCache.projects = null;
  issuesCache.timestamp = 0;
}
registerCacheClearer(clearIssuesCache);

export const IssuesPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  useDocumentTitle('Issues');

  const [issues, setIssues] = useState<IssueItem[]>(() => issuesCache.issues || []);
  const [projects, setProjects] = useState<ProjectSummary[]>(() => issuesCache.projects || []);
  const [loading, setLoading] = useState(!issuesCache.issues);
  const [error, setError] = useState('');

  // Unified Search & Filters (Section 10.2: Status pills removed; single smart filter row)
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');

  const [addModalOpen, setAddModalOpen] = useState(false);

  // Keyboard shortcut 'N' to create a new issue
  useKeyboardShortcut('n', () => setAddModalOpen(true), {
    ignoreInputs: true,
    enabled: !addModalOpen,
  });

  const hasActiveFilters =
    Boolean(search.trim()) ||
    typeFilter !== 'all' ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    projectFilter !== 'all';

  const clearAllFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setStatusFilter('all');
    setPriorityFilter('all');
    setProjectFilter('all');
  };

  const fetchAll = useCallback(async (silent = false) => {
    if (!silent && !issuesCache.issues) {
      setLoading(true);
    }
    setError('');
    try {
      const [issList, projList] = await Promise.all([
        issuesApi.list(),
        issuesCache.projects ? Promise.resolve(issuesCache.projects) : projectsApi.list(),
      ]);
      issuesCache.issues = issList;
      issuesCache.projects = projList;
      issuesCache.timestamp = Date.now();
      setIssues(issList);
      setProjects(projList);
    } catch {
      if (!issuesCache.issues) {
        setError('Unable to load issues. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll(Boolean(issuesCache.issues));
  }, [fetchAll]);

  const filteredIssues = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (issues || []).filter((iss) => {
      if (!iss) return false;
      if (term) {
        const matchTitle = (iss.title || '').toLowerCase().includes(term);
        const matchId = (iss.issue_id || '').toLowerCase().includes(term);
        const matchProj = (iss.project_name || '').toLowerCase().includes(term);
        if (!matchTitle && !matchId && !matchProj) return false;
      }
      if (typeFilter !== 'all' && (iss.type || '').toLowerCase() !== typeFilter.toLowerCase()) return false;
      if (statusFilter !== 'all' && (iss.status || '').toLowerCase() !== statusFilter.toLowerCase()) return false;
      if (priorityFilter !== 'all' && (iss.priority || '').toLowerCase() !== priorityFilter.toLowerCase()) return false;
      if (projectFilter !== 'all' && iss.project_id !== projectFilter) return false;
      return true;
    });
  }, [issues, search, typeFilter, statusFilter, priorityFilter, projectFilter]);

  const handleIssuePriorityChange = useCallback((issueId: string, newPriority: string) => {
    setIssues((prev) => {
      const updated = prev.map((iss) => (iss.issue_id === issueId ? { ...iss, priority: newPriority } : iss));
      issuesCache.issues = updated;
      return updated;
    });
  }, []);

  const handleIssueStatusChange = useCallback((issueId: string, newStatus: string) => {
    setIssues((prev) => {
      const updated = prev.map((iss) => (iss.issue_id === issueId ? { ...iss, status: newStatus } : iss));
      issuesCache.issues = updated;
      return updated;
    });
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header: Issues + Add Issue with breadcrumb navigation */}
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
            <h1 className="dt-page-heading">Issues</h1>
            <p className="dt-page-subtitle">
              Track and manage issues across all your projects.
            </p>
          </div>

          <div className="dt-page-header-actions">
            <DTButton
              variant="primary"
              size="sm"
              icon={<Plus size={15} />}
              onClick={() => setAddModalOpen(true)}
            >
              Add Issue
            </DTButton>
          </div>
        </div>
      </div>

      {/* Unified Smart Filter Bar (Section 10.2) */}
      <div className="dt-issues-filter-bar">
        <div className="dt-issues-filter-controls">
          <div style={{ flex: '1 1 220px', maxWidth: 320 }}>
            <div className="dt-input-wrapper">
              <span className="dt-input-leading">
                <Search size={14} />
              </span>
              <input
                type="search"
                className="dt-native-input"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search issues..."
                aria-label="Search issues"
              />
            </div>
          </div>

          <div style={{ width: 136 }}>
            <DTSelect
              aria-label="Filter by Type"
              value={typeFilter}
              onChange={setTypeFilter}
              options={[
                { value: 'all', label: 'Type: All' },
                { value: 'Task', label: 'Task' },
                { value: 'Bug', label: 'Bug' },
                { value: 'Feature', label: 'Feature' },
                { value: 'Other', label: 'Other / Custom' },
              ]}
            />
          </div>

          <div style={{ width: 146 }}>
            <DTSelect
              aria-label="Filter by Status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: 'all', label: 'Status: All' },
                { value: 'Draft', label: 'Draft' },
                { value: 'In-progress', label: 'In-progress' },
                { value: 'In-review', label: 'In-review' },
                { value: 'Completed', label: 'Completed' },
              ]}
            />
          </div>

          <div style={{ width: 144 }}>
            <DTSelect
              aria-label="Filter by Priority"
              value={priorityFilter}
              onChange={setPriorityFilter}
              options={[
                { value: 'all', label: 'Priority: All' },
                { value: 'High', label: 'High' },
                { value: 'Medium', label: 'Medium' },
                { value: 'Low', label: 'Low' },
              ]}
            />
          </div>

          <div style={{ width: 164 }}>
            <DTSelect
              aria-label="Filter by Project"
              value={projectFilter}
              onChange={setProjectFilter}
              options={[
                { value: 'all', label: 'All Projects' },
                ...(projects || []).map((p) => ({
                  value: p.project_id,
                  label: p.project_name || p.project_id,
                })),
              ]}
            />
          </div>

          {hasActiveFilters && (
            <DTButton
              variant="ghost"
              size="sm"
              icon={<X size={13} />}
              onClick={clearAllFilters}
            >
              Clear
            </DTButton>
          )}
        </div>

        <span
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--dt-secondary)',
            background: 'var(--dt-bg-subtle)',
            border: '1px solid var(--dt-border-subtle)',
            padding: '5px 11px',
            borderRadius: 999,
            whiteSpace: 'nowrap',
          }}
        >
          {filteredIssues.length} {filteredIssues.length === 1 ? 'issue' : 'issues'}
        </span>
      </div>

      {/* Issue List (Columns: ID | Title | Project | Priority | Status | Due Date | [→]) */}
      {loading ? (
        <LoadingState label="Loading issues..." rows={5} variant="table" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchAll()} />
      ) : filteredIssues.length === 0 ? (
        <EmptyState
          title="No issues found."
          description={
            projects.length === 0
              ? 'Create a project first, then add issues to track tasks, bugs, and features.'
              : 'No issues match your current filters, or no issues have been created yet.'
          }
          icon={<CircleDot size={18} />}
          action={
            projects.length > 0 ? (
              <DTButton
                variant="primary"
                size="sm"
                icon={<Plus size={15} />}
                onClick={() => setAddModalOpen(true)}
              >
                Add Issue
              </DTButton>
            ) : (
              <DTButton variant="outline" size="sm" onClick={() => navigate('/projects')}>
                Go to Projects
              </DTButton>
            )
          }
        />
      ) : (
        <DTTable<IssueItem>
          caption="Workspace issues list"
          data={filteredIssues}
          rowKey={(iss) => iss.issue_id}
          onRowClick={(iss) =>
            navigate(`/issues/${iss.issue_id}`, {
              state: {
                from: location.pathname + location.search,
                fromLabel: 'Issues',
                origin: location.pathname + location.search,
                originLabel: 'Issues',
              },
            })
          }
          showRowArrow
          columns={[
            {
              key: 'issue_id',
              header: 'ID',
              render: (iss) => (
                <span className="dt-mono-id" style={{ whiteSpace: 'nowrap' }}>
                  #{iss.issue_id}
                </span>
              ),
            },
            {
              key: 'title',
              header: 'Title',
              render: (iss) => (
                <span
                  style={{
                    fontWeight: 500,
                    display: 'block',
                    maxWidth: 380,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                  title={iss.title}
                >
                  {iss.title}
                </span>
              ),
            },
            {
              key: 'project_name',
              header: 'Project',
              render: (iss) => (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 9999,
                      border: 'none',
                      background: 'var(--dt-chip-bg)',
                      boxShadow: 'var(--dt-chip-shadow)',
                      color: 'var(--dt-white)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 11,
                      fontWeight: 600,
                      flexShrink: 0,
                    }}
                  >
                    {iss.project_name.charAt(0).toUpperCase()}
                  </span>
                  <span>{iss.project_name}</span>
                </div>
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
                <span
                  style={{
                    color: 'var(--dt-secondary)',
                    fontSize: 13,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {iss.due_date}
                </span>
              ),
            },
          ]}
        />
      )}

      <CreateIssueModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        projects={projects}
        onSaved={(created) => {
          setAddModalOpen(false);
          setIssues((prev) => [created, ...prev.filter((i) => i.issue_id !== created.issue_id)]);
          issuesCache.issues = [
            created,
            ...(issuesCache.issues || []).filter((i) => i.issue_id !== created.issue_id),
          ];
          navigate(`/issues/${created.issue_id}`, {
            state: {
              from: location.pathname + location.search,
              fromLabel: 'Issues',
              origin: location.pathname + location.search,
              originLabel: 'Issues',
            },
          });
        }}
      />
    </div>
  );
};
