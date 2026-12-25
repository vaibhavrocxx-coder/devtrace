import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  CircleDot,
  FolderKanban,
  Keyboard,
  Loader2,
  LogOut,
  Menu,
  Search,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../features/auth/AuthContext';
import { useToast } from '../components/feedback/ToastContext';
import { projectsApi, issuesApi, type ProjectSummary, type IssueItem } from '../services/api';
import { StatusBadge } from '../components/ui/DTBadge';

/**
 * Highlight matching search query tokens within text
 */
const HighlightMatch: React.FC<{
  text: string | null | undefined;
  query: string;
  className?: string;
}> = ({ text, query, className }) => {
  if (!text) return null;
  const trimmed = query.trim();
  if (!trimmed) return <span className={className}>{text}</span>;

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return <span className={className}>{text}</span>;

  const escaped = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);
  const tokenSet = new Set(tokens.map((t) => t.toLowerCase()));

  return (
    <span className={className}>
      {parts.map((part, i) =>
        tokenSet.has(part.toLowerCase()) ? (
          <mark key={i} className="dt-search-highlight">
            {part}
          </mark>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        )
      )}
    </span>
  );
};

/**
 * Extracts a smart excerpt around the matched search term so it's not cut off by naive truncation
 */
function extractMatchSnippet(
  text: string | null | undefined,
  query: string,
  maxLength: number = 56
): string {
  if (!text) return '';
  const clean = text.trim();
  if (clean.length <= maxLength) return clean;
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return clean.slice(0, maxLength) + '...';

  // Find first matching token in text
  let matchIdx = -1;
  let matchedTokenLen = tokens[0].length;
  for (const t of tokens) {
    const idx = clean.toLowerCase().indexOf(t);
    if (idx !== -1 && (matchIdx === -1 || idx < matchIdx)) {
      matchIdx = idx;
      matchedTokenLen = t.length;
    }
  }

  if (matchIdx === -1) {
    return clean.slice(0, maxLength).trim() + '...';
  }

  const halfWindow = Math.floor((maxLength - matchedTokenLen) / 2);
  let start = Math.max(0, matchIdx - halfWindow);
  let end = Math.min(clean.length, start + maxLength);

  if (end - start < maxLength && start > 0) {
    start = Math.max(0, end - maxLength);
  }

  if (start > 0) {
    const nextSpace = clean.indexOf(' ', start);
    if (nextSpace !== -1 && nextSpace < matchIdx) {
      start = nextSpace + 1;
    }
  }
  if (end < clean.length) {
    const prevSpace = clean.lastIndexOf(' ', end);
    if (prevSpace > matchIdx + matchedTokenLen) {
      end = prevSpace;
    }
  }

  const prefix = start > 0 ? '...' : '';
  const suffix = end < clean.length ? '...' : '';
  return `${prefix}${clean.slice(start, end).trim()}${suffix}`;
}

export interface TopBarProps {
  onOpenMobileMenu: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenShortcuts?: () => void;
  unreadCount?: number;
  isDashboard?: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  onOpenMobileMenu,
  searchQuery,
  onSearchChange,
  onOpenShortcuts,
  unreadCount = 0,
  isDashboard,
}) => {
  const { user, logoutUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const [searchResults, setSearchResults] = useState<{
    projects: ProjectSummary[];
    issues: IssueItem[];
  } | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);

  const displayName = user?.name?.trim() || user?.user_id || 'Developer';
  const location = useLocation();
  const isDashboardMode = isDashboard ?? (location.pathname === '/dashboard');

  useEffect(() => {
    const syncAvatar = () => {
      if (user?.user_id) {
        setAvatarUrl(localStorage.getItem(`devtrace_avatar_${user.user_id}`));
      } else {
        setAvatarUrl(null);
      }
    };
    syncAvatar();
    window.addEventListener('devtrace:avatar-updated', syncAvatar);
    window.addEventListener('storage', syncAvatar);
    return () => {
      window.removeEventListener('devtrace:avatar-updated', syncAvatar);
      window.removeEventListener('storage', syncAvatar);
    };
  }, [user?.user_id]);

  // Global Cmd+K / Ctrl+K shortcut to focus search bar (Dashboard only)
  useEffect(() => {
    if (!isDashboardMode) return;
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isDashboardMode]);

  // Live search debounced fetch
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!isDashboardMode || !trimmed) {
      setSearchResults(null);
      setSearchLoading(false);
      setSearchOpen(false);
      setFocusedIndex(-1);
      return;
    }

    setSearchLoading(true);
    setSearchOpen(true);
    setFocusedIndex(-1);

    let active = true;
    const timer = setTimeout(async () => {
      try {
        const [projects, issues] = await Promise.all([
          projectsApi.list(trimmed).catch(() => []),
          issuesApi.list({ q: trimmed }).catch(() => []),
        ]);
        if (!active) return;
        setSearchResults({
          projects: projects.slice(0, 5),
          issues: issues.slice(0, 6),
        });
      } catch {
        if (!active) return;
        setSearchResults({ projects: [], issues: [] });
      } finally {
        if (active) setSearchLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery, isDashboardMode]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getFromLabel = (pathname: string): string => {
    if (pathname === '/dashboard') return 'Dashboard';
    if (pathname.startsWith('/projects/')) return 'Project';
    if (pathname === '/projects') return 'Projects';
    if (pathname.startsWith('/issues/')) return 'Issue';
    if (pathname === '/issues') return 'Issues';
    if (pathname === '/notifications') return 'Notifications';
    if (pathname === '/profile') return 'Profile';
    if (pathname === '/settings') return 'Settings';
    return 'Dashboard';
  };

  const handleSelectProject = (projectId: string) => {
    setSearchOpen(false);
    onSearchChange('');
    navigate(`/projects/${projectId}`, {
      state: {
        from: location.pathname + location.search,
        fromLabel: getFromLabel(location.pathname),
      },
    });
  };

  const handleSelectIssue = (issueId: string) => {
    setSearchOpen(false);
    onSearchChange('');
    navigate(`/issues/${issueId}`, {
      state: {
        from: location.pathname + location.search,
        fromLabel: getFromLabel(location.pathname),
        origin: location.pathname + location.search,
        originLabel: getFromLabel(location.pathname),
      },
    });
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!searchOpen || !searchResults) {
      if (e.key === 'Enter' && searchQuery.trim()) {
        navigate(`/projects?q=${encodeURIComponent(searchQuery.trim())}`, {
          state: {
            from: location.pathname + location.search,
            fromLabel: getFromLabel(location.pathname),
          },
        });
      }
      return;
    }

    const total = (searchResults.projects?.length || 0) + (searchResults.issues?.length || 0);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (total === 0) return;
      setFocusedIndex((prev) => (prev < total - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (total === 0) return;
      setFocusedIndex((prev) => (prev > 0 ? prev - 1 : total - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (focusedIndex >= 0 && focusedIndex < total) {
        const projCount = searchResults.projects.length;
        if (focusedIndex < projCount) {
          handleSelectProject(searchResults.projects[focusedIndex].project_id);
        } else {
          const issIdx = focusedIndex - projCount;
          handleSelectIssue(searchResults.issues[issIdx].issue_id);
        }
      } else if (searchResults.projects.length > 0) {
        handleSelectProject(searchResults.projects[0].project_id);
      } else if (searchResults.issues.length > 0) {
        handleSelectIssue(searchResults.issues[0].issue_id);
      } else if (searchQuery.trim()) {
        setSearchOpen(false);
        navigate(`/projects?q=${encodeURIComponent(searchQuery.trim())}`, {
          state: {
            from: location.pathname + location.search,
            fromLabel: getFromLabel(location.pathname),
          },
        });
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setSearchOpen(false);
      onSearchChange('');
      searchInputRef.current?.blur();
    }
  };

  const handleLogout = async () => {
    setDropdownOpen(false);
    await logoutUser();
    showToast('Logged out successfully.', 'info');
    navigate('/login');
  };

  return (
    <header className={`dt-topbar ${isDashboardMode ? 'dt-topbar--dashboard' : 'dt-topbar--subpage'}`}>
      <div className="dt-topbar-inner">
        {/* Left side: Mobile menu button (on mobile viewports) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="dt-mobile-menu-btn dt-btn dt-btn-outline dt-btn-sm"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
          >
            <Menu size={16} />
          </button>
        </div>

        <div style={{ flex: 1 }} />

        {/* Right Side: On Dashboard only: [ (Search 🔍) ] [ 🔔 ] [ (Avatar) ] */}
        {isDashboardMode && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {/* Soodoh UI Search bar with magnifying glass on the RIGHT + Global dropdown */}
            <div ref={searchContainerRef} style={{ position: 'relative' }}>
              <div className={`dt-topbar-search ${searchOpen ? 'is-active' : ''}`}>
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  onFocus={() => {
                    if (searchQuery.trim()) setSearchOpen(true);
                  }}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Search"
                  aria-label="Search"
                  aria-expanded={searchOpen}
                  aria-haspopup="listbox"
                  aria-autocomplete="list"
                  aria-controls="dt-search-suggestions-menu"
                />
                {searchQuery.length > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSearchChange('');
                      setSearchOpen(false);
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear search"
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--dt-secondary)',
                      cursor: 'pointer',
                      padding: 2,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: '50%',
                      marginRight: 6,
                      flexShrink: 0,
                      transition: 'color 0.15s ease, background-color 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = 'var(--dt-white)';
                      e.currentTarget.style.backgroundColor = 'var(--dt-bg-hover)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = 'var(--dt-secondary)';
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <X size={14} strokeWidth={2} />
                  </button>
                )}
                <span
                  className="dt-topbar-search-icon"
                  onClick={() => searchInputRef.current?.focus()}
                  aria-hidden="true"
                >
                  <Search size={16} strokeWidth={1.8} />
                </span>
              </div>

              {searchOpen && searchQuery.trim() && (
                <div
                  id="dt-search-suggestions-menu"
                  className="dt-soodoh-dropdown-menu dt-topbar-search-dropdown"
                  role="listbox"
                  aria-label="Search suggestions"
                >
                  {searchLoading ? (
                    <div
                      style={{
                        padding: '18px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        color: 'var(--dt-secondary)',
                        fontSize: 13,
                        justifyContent: 'center',
                      }}
                    >
                      <Loader2 size={16} className="dt-spinner" />
                      <span>Searching projects & issues...</span>
                    </div>
                  ) : (
                    <>
                      {/* Section: Projects */}
                      {searchResults && searchResults.projects.length > 0 && (
                        <div>
                          <div className="dt-search-section-header">
                            <FolderKanban size={12} />
                            <span>Projects ({searchResults.projects.length})</span>
                          </div>

                          {searchResults.projects.map((proj, pIdx) => {
                            const isFocused = focusedIndex === pIdx;
                            return (
                              <div
                                key={proj.project_id}
                                role="option"
                                aria-selected={isFocused}
                                onClick={() => handleSelectProject(proj.project_id)}
                                onMouseEnter={() => setFocusedIndex(pIdx)}
                                className={`dt-search-option-row ${isFocused ? 'is-highlighted' : ''}`}
                              >
                                <div className="dt-search-project-avatar">
                                  {proj.project_name.charAt(0).toUpperCase()}
                                </div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div className="dt-search-item-title">
                                    <HighlightMatch text={proj.project_name} query={searchQuery} />
                                  </div>
                                  {proj.project_description && (
                                    <div className="dt-search-item-desc">
                                      <HighlightMatch
                                        text={extractMatchSnippet(
                                          proj.project_description,
                                          searchQuery,
                                          54
                                        )}
                                        query={searchQuery}
                                      />
                                    </div>
                                  )}
                                </div>
                                <StatusBadge status={proj.status} />
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Section: Issues */}
                      {searchResults && searchResults.issues.length > 0 && (
                        <div>
                          <div
                            className={`dt-search-section-header ${
                              searchResults.projects.length > 0 ? 'dt-search-section-header--divider' : ''
                            }`}
                          >
                            <CircleDot size={12} />
                            <span>Issues ({searchResults.issues.length})</span>
                          </div>

                          {searchResults.issues.map((iss, iIdx) => {
                            const absIndex = (searchResults.projects.length || 0) + iIdx;
                            const isFocused = focusedIndex === absIndex;
                            const queryLower = searchQuery.trim().toLowerCase();
                            const matchesInDescOnly =
                              Boolean(iss.description) &&
                              iss.description.toLowerCase().includes(queryLower) &&
                              !iss.title.toLowerCase().includes(queryLower) &&
                              !iss.issue_id.toLowerCase().includes(queryLower) &&
                              !iss.project_name.toLowerCase().includes(queryLower);

                            return (
                              <div
                                key={iss.issue_id}
                                role="option"
                                aria-selected={isFocused}
                                onClick={() => handleSelectIssue(iss.issue_id)}
                                onMouseEnter={() => setFocusedIndex(absIndex)}
                                className={`dt-search-option-row ${isFocused ? 'is-highlighted' : ''}`}
                              >
                                <StatusBadge status={iss.status} iconOnly />
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div className="dt-search-item-title">
                                    <HighlightMatch text={iss.title} query={searchQuery} />
                                  </div>
                                  <div className="dt-search-item-meta">
                                    <span>
                                      <HighlightMatch text={iss.issue_id} query={searchQuery} />
                                    </span>
                                    <span className="dt-search-item-meta-dot">·</span>
                                    <span>
                                      <HighlightMatch text={iss.project_name} query={searchQuery} />
                                    </span>
                                  </div>
                                  {matchesInDescOnly && (
                                    <div className="dt-search-item-desc" style={{ marginTop: 2 }}>
                                      <HighlightMatch
                                        text={extractMatchSnippet(
                                          iss.description,
                                          searchQuery,
                                          54
                                        )}
                                        query={searchQuery}
                                      />
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Empty Results */}
                      {searchResults &&
                        searchResults.projects.length === 0 &&
                        searchResults.issues.length === 0 && (
                          <div
                            style={{
                              padding: '36px 20px',
                              textAlign: 'center',
                              color: 'var(--dt-secondary)',
                              fontSize: 13,
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: 8,
                            }}
                          >
                            <Search size={22} style={{ opacity: 0.35 }} />
                            <div style={{ color: 'var(--dt-white)', fontWeight: 550 }}>
                              No matching projects or issues found for &ldquo;{searchQuery}&rdquo;.
                            </div>
                            <span style={{ fontSize: 11.5, opacity: 0.8, maxWidth: 280 }}>
                              Try searching by project name, description, issue ID, or title.
                            </span>
                          </div>
                        )}

                      {/* Dropdown Footer with keyboard navigation cues */}
                      {searchResults &&
                        (searchResults.projects.length > 0 || searchResults.issues.length > 0) && (
                          <div className="dt-search-dropdown-footer">
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              Navigate <kbd className="dt-search-kbd-pill">↑</kbd>{' '}
                              <kbd className="dt-search-kbd-pill">↓</kbd>
                            </span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              Select <kbd className="dt-search-kbd-pill">↵ Enter</kbd>
                            </span>
                          </div>
                        )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Notification Bell */}
            <button
              type="button"
              onClick={() =>
                navigate('/notifications', {
                  state: {
                    from: location.pathname + location.search,
                    fromLabel: getFromLabel(location.pathname),
                  },
                })
              }
              aria-label="Notifications"
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'transparent',
                border: 'none',
                color: 'var(--dt-secondary)',
                cursor: 'pointer',
                position: 'relative',
                padding: 0,
                transition: 'color 0.15s ease, background-color 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = 'var(--dt-white)';
                e.currentTarget.style.backgroundColor = 'var(--dt-bg-hover)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = 'var(--dt-secondary)';
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
            >
              <Bell size={18} strokeWidth={1.8} />
              {unreadCount > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: 7,
                    right: 7,
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    background: 'var(--dt-unread-dot)',
                  }}
                />
              )}
            </button>

            {/* User Avatar Circle */}
            <div ref={dropdownRef} style={{ position: 'relative' }}>
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            aria-expanded={dropdownOpen}
            aria-haspopup="menu"
            aria-label="User account menu"
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'var(--dt-bg-card)',
              border: '1px solid var(--dt-border-subtle)',
              cursor: 'pointer',
              padding: 0,
              boxShadow: '0 1px 2px rgba(0, 0, 0, 0.04)',
              transition: 'border-color 0.15s ease, background-color 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--dt-border-default)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--dt-border-subtle)';
            }}
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                width={34}
                height={34}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  objectFit: 'cover',
                }}
              />
            ) : (
              <span
                style={{
                  fontSize: 14.5,
                  fontWeight: 600,
                  color: 'var(--dt-white)',
                  lineHeight: 1,
                  textTransform: 'uppercase',
                }}
              >
                {displayName.charAt(0) || 'U'}
              </span>
            )}
          </button>

          {dropdownOpen && (
            <div
              role="menu"
              className="dt-soodoh-dropdown-menu"
              style={{
                position: 'absolute',
                right: 0,
                top: 'calc(100% + 6px)',
                width: 210,
                zIndex: 1200,
              }}
            >
              <div
                style={{
                  padding: '8px 10px',
                  borderBottom: '1px solid var(--dt-border-subtle)',
                  marginBottom: 3,
                }}
              >
                <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--dt-white)' }}>
                  {displayName}
                </div>
                <div style={{ fontSize: 11, color: 'var(--dt-secondary)' }}>
                  @{user?.user_id}
                </div>
              </div>

              <button
                type="button"
                role="menuitem"
                className="dt-soodoh-dropdown-option"
                onClick={() => {
                  setDropdownOpen(false);
                  navigate('/profile', {
                    state: {
                      from: location.pathname + location.search,
                      fromLabel: getFromLabel(location.pathname),
                    },
                  });
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <User size={14} />
                  <span>Profile</span>
                </span>
              </button>

              {onOpenShortcuts && (
                <button
                  type="button"
                  role="menuitem"
                  className="dt-soodoh-dropdown-option"
                  onClick={() => {
                    setDropdownOpen(false);
                    onOpenShortcuts();
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Keyboard size={14} />
                    <span>Shortcuts</span>
                  </span>
                  <kbd className="dt-kbd">?</kbd>
                </button>
              )}

              <div
                style={{
                  borderTop: '1px solid var(--dt-border-subtle)',
                  marginTop: 3,
                  paddingTop: 3,
                }}
              >
                <button
                  type="button"
                  role="menuitem"
                  className="dt-soodoh-dropdown-option"
                  onClick={handleLogout}
                >
                  <span
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      color: 'var(--dt-red-light)',
                    }}
                  >
                    <LogOut size={14} />
                    <span>Logout</span>
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    )}
  </div>
</header>
  );
};
