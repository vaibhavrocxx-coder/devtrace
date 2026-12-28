import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  CircleDot,
  Clock,
  FileText,
  Folder,
  FolderKanban,
  Plus,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { DTCard } from '../../components/ui/DTCard';
import { DTButton } from '../../components/ui/DTButton';
import {
  DTBadge,
  StatusBadge,
  StatusIconDraft,
  StatusIconInProgress,
  StatusIconInReview,
  StatusIconCompleted,
} from '../../components/ui/DTBadge';
import {
  InlinePriorityPicker,
  InlineStatusPicker,
} from '../../components/issues/InlineIssuePickers';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/feedback/StateViews';
import { dashboardApi, type DashboardData } from '../../services/api';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { registerCacheClearer } from '../../utils/cacheRegistry';
import { CreateProjectModal } from '../projects/CreateProjectModal';

const AnimatedCount: React.FC<{ value: number }> = ({ value }) => {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (value <= 0) {
      setDisplay(0);
      return;
    }
    let startTime: number | null = null;
    let rafId: number;
    const duration = 560;

    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * value));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value]);

  return <>{display}</>;
};

let dashboardMemoryCache: { data: DashboardData; timestamp: number } | null = null;

export function clearDashboardCache(): void {
  dashboardMemoryCache = null;
}
registerCacheClearer(clearDashboardCache);

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const deadlinesRef = useRef<HTMLDivElement>(null);

  useDocumentTitle('Dashboard');

  const [data, setData] = useState<DashboardData | null>(() => dashboardMemoryCache?.data || null);
  const [loading, setLoading] = useState(!dashboardMemoryCache);
  const [error, setError] = useState('');
  const [hoveredStatusIndex, setHoveredStatusIndex] = useState<number | null>(null);
  const [createProjectModalOpen, setCreateProjectModalOpen] = useState(false);

  const loadDashboard = useCallback(async (silent = false) => {
    if (!silent && !dashboardMemoryCache) {
      setLoading(true);
    }
    setError('');
    try {
      const res = await dashboardApi.getDashboard();
      dashboardMemoryCache = { data: res, timestamp: Date.now() };
      setData(res);
    } catch {
      if (!dashboardMemoryCache) {
        setError('Unable to load dashboard data.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(Boolean(dashboardMemoryCache));
  }, [loadDashboard]);

  const handleIssuePriorityChange = useCallback((issueId: string, newPriority: string) => {
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        recent_issues: (prev.recent_issues || []).map((iss) =>
          iss.issue_id === issueId ? { ...iss, priority: newPriority } : iss
        ),
      };
    });
  }, []);

  const handleIssueStatusChange = useCallback((issueId: string, newStatus: string) => {
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        recent_issues: (prev.recent_issues || []).map((iss) =>
          iss.issue_id === issueId ? { ...iss, status: newStatus } : iss
        ),
      };
    });
    dashboardApi
      .getDashboard()
      .then((res) => setData(res))
      .catch(() => {});
  }, []);

  const todayFormatted = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  const displayName = user?.name?.trim() || user?.user_id || 'Developer';

  const draftCount = (data?.issue_status?.Draft || 0) + (data?.issue_status?.Open || 0);
  const inProgressCount =
    (data?.issue_status?.['In-progress'] || 0) + (data?.issue_status?.['In Progress'] || 0);
  const inReviewCount =
    (data?.issue_status?.['In-review'] || 0) + (data?.issue_status?.['In Review'] || 0);
  const completedCount =
    (data?.issue_status?.Completed || 0) +
    (data?.issue_status?.Resolved || 0) +
    (data?.issue_status?.Closed || 0);

  const statusSummary = useMemo(
    () => [
      {
        label: 'Draft',
        count: draftCount,
        shade: '#94A3B8',
        icon: <StatusIconDraft size={14} />,
      },
      {
        label: 'In-progress',
        count: inProgressCount,
        shade: '#F97316',
        icon: <StatusIconInProgress size={14} />,
      },
      {
        label: 'In-review',
        count: inReviewCount,
        shade: '#3B82F6',
        icon: <StatusIconInReview size={14} />,
      },
      {
        label: 'Completed',
        count: completedCount,
        shade: '#22C55E',
        icon: <StatusIconCompleted size={14} />,
      },
    ],
    [draftCount, inProgressCount, inReviewCount, completedCount]
  );

  const totalIssuesCount =
    data?.total_issues ?? statusSummary.reduce((acc, s) => acc + s.count, 0);
  const totalProjectsCount = data?.total_projects ?? data?.recent_projects?.length ?? 0;

  // Largest Remainder Method (Hare-Niemeyer) guaranteeing exact 100% total
  const statusPercentages = useMemo(() => {
    if (totalIssuesCount <= 0) return [0, 0, 0, 0];
    const rawPcts = statusSummary.map((s) => (s.count / totalIssuesCount) * 100);
    const floors = rawPcts.map((p) => Math.floor(p));
    const remainder = 100 - floors.reduce((a, b) => a + b, 0);

    const fractions = rawPcts
      .map((p, idx) => ({ fraction: p - floors[idx], idx }))
      .sort((a, b) => b.fraction - a.fraction);

    const result = [...floors];
    for (let i = 0; i < remainder; i++) {
      result[fractions[i % fractions.length].idx] += 1;
    }
    return result;
  }, [statusSummary, totalIssuesCount]);

  // SVG Donut slices with precise gaps and dash offsets
  const donutSlices = useMemo(() => {
    const radius = 48;
    const circumference = 2 * Math.PI * radius; // ~301.59
    const activeCount = statusSummary.filter((s) => s.count > 0).length;
    const gap = activeCount > 1 ? 3.5 : 0;

    let accumulatedOffset = 0;
    return statusSummary.map((item, idx) => {
      if (totalIssuesCount <= 0 || item.count <= 0) {
        return {
          ...item,
          index: idx,
          strokeDasharray: '0 999',
          strokeDashoffset: 0,
          hasValue: false,
        };
      }
      const sliceLength = (item.count / totalIssuesCount) * circumference;
      const visibleLength = Math.max(0, sliceLength - gap);
      const dashArray = `${visibleLength} ${circumference - visibleLength}`;
      const offset = -accumulatedOffset;
      accumulatedOffset += sliceLength;

      return {
        ...item,
        index: idx,
        strokeDasharray: dashArray,
        strokeDashoffset: offset,
        hasValue: true,
      };
    });
  }, [statusSummary, totalIssuesCount]);

  if (loading) {
    return <LoadingState label="Loading DevTrace dashboard..." variant="dashboard" />;
  }

  if (error || !data) {
    return (
      <ErrorState
        message={error || 'Unable to load dashboard.'}
        onRetry={loadDashboard}
      />
    );
  }

  const topStats = [
    {
      label: 'Total Projects',
      value: totalProjectsCount,
      icon: <Folder size={20} />,
      tint: {
        background: 'var(--soodoh-elevated-7)',
        border: '1px solid var(--dt-border-default)',
        color: 'var(--dt-secondary)',
      },
      onClick: () => navigate('/projects'),
    },
    {
      label: 'Total Issues',
      value: totalIssuesCount,
      icon: <CircleDot size={20} />,
      tint: {
        background: 'var(--soodoh-elevated-7)',
        border: '1px solid var(--dt-border-default)',
        color: 'var(--dt-secondary)',
      },
      onClick: () => navigate('/issues'),
    },
    {
      label: 'In Progress',
      value: inProgressCount,
      icon: <TrendingUp size={20} />,
      tint: {
        background: 'var(--soodoh-elevated-7)',
        border: '1px solid var(--dt-border-default)',
        color: 'var(--dt-secondary)',
      },
      onClick: () => navigate('/issues'),
    },
    {
      label: 'Completed',
      value: completedCount,
      icon: <CheckCircle2 size={20} />,
      tint: {
        background: 'var(--soodoh-elevated-7)',
        border: '1px solid var(--dt-border-default)',
        color: 'var(--dt-secondary)',
      },
      onClick: () => navigate('/issues'),
    },
  ];

  const formatShortDate = (isoStr: string, includeYear = true) => {
    try {
      const dt = new Date(`${isoStr}T00:00:00`);
      if (Number.isNaN(dt.getTime())) return isoStr;
      return dt.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        ...(includeYear ? { year: 'numeric' } : {}),
      });
    } catch {
      return isoStr;
    }
  };

  const getProjectIconStyle = (_status?: string): React.CSSProperties => {
    return {
      background: 'var(--dt-chip-bg)',
      border: 'none',
      boxShadow: 'var(--dt-chip-shadow)',
      color: 'var(--dt-white)',
    };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Header: Dashboard + Date Chip + Quick Add Issue */}
      <div className="dt-page-header">
        <div>
          <h1 className="dt-page-heading">Dashboard</h1>
          <p className="dt-page-subtitle">
            Welcome back, {displayName}! Let&apos;s build something solid today.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() =>
              deadlinesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '0 13px',
              height: 34,
              borderRadius: 9,
              border: '1px solid var(--dt-border-subtle)',
              background: 'var(--dt-bg-card)',
              boxShadow: '0 1px 2px rgba(0, 0, 0, 0.025)',
              fontSize: 12.5,
              fontWeight: 500,
              color: 'var(--dt-light)',
              cursor: 'pointer',
              fontFamily: 'var(--dt-font-sans)',
            }}
          >
            <Calendar size={14} />
            <span>{todayFormatted}</span>
          </button>

          <DTButton
            variant="primary"
            size="sm"
            icon={<Plus size={14} />}
            onClick={() => setCreateProjectModalOpen(true)}
          >
            Add Project
          </DTButton>
        </div>
      </div>

      {/* TOP 4 STAT CARDS ROW (Fixed 4-col grid, Crisp Borders) */}
      <div className="dt-dash-stats-grid">
        {topStats.map((stat) => (
          <div
            key={stat.label}
            onClick={stat.onClick}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                stat.onClick();
              }
            }}
            className="dt-card dt-card-clickable"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
              padding: '14px 18px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 15 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  ...stat.tint,
                }}
              >
                {stat.icon}
              </div>
              <div>
                <div
                  style={{
                    fontSize: 28,
                    fontWeight: 700,
                    color: 'var(--dt-white)',
                    lineHeight: 1.1,
                    letterSpacing: '-0.025em',
                  }}
                >
                  <AnimatedCount value={stat.value} />
                </div>
                <div
                  style={{
                    fontSize: 12.5,
                    fontWeight: 500,
                    color: 'var(--dt-secondary)',
                    marginTop: 4,
                  }}
                >
                  {stat.label}
                </div>
              </div>
            </div>
            <span className="dt-card-arrow-hint" aria-hidden="true">
              <ArrowUpRight size={16} />
            </span>
          </div>
        ))}
      </div>

      {/* Row 2: RECENT PROJECTS & UPCOMING DEADLINES */}
      <div ref={deadlinesRef} className="dt-dash-mid-grid">
        {/* RECENT PROJECTS */}
        <DTCard
          title="Recent Projects"
          headerDivider
          style={{ display: 'flex', flexDirection: 'column' }}
          actions={
            <button
              type="button"
              className="dt-text-link"
              onClick={() => navigate('/projects')}
            >
              <span>All projects</span>
              <ArrowUpRight size={13} />
            </button>
          }
        >
          {data.recent_projects.length === 0 ? (
            <EmptyState
              title="No projects yet."
              description="Create your first software project to track work items."
              icon={<FolderKanban size={18} />}
              action={
                <DTButton
                  variant="primary"
                  size="sm"
                  icon={<Plus size={14} />}
                  onClick={() => setCreateProjectModalOpen(true)}
                >
                  Create Project
                </DTButton>
              }
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {(data.recent_projects || []).slice(0, 4).map((proj, idx, arr) => (
                <div
                  key={proj.project_id}
                  onClick={() =>
                    navigate(`/projects/${proj.project_id}`, {
                      state: { from: '/dashboard', fromLabel: 'Dashboard' },
                    })
                  }
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigate(`/projects/${proj.project_id}`, {
                        state: { from: '/dashboard', fromLabel: 'Dashboard' },
                      });
                    }
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 14,
                    padding: '9px 8px',
                    borderRadius: 'var(--dt-radius-sm)',
                    borderBottom:
                      idx < arr.length - 1
                        ? '1px solid var(--dt-border-subtle)'
                        : 'none',
                    cursor: 'pointer',
                    transition: 'background-color 0.14s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--dt-bg-hover)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 9999,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 600,
                        fontSize: 13,
                        flexShrink: 0,
                        ...getProjectIconStyle(proj.status),
                      }}
                    >
                      {proj.project_name.charAt(0).toUpperCase()}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: 13.5,
                          color: 'var(--dt-white)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {proj.project_name}
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          color: 'var(--dt-secondary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          marginTop: 2,
                        }}
                      >
                        {proj.project_description}
                      </div>
                    </div>
                  </div>

                  <div style={{ flexShrink: 0 }}>
                    <StatusBadge status={proj.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </DTCard>

        {/* UPCOMING DEADLINES */}
        <DTCard
          title="Upcoming Deadlines"
          headerDivider
          style={{ display: 'flex', flexDirection: 'column' }}
          actions={
            <button
              type="button"
              className="dt-text-link"
              onClick={() => navigate('/issues')}
            >
              <span>All issues</span>
              <ArrowUpRight size={13} />
            </button>
          }
        >
          {data.upcoming_deadlines.length === 0 ? (
            <EmptyState
              title="No upcoming deadlines"
              description="Open or in-progress issues with upcoming due dates will appear here."
              icon={<Clock size={18} />}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {(data.upcoming_deadlines || []).slice(0, 4).map((item, idx, arr) => {
                const daysText =
                  item.days_remaining < 0
                    ? `${Math.abs(item.days_remaining)}d overdue`
                    : item.days_remaining === 0
                      ? 'Today'
                      : `${item.days_remaining} ${item.days_remaining === 1 ? 'day' : 'days'}`;
                return (
                  <div
                    key={item.issue_id}
                    onClick={() =>
                      navigate(`/issues/${item.issue_id}`, {
                        state: {
                          from: '/dashboard',
                          fromLabel: 'Dashboard',
                          origin: '/dashboard',
                          originLabel: 'Dashboard',
                        },
                      })
                    }
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigate(`/issues/${item.issue_id}`, {
                          state: {
                            from: '/dashboard',
                            fromLabel: 'Dashboard',
                            origin: '/dashboard',
                            originLabel: 'Dashboard',
                          },
                        });
                      }
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 14,
                      padding: '9px 8px',
                      borderRadius: 'var(--dt-radius-sm)',
                      borderBottom:
                        idx < arr.length - 1
                          ? '1px solid var(--dt-border-subtle)'
                          : 'none',
                      cursor: 'pointer',
                      transition: 'background-color 0.14s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'var(--dt-bg-hover)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 9999,
                          border: 'none',
                          background: 'var(--dt-chip-bg)',
                          boxShadow: 'var(--dt-chip-shadow)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'var(--dt-light)',
                          flexShrink: 0,
                        }}
                      >
                        <FileText size={15} />
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div
                          style={{
                            fontSize: 13.5,
                            fontWeight: 600,
                            color: 'var(--dt-white)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          #{item.issue_id}
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            color: 'var(--dt-secondary)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            marginTop: 2,
                          }}
                        >
                          {item.title}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                      <span style={{ fontSize: 12, color: 'var(--dt-secondary)', whiteSpace: 'nowrap' }}>
                        {formatShortDate(item.due_date, true)}
                      </span>
                      <DTBadge
                        variant={
                          item.days_remaining <= 2
                            ? 'red'
                            : item.days_remaining <= 5
                              ? 'amber'
                              : 'blue'
                        }
                      >
                        {daysText}
                      </DTBadge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </DTCard>
      </div>

      {/* Row 3: RECENT ISSUES & ISSUE STATUS */}
      <div className="dt-dash-bottom-grid">
        {/* RECENT ISSUES */}
        <DTCard
          title="Recent Issues"
          headerDivider
          style={{ display: 'flex', flexDirection: 'column' }}
          actions={
            <button
              type="button"
              className="dt-text-link"
              onClick={() => navigate('/issues')}
            >
              <span>All issues</span>
              <ArrowUpRight size={13} />
            </button>
          }
        >
          {data.recent_issues.length === 0 ? (
            <EmptyState
              title="No issues found."
              description="Recently created issues across your workspace will appear here."
              icon={<CircleDot size={18} />}
            />
          ) : (
            <div
              style={{
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* Static Header Table — zero scroll bleed-through behind labels */}
              <table
                className="dt-table"
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  tableLayout: 'fixed',
                  paddingRight: 6,
                }}
              >
                <colgroup>
                  <col style={{ width: '16%' }} />
                  <col style={{ width: '21%' }} />
                  <col style={{ width: '24%' }} />
                  <col style={{ width: '14%' }} />
                  <col style={{ width: '16%' }} />
                  <col style={{ width: '9%' }} />
                </colgroup>
                <thead>
                  <tr>
                    <th style={{ padding: '7px 8px', background: 'transparent', border: 'none', borderBottom: '1px solid var(--dt-border-subtle)' }}>ID</th>
                    <th style={{ padding: '7px 8px', background: 'transparent', border: 'none', borderBottom: '1px solid var(--dt-border-subtle)' }}>Title</th>
                    <th style={{ padding: '7px 8px', background: 'transparent', border: 'none', borderBottom: '1px solid var(--dt-border-subtle)' }}>Project</th>
                    <th style={{ padding: '7px 8px', background: 'transparent', border: 'none', borderBottom: '1px solid var(--dt-border-subtle)' }}>Priority</th>
                    <th style={{ padding: '7px 8px', background: 'transparent', border: 'none', borderBottom: '1px solid var(--dt-border-subtle)' }}>Status</th>
                    <th style={{ padding: '7px 8px', textAlign: 'right', background: 'transparent', border: 'none', borderBottom: '1px solid var(--dt-border-subtle)' }}>Due</th>
                  </tr>
                </thead>
              </table>

              {/* Scrollable Rows Body (shows 3 rows upfront, clips cleanly at header edge) */}
              <div
                style={{
                  width: '100%',
                  maxHeight: 132,
                  overflowY: 'auto',
                  overflowX: 'hidden',
                  paddingRight: 2,
                }}
              >
                <table
                  className="dt-table"
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    tableLayout: 'fixed',
                  }}
                >
                  <colgroup>
                    <col style={{ width: '16%' }} />
                    <col style={{ width: '21%' }} />
                    <col style={{ width: '24%' }} />
                    <col style={{ width: '14%' }} />
                    <col style={{ width: '16%' }} />
                    <col style={{ width: '9%' }} />
                  </colgroup>
                  <tbody>
                  {(data.recent_issues || []).map((iss) => {
                    return (
                      <tr
                        key={iss.issue_id}
                        className="dt-row-clickable"
                        onClick={() =>
                          navigate(`/issues/${iss.issue_id}`, {
                            state: {
                              from: '/dashboard',
                              fromLabel: 'Dashboard',
                              origin: '/dashboard',
                              originLabel: 'Dashboard',
                            },
                          })
                        }
                      >
                        <td
                          style={{
                            padding: '9px 8px',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          <span
                            className="dt-mono-id"
                            style={{ color: 'var(--dt-secondary)', fontSize: 12 }}
                          >
                            #{iss.issue_id}
                          </span>
                        </td>
                        <td
                          style={{
                            padding: '9px 8px',
                            fontWeight: 500,
                            color: 'var(--dt-white)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {iss.title}
                        </td>
                        <td
                          style={{
                            padding: '9px 8px',
                            color: 'var(--dt-secondary)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {iss.project_name}
                        </td>
                        <td style={{ padding: '9px 8px', whiteSpace: 'nowrap' }}>
                          <InlinePriorityPicker
                            issueId={iss.issue_id}
                            priority={iss.priority}
                            onChange={(newPriority) => handleIssuePriorityChange(iss.issue_id, newPriority)}
                          />
                        </td>
                        <td style={{ padding: '9px 8px', whiteSpace: 'nowrap' }}>
                          <InlineStatusPicker
                            issueId={iss.issue_id}
                            status={iss.status}
                            onChange={(newStatus) => handleIssueStatusChange(iss.issue_id, newStatus)}
                          />
                        </td>
                        <td
                          style={{
                            padding: '9px 8px',
                            color: 'var(--dt-secondary)',
                            fontSize: 12,
                            whiteSpace: 'nowrap',
                            textAlign: 'right',
                          }}
                        >
                          {formatShortDate(iss.due_date, false)}
                        </td>
                      </tr>
                    );
                  })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </DTCard>

        {/* ISSUE STATUS (Anti-Aliased SVG Donut Ring + Tabular Aligned Legend) */}
        <DTCard
          title="Issue Status"
          headerDivider
          style={{ display: 'flex', flexDirection: 'column' }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              padding: '6px 2px',
              margin: 'auto 0',
            }}
          >
            {/* Interactive SVG Donut Ring */}
            <div
              style={{
                width: 124,
                height: 124,
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <svg
                width="124"
                height="124"
                viewBox="0 0 130 130"
                style={{
                  display: 'block',
                  transform: 'rotate(-90deg)',
                  overflow: 'visible',
                }}
              >
                {/* Background Ring */}
                <circle
                  cx="65"
                  cy="65"
                  r="48"
                  fill="none"
                  stroke="var(--dt-border-subtle)"
                  strokeWidth="13"
                  strokeDasharray={totalIssuesCount === 0 ? '4 4' : undefined}
                />

                {/* Interactive Status Slices */}
                {donutSlices.map((slice) => {
                  if (!slice.hasValue) return null;
                  const isHovered = hoveredStatusIndex === slice.index;
                  const isDimmed = hoveredStatusIndex !== null && !isHovered;

                  return (
                    <circle
                      key={slice.label}
                      cx="65"
                      cy="65"
                      r="48"
                      fill="none"
                      stroke={slice.shade}
                      strokeWidth={isHovered ? 15.5 : 13}
                      strokeDasharray={slice.strokeDasharray}
                      strokeDashoffset={slice.strokeDashoffset}
                      strokeLinecap="butt"
                      opacity={isDimmed ? 0.35 : 1}
                      style={{
                        cursor: 'pointer',
                        transition:
                          'stroke-width 0.22s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease',
                      }}
                      onMouseEnter={() => setHoveredStatusIndex(slice.index)}
                      onMouseLeave={() => setHoveredStatusIndex(null)}
                      onClick={() => navigate('/issues')}
                    />
                  );
                })}
              </svg>

              {/* Centered Dynamic Data Callout */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                  textAlign: 'center',
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--dt-font-mono)',
                    fontSize: 22,
                    fontWeight: 700,
                    color: 'var(--dt-white)',
                    lineHeight: 1.1,
                    letterSpacing: '-0.02em',
                    transition: 'transform 0.2s ease',
                  }}
                >
                  {hoveredStatusIndex !== null ? (
                    statusSummary[hoveredStatusIndex].count
                  ) : (
                    <AnimatedCount value={totalIssuesCount} />
                  )}
                </span>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 500,
                    color:
                      hoveredStatusIndex !== null
                        ? statusSummary[hoveredStatusIndex].shade
                        : 'var(--dt-secondary)',
                    marginTop: 2,
                    lineHeight: 1.2,
                    maxWidth: 78,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    transition: 'color 0.2s ease',
                  }}
                >
                  {hoveredStatusIndex !== null
                    ? statusSummary[hoveredStatusIndex].label
                    : 'Issues'}
                </span>
              </div>
            </div>

            {/* Tabular Interactive Legend */}
            <div
              style={{
                flex: 1,
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                paddingLeft: 4,
              }}
            >
              {statusSummary.map((item, idx) => {
                const isHovered = hoveredStatusIndex === idx;
                const isDimmed = hoveredStatusIndex !== null && !isHovered;
                const pct = statusPercentages[idx];

                return (
                  <div
                    key={item.label}
                    role="button"
                    tabIndex={0}
                    onClick={() => navigate('/issues')}
                    onMouseEnter={() => setHoveredStatusIndex(idx)}
                    onMouseLeave={() => setHoveredStatusIndex(null)}
                    onFocus={() => setHoveredStatusIndex(idx)}
                    onBlur={() => setHoveredStatusIndex(null)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigate('/issues');
                      }
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      padding: '7px 8px',
                      borderRadius: 6,
                      borderBottom:
                        idx < statusSummary.length - 1
                          ? '1px solid var(--dt-border-subtle)'
                          : 'none',
                      background: isHovered ? 'var(--dt-bg-hover)' : 'transparent',
                      cursor: 'pointer',
                      opacity: isDimmed ? 0.45 : 1,
                      transition: 'all 0.15s ease',
                      outline: 'none',
                    }}
                  >
                    {/* Left: Fixed-width Semantic Status Icon + Label */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        minWidth: 0,
                        flex: 1,
                      }}
                    >
                      <span
                        style={{
                          color: item.shade,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: 15,
                          height: 15,
                          flexShrink: 0,
                        }}
                      >
                        {item.icon}
                      </span>
                      <span
                        style={{
                          fontSize: 12.5,
                          fontWeight: isHovered ? 600 : 500,
                          color: isHovered ? 'var(--dt-white)' : 'var(--dt-light)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          transition: 'color 0.15s ease',
                        }}
                      >
                        {item.label}
                      </span>
                    </div>

                    {/* Right: Tabular Numerals (Strict Vertical Column Alignment) */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontVariantNumeric: 'tabular-nums',
                        flexShrink: 0,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'var(--dt-font-mono)',
                          fontSize: 12.5,
                          fontWeight: 600,
                          color: isHovered ? 'var(--dt-white)' : 'var(--dt-light)',
                          textAlign: 'right',
                          minWidth: 16,
                          display: 'inline-block',
                        }}
                      >
                        {item.count}
                      </span>
                      <span
                        style={{
                          fontFamily: 'var(--dt-font-mono)',
                          fontSize: 11.5,
                          fontWeight: 400,
                          color: 'var(--dt-secondary)',
                          textAlign: 'right',
                          minWidth: 38,
                          display: 'inline-block',
                        }}
                      >
                        ({pct}%)
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </DTCard>
      </div>

      <CreateProjectModal
        open={createProjectModalOpen}
        onClose={() => setCreateProjectModalOpen(false)}
        onCreated={(created) => {
          setCreateProjectModalOpen(false);
          loadDashboard();
          navigate(`/projects/${created.project_id}`, {
            state: {
              from: '/dashboard',
              fromLabel: 'Dashboard',
            },
          });
        }}
      />
    </div>
  );
};
