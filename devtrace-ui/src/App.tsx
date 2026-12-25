import React, { useEffect, useState } from 'react';
import { ThemeToggle } from '../tokens/theme-provider';
import { Input } from './components';
import { CATEGORIES, COMPONENT_REGISTRY } from './showcase/registry';
import { FoundationsPage } from './showcase/FoundationsPage';
import { TokensPage } from './showcase/TokensPage';
import { ComponentPage } from './showcase/ComponentPage';
import { UnifiedPage } from './showcase/UnifiedPage';
import './showcase/showcase.css';

function getRoute(): string {
  if (typeof window === 'undefined') return '/foundations';
  const h = window.location.hash.replace(/^#/, '');
  return h || '/foundations';
}

export const App: React.FC = () => {
  const [route, setRoute] = useState(getRoute);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const onHash = () => setRoute(getRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const filtered = COMPONENT_REGISTRY.filter((c) =>
    c.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  const activeComponent = route.startsWith('/components/')
    ? COMPONENT_REGISTRY.find((c) => `/components/${c.name}` === route)
    : undefined;

  return (
    <div className="dt-sc-shell">
      <aside className="dt-sc-sidebar" aria-label="Showcase Navigation">
        <div className="dt-sc-brand">
          <h1 className="dt-sc-brand-title">DevTrace UI</h1>
          <ThemeToggle />
        </div>

        <div className="dt-sc-nav-group">
          <div className="dt-sc-nav-heading">Overview</div>
          <a href="#/foundations" className={`dt-sc-nav-link ${route === '/foundations' || route === '/' ? 'dt-sc-nav-link--active' : ''}`}>
            Foundations
          </a>
          <a href="#/tokens" className={`dt-sc-nav-link ${route === '/tokens' ? 'dt-sc-nav-link--active' : ''}`}>
            Tokens
          </a>
          <a href="#/unified" className={`dt-sc-nav-link ${route === '/unified' ? 'dt-sc-nav-link--active' : ''}`}>
            Unified UI
          </a>
        </div>

        {CATEGORIES.map((cat) => {
          const items = filtered.filter((c) => c.category === cat);
          if (items.length === 0) return null;
          return (
            <div key={cat} className="dt-sc-nav-group">
              <div className="dt-sc-nav-heading">{cat}</div>
              {items.map((comp) => {
                const href = `#/components/${comp.name}`;
                const active = route === `/components/${comp.name}`;
                return (
                  <a
                    key={comp.name}
                    href={href}
                    className={`dt-sc-nav-link ${active ? 'dt-sc-nav-link--active' : ''}`}
                  >
                    {comp.name}
                  </a>
                );
              })}
            </div>
          );
        })}
      </aside>

      <div className="dt-sc-main">
        <header className="dt-sc-topbar">
          <div style={{ maxWidth: 280, width: '100%' }}>
            <Input
              placeholder="Search components..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search components"
            />
          </div>
          <ThemeToggle />
        </header>

        <main className="dt-sc-content">
          {(route === '/' || route === '/foundations') && <FoundationsPage />}
          {route === '/tokens' && <TokensPage />}
          {route === '/unified' && <UnifiedPage />}
          {activeComponent && <ComponentPage meta={activeComponent} />}
        </main>
      </div>
    </div>
  );
};
