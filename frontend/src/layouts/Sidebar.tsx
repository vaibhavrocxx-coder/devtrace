import React, { useCallback, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Bell,
  ChevronLeft,
  CircleDot,
  FolderKanban,
  Home,
  Moon,
  Settings,
  Sun,
} from 'lucide-react';
import { useTheme } from '../features/theme/ThemeContext';
import devtraceLogo from '../assets/logo.png';

export interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  unreadCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  mobileOpen,
  onCloseMobile,
  unreadCount = 0,
}) => {
  const { theme, toggleTheme } = useTheme();
  const sidebarRef = useRef<HTMLElement>(null);

  // Synchronous initialization matching the blocking <head> script
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('sidebar-collapsed');
    }
    try {
      return localStorage.getItem('devtrace_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const updateSidebarState = useCallback((nextState: boolean) => {
    setCollapsed(nextState);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('sidebar-collapsed', nextState);
    }
    try {
      localStorage.setItem('devtrace_sidebar_collapsed', String(nextState));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleCollapsed = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    updateSidebarState(!collapsed);
  };

  const handleExpand = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (collapsed) {
      updateSidebarState(false);
    }
  };

  const handleItemClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onCloseMobile();
  };

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: <Home size={16} /> },
    { to: '/projects', label: 'Projects', icon: <FolderKanban size={16} /> },
    { to: '/issues', label: 'Issues', icon: <CircleDot size={16} /> },
    {
      to: '/notifications',
      label: 'Notifications',
      icon: <Bell size={16} />,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
  ];

  const themeToggleLabel =
    theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';

  return (
    <>
      <div
        className={`dt-sidebar-overlay ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />

      <aside
        ref={sidebarRef}
        onClick={collapsed ? handleExpand : undefined}
        className={`dt-sidebar ${collapsed ? 'is-collapsed' : ''} ${
          mobileOpen ? 'open' : ''
        }`}
        aria-label="Primary Sidebar Navigation"
      >
        {/* Sidebar Header: always mounted so logo glides smoothly with zero pop/jump */}
        <div className="dt-sidebar-header">
          <NavLink
            to="/dashboard"
            onClick={(e) => {
              if (collapsed) {
                e.preventDefault();
                handleExpand(e);
                return;
              }
              onCloseMobile();
            }}
            className="dt-sidebar-brand-link"
            title={collapsed ? 'DevTrace — Click to expand sidebar' : undefined}
            aria-label={collapsed ? 'Expand sidebar' : 'DevTrace Dashboard'}
          >
            <span className="dt-sidebar-logo-slot">
              <img
                src={devtraceLogo}
                alt="DevTrace Logo"
                className="dt-sidebar-brand-logo"
              />
            </span>
            <span className="dt-brand-title">DevTrace</span>
          </NavLink>

          <button
            type="button"
            className="dt-sidebar-collapse-btn"
            onClick={toggleCollapsed}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            tabIndex={collapsed ? -1 : 0}
          >
            <ChevronLeft size={17} strokeWidth={2} />
          </button>
        </div>

        {/* Persistent Navigation Items: 36x36 Icon Slot + Sliding Label Drawer */}
        <nav className="dt-nav-section" aria-label="Main navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={handleItemClick}
              aria-label={item.label}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) => `dt-nav-item ${isActive ? 'active' : ''}`}
            >
              <span className="dt-nav-icon">
                {item.icon}
                {item.badge !== undefined && (
                  <span className="dt-nav-collapsed-dot" aria-hidden="true" />
                )}
              </span>

              <span className="dt-nav-label-drawer">
                <span className="dt-nav-label">{item.label}</span>
                {item.badge !== undefined && (
                  <span className="dt-nav-badge">{item.badge}</span>
                )}
              </span>
            </NavLink>
          ))}
        </nav>

        {/* Persistent Footer:
            - Expanded: Settings on left, Theme Toggle beside it on right
            - Collapsed: Theme Toggle smoothly glides ABOVE Settings */}
        <div className="dt-sidebar-footer">
          <NavLink
            to="/settings"
            onClick={handleItemClick}
            aria-label="Settings"
            className={({ isActive }) =>
              `dt-nav-item dt-footer-settings-item ${isActive ? 'active' : ''}`
            }
          >
            <span className="dt-nav-icon">
              <Settings size={16} />
            </span>
            <span className="dt-nav-label-drawer">
              <span className="dt-nav-label">Settings</span>
            </span>
          </NavLink>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleTheme();
            }}
            aria-label={themeToggleLabel}
            title={collapsed ? themeToggleLabel : undefined}
            className="dt-theme-toggle-btn"
          >
            <span key={theme} className="dt-theme-toggle-icon">
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </span>
          </button>
        </div>
      </aside>
    </>
  );
};
