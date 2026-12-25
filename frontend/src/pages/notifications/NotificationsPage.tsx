import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { Badge } from 'soodoh-ui';
import {
  ArrowLeft,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  Folder,
  MessageSquare,
  MoreVertical,
  Settings,
  Zap,
} from 'lucide-react';
import { DTButton } from '../../components/ui/DTButton';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/feedback/StateViews';
import { useToast } from '../../components/feedback/ToastContext';
import {
  notificationsApi,
  type NotificationItem,
} from '../../services/api';
import type { AppLayoutOutletContext } from '../../layouts/AppLayout';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

type FilterTabId = 'all' | 'unread' | 'issues' | 'projects';

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const outletContext = useOutletContext<AppLayoutOutletContext | undefined>();

  useDocumentTitle('Notifications');
  const refreshNotificationsRef = useRef(outletContext?.refreshNotifications);

  useEffect(() => {
    refreshNotificationsRef.current = outletContext?.refreshNotifications;
  }, [outletContext?.refreshNotifications]);

  const [filter, setFilter] = useState<FilterTabId>('all');
  const [allNotifications, setAllNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const loadNotifications = useCallback(async (isInitial = false) => {
    if (isInitial) {
      setLoading(true);
    }
    setError('');
    try {
      const res = await notificationsApi.list('all');
      setAllNotifications(res.items);
    } catch {
      setError('Failed to load notifications.');
    } finally {
      if (isInitial) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadNotifications(true);
  }, [loadNotifications]);

  useEffect(() => {
    const closeMenu = () => setOpenMenuId(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  const handleMarkAllRead = async () => {
    // Optimistic UI update
    setAllNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await notificationsApi.markAllRead();
      showToast('All notifications marked as read.', 'info');
      refreshNotificationsRef.current?.();
      loadNotifications(false);
    } catch {
      showToast('Failed to mark notifications as read.', 'error');
      loadNotifications(false);
    }
  };

  const handleMarkRead = async (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setOpenMenuId(null);
    setAllNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    try {
      await notificationsApi.markRead(id);
      refreshNotificationsRef.current?.();
      loadNotifications(false);
    } catch {
      showToast('Could not mark notification as read.', 'error');
      loadNotifications(false);
    }
  };

  const handleRowNavigate = async (item: NotificationItem) => {
    if (!item.read) {
      try {
        await notificationsApi.markRead(item.id);
        refreshNotificationsRef.current?.();
      } catch {
        // Ignore read-mark failure on navigation
      }
    }
    if (item.issue_id) {
      navigate(`/issues/${item.issue_id}`, {
        state: {
          from: location.pathname + location.search,
          fromLabel: 'Notifications',
          origin: location.pathname + location.search,
          originLabel: 'Notifications',
        },
      });
    } else if (item.project_id) {
      navigate(`/projects/${item.project_id}`, {
        state: {
          from: location.pathname + location.search,
          fromLabel: 'Notifications',
        },
      });
    }
  };

  // Compute counts for each filter tab
  const counts = useMemo(() => {
    const unread = allNotifications.filter((n) => !n.read).length;
    const issues = allNotifications.filter(
      (n) =>
        n.category === 'issues' ||
        ['issue_status_changed', 'due_today', 'upcoming_due_date', 'new_comment'].includes(
          n.event_type
        )
    ).length;
    const projects = allNotifications.filter(
      (n) => n.category === 'projects' || n.event_type === 'new_issue'
    ).length;

    return {
      all: allNotifications.length,
      unread,
      issues,
      projects,
    };
  }, [allNotifications]);

  // Filter items according to active tab
  const filteredNotifications = useMemo(() => {
    switch (filter) {
      case 'unread':
        return allNotifications.filter((n) => !n.read);
      case 'issues':
        return allNotifications.filter(
          (n) =>
            n.category === 'issues' ||
            ['issue_status_changed', 'due_today', 'upcoming_due_date', 'new_comment'].includes(
              n.event_type
            )
        );
      case 'projects':
        return allNotifications.filter(
          (n) => n.category === 'projects' || n.event_type === 'new_issue'
        );
      case 'all':
      default:
        return allNotifications;
    }
  }, [allNotifications, filter]);

  // Group filtered items into chronological sections
  const groupedNotifications = useMemo(() => {
    const groupsMap = new Map<string, NotificationItem[]>();
    filteredNotifications.forEach((item) => {
      const groupName = item.time_group || 'Today';
      const existing = groupsMap.get(groupName) || [];
      existing.push(item);
      groupsMap.set(groupName, existing);
    });

    const orderedGroups: { label: string; items: NotificationItem[] }[] = [];
    groupsMap.forEach((grpItems, gLabel) => {
      if (grpItems.length > 0) {
        orderedGroups.push({ label: gLabel, items: grpItems });
      }
    });
    return orderedGroups;
  }, [filteredNotifications]);

  const renderEventIcon = (type: string) => {
    switch (type) {
      case 'new_comment':
        return <MessageSquare size={17} />;
      case 'issue_status_changed':
        return <CheckCircle2 size={17} />;
      case 'upcoming_due_date':
        return <Calendar size={17} />;
      case 'due_today':
      case 'new_issue':
      default:
        return <Zap size={17} />;
    }
  };

  const getEventBadgeStyle = (_type?: string, read: boolean = false): React.CSSProperties => {
    return {
      background: read ? 'var(--dt-bg-subtle)' : 'var(--dt-bg-hover)',
      border: `1px solid ${read ? 'var(--dt-border-subtle)' : 'var(--dt-border-default)'}`,
      color: read ? 'var(--dt-secondary)' : 'var(--dt-white)',
      transition: 'all 0.15s ease',
    };
  };

  const renderFormattedMessage = (item: NotificationItem) => {
    const target = item.target_name;
    if (!target || !item.message.includes(target)) {
      return <span>{item.message}</span>;
    }
    const idx = item.message.indexOf(target);
    const before = item.message.slice(0, idx);
    const after = item.message.slice(idx + target.length);
    return (
      <span>
        {before}
        <strong style={{ color: 'var(--dt-white)', fontWeight: 600 }}>{target}</strong>
        {after}
      </span>
    );
  };

  const filterTabs: { id: FilterTabId; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'unread', label: 'Unread', count: counts.unread },
    { id: 'issues', label: 'Issues', count: counts.issues },
    { id: 'projects', label: 'Projects', count: counts.projects },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header: Notifications + Mark all read + Preferences with breadcrumb navigation */}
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
            <h1 className="dt-page-heading">Notifications</h1>
            <p className="dt-page-subtitle">
              Stay up to date with your projects and issues.
            </p>
          </div>

          <div className="dt-page-header-actions">
            <DTButton
              variant="outline"
              size="sm"
              icon={<Check size={14} />}
              onClick={handleMarkAllRead}
              disabled={counts.unread === 0}
            >
              Mark all as read
            </DTButton>

          <DTButton
            variant="ghost"
            size="sm"
            icon={<Settings size={14} />}
            onClick={() => navigate('/settings')}
          >
            Preferences
          </DTButton>
        </div>
      </div>
      </div>

      {/* Category Filter Tab Bar with Soodoh <Badge> and Underline Active State */}
      <div className="dt-tabs-bar" role="tablist" aria-label="Notification categories">
        {filterTabs.map((tab) => {
          const active = filter === tab.id;
          const displayCount =
            loading && allNotifications.length === 0
              ? tab.id === 'unread' && (outletContext?.unreadCount ?? 0) > 0
                ? outletContext?.unreadCount
                : '·'
              : tab.count;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`dt-tab-btn ${active ? 'is-active' : ''}`}
              onClick={() => setFilter(tab.id)}
            >
              <span>{tab.label}</span>
              <Badge
                variant="soft"
                style={{
                  height: 19,
                  padding: '0 7px',
                  fontSize: 11,
                  fontWeight: 600,
                  minWidth: 20,
                  textAlign: 'center',
                }}
              >
                {displayCount}
              </Badge>
            </button>
          );
        })}
      </div>

      {/* Grouped Notifications Feed */}
      {loading && allNotifications.length === 0 ? (
        <LoadingState label="Loading notifications..." rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => loadNotifications(true)} />
      ) : groupedNotifications.length === 0 ? (
        <EmptyState
          title="You're all caught up."
          description={
            filter === 'unread'
              ? 'You have no unread notifications.'
              : 'No notifications match the selected category filter.'
          }
          icon={<Bell size={18} />}
        />
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 22,
            animation: 'dt-fade-in 180ms ease-out forwards',
          }}
        >
          {groupedNotifications.map((group) => (
            <div
              key={group.label}
              style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
            >
              {/* Time Group Heading */}
              <div
                style={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: 'var(--dt-secondary)',
                }}
              >
                {group.label}
              </div>

              <div
                className="dt-card"
                style={{
                  padding: 0,
                  overflow: 'visible',
                }}
              >
                {group.items.map((item, idx) => (
                  <div
                    key={item.id}
                    onClick={() => handleRowNavigate(item)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleRowNavigate(item);
                      }
                    }}
                    style={{
                      padding: '15px 18px',
                      borderBottom:
                        idx < group.items.length - 1
                          ? '1px solid var(--dt-border-subtle)'
                          : 'none',
                      background: item.read
                        ? 'transparent'
                        : 'var(--dt-bg-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 16,
                      flexWrap: 'wrap',
                      cursor: 'pointer',
                      transition: 'background-color 0.15s ease',
                    }}
                  >
                    {/* Left: Semantic Circle Icon + Unread Dot + Title/Message/Meta */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 14,
                        flex: 1,
                        minWidth: 260,
                      }}
                    >
                      <div style={{ position: 'relative', flexShrink: 0 }}>
                        <div
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            ...getEventBadgeStyle(item.event_type, item.read),
                          }}
                        >
                          {renderEventIcon(item.event_type)}
                        </div>
                        {!item.read && (
                          <span
                            aria-label="Unread"
                            style={{
                              position: 'absolute',
                              top: 1,
                              right: -4,
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              background: 'var(--dt-unread-dot)',
                              boxShadow: '0 0 0 2px var(--dt-bg-card)',
                            }}
                          />
                        )}
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <span
                          style={{
                            fontWeight: 600,
                            fontSize: 13.5,
                            color: 'var(--dt-white)',
                          }}
                        >
                          {item.title}
                        </span>

                        <p
                          style={{
                            margin: 0,
                            fontSize: 13,
                            color: 'var(--dt-secondary)',
                          }}
                        >
                          {renderFormattedMessage(item)}
                        </p>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            marginTop: 3,
                            fontSize: 12,
                            color: 'var(--dt-secondary)',
                          }}
                        >
                          {item.project_name && (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                              }}
                            >
                              <Folder size={12.5} />
                              <span>{item.project_name}</span>
                            </span>
                          )}
                          {item.issue_id && (
                            <span
                              className="dt-mono-id"
                              style={{ fontSize: 11.5, color: 'var(--dt-secondary)' }}
                            >
                              # {item.issue_id}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Relative Timestamp + Three-Dots Menu */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        flexWrap: 'wrap',
                        position: 'relative',
                      }}
                    >
                      <span
                        style={{
                          fontSize: 12,
                          color: 'var(--dt-secondary)',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.date}
                      </span>

                      {/* Three-dot action button */}
                      <div style={{ position: 'relative' }}>
                        <button
                          type="button"
                          aria-label="Notification actions"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenuId((prev) => (prev === item.id ? null : item.id));
                          }}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--dt-secondary)',
                            cursor: 'pointer',
                            padding: '4px 6px',
                            borderRadius: 'var(--dt-radius-sm)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <MoreVertical size={15} />
                        </button>

                        {openMenuId === item.id && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="dt-soodoh-dropdown-menu"
                            style={{
                              position: 'absolute',
                              right: 0,
                              top: 'calc(100% + 4px)',
                              minWidth: 160,
                              zIndex: 40,
                            }}
                          >
                            {!item.read && (
                              <button
                                type="button"
                                className="dt-soodoh-dropdown-option"
                                onClick={(e) => handleMarkRead(item.id, e)}
                              >
                                Mark as read
                              </button>
                            )}
                            {item.issue_id && (
                              <button
                                type="button"
                                className="dt-soodoh-dropdown-option"
                                onClick={() => handleRowNavigate(item)}
                              >
                                View Issue
                              </button>
                            )}
                            {item.project_id && (
                              <button
                                type="button"
                                className="dt-soodoh-dropdown-option"
                                onClick={() =>
                                  navigate(`/projects/${item.project_id}`, {
                                    state: {
                                      from: location.pathname + location.search,
                                      fromLabel: 'Notifications',
                                    },
                                  })
                                }
                              >
                                View Project
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
