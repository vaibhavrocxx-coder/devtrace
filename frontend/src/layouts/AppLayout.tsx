import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { LoadingState } from '../components/feedback/StateViews';
import { ShortcutsModal } from '../components/feedback/ShortcutsModal';
import { ErrorBoundary } from '../components/feedback/ErrorBoundary';
import { useKeyboardShortcut } from '../hooks/useKeyboardShortcut';
import { notificationsApi } from '../services/api';

export interface AppLayoutOutletContext {
  globalSearch: string;
  setGlobalSearch: React.Dispatch<React.SetStateAction<string>>;
  unreadCount: number;
  refreshNotifications: () => Promise<void>;
}

export const AppLayout: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await notificationsApi.list('unread');
      setUnreadCount(res.unread_count);
    } catch {
      // Non-blocking background badge refresh
    }
  }, []);

  useEffect(() => {
    refreshNotifications();
  }, [location.pathname, refreshNotifications]);

  // Memoize outlet context value so children don't re-render or re-trigger effects on every parent render
  const outletContextValue = useMemo<AppLayoutOutletContext>(
    () => ({
      globalSearch,
      setGlobalSearch,
      unreadCount,
      refreshNotifications,
    }),
    [globalSearch, unreadCount, refreshNotifications]
  );

  // Scroll restoration + programmatic focus on route change (Section 6.3 & 19.1)
  useEffect(() => {
    const mainEl = mainRef.current;
    if (mainEl) {
      mainEl.scrollTop = 0;
      mainEl.focus({ preventScroll: true });
    }
  }, [location.pathname]);

  // Global '?' and 'Cmd+/' shortcuts to open Keyboard Shortcuts Help Modal
  useKeyboardShortcut('?', () => setShortcutsOpen(true), { ignoreInputs: true });
  useKeyboardShortcut('/', () => setShortcutsOpen((prev) => !prev), {
    ignoreInputs: false,
    metaOrCtrl: true,
  });

  const isDashboard = location.pathname === '/dashboard';

  return (
    <div className="dt-app-shell">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        unreadCount={unreadCount}
      />

      <div className="dt-main-area">
        <TopBar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          searchQuery={globalSearch}
          onSearchChange={setGlobalSearch}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          unreadCount={unreadCount}
          isDashboard={isDashboard}
        />

        <main
          ref={mainRef}
          tabIndex={-1}
          className={`dt-page-content ${isDashboard ? 'dt-page-content--dashboard' : 'dt-page-content--subpage'}`}
        >
          <div className="dt-page-transition-stage">
            <ErrorBoundary>
              <Suspense fallback={<LoadingState label="Loading view..." variant="minimal" />}>
                <Outlet context={outletContextValue} />
              </Suspense>
            </ErrorBoundary>
          </div>
        </main>
      </div>

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  );
};
