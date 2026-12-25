import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Code,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  GitBranch,
  GitCommit,
  GitPullRequest,
  Layers,
  RefreshCw,
  Scale,
  Search,
  Star,
  Terminal,
} from 'lucide-react';
import { DTButton } from '../../components/ui/DTButton';
import { DTModal } from '../../components/ui/DTModal';
import { IconGitHub } from '../../components/ui/DTIcons';
import { useToast } from '../../components/feedback/ToastContext';
import type { PackageItem, ProjectDetail, ProjectOverview } from '../../services/api';

interface ProjectOverviewSectionProps {
  project: ProjectDetail;
  overview: ProjectOverview | null;
  loading: boolean;
  syncing: boolean;
  onRefresh: (isSync?: boolean) => void;
  onProjectUpdated: (updated: ProjectDetail) => void;
}

type CodebaseTab = 'frontend' | 'backend' | 'readme' | 'license';

interface PackageMetaItem {
  label: string;
  value: string;
}

const PackageChip: React.FC<{ pkg: PackageItem }> = ({ pkg }) => (
  <div className="dt-pkg-chip">
    <span
      style={{
        fontSize: 12,
        fontWeight: 500,
        color: 'var(--dt-white)',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        minWidth: 0,
      }}
      title={pkg.name}
    >
      {pkg.name}
    </span>
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        flexShrink: 0,
      }}
    >
      {pkg.is_dev && (
        <span
          style={{
            fontSize: 9.5,
            fontWeight: 600,
            letterSpacing: '0.02em',
            padding: '1.5px 6px',
            borderRadius: 9999,
            background: 'var(--dt-pill-subtle-bg)',
            color: 'var(--dt-secondary)',
            lineHeight: 1.3,
          }}
        >
          dev
        </span>
      )}
      {pkg.version && (
        <span
          style={{
            fontSize: 10.5,
            fontFamily: 'var(--dt-font-mono)',
            fontVariantNumeric: 'tabular-nums',
            color: 'var(--dt-secondary)',
            whiteSpace: 'nowrap',
          }}
        >
          {pkg.version}
        </span>
      )}
    </span>
  </div>
);

const PackageTabPanel: React.FC<{
  meta: PackageMetaItem[];
  packages: PackageItem[];
  totalCount: number;
  search: string;
  onSearchChange: (value: string) => void;
  emptyLabel: string;
}> = ({ meta, packages, totalCount, search, onSearchChange, emptyLabel }) => {
  const runtimePackages = useMemo(
    () =>
      packages
        .filter((p) => !p.is_dev)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [packages]
  );
  const devPackages = useMemo(
    () =>
      packages
        .filter((p) => Boolean(p.is_dev))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [packages]
  );
  const showGroups = runtimePackages.length > 0 && devPackages.length > 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Unified Metadata Pills + Filter Input Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
          {meta.map((item) => (
            <span
              key={item.label}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 10px',
                borderRadius: 9999,
                background: 'var(--dt-pill-subtle-bg)',
                fontSize: 11.5,
                color: 'var(--dt-secondary)',
                whiteSpace: 'nowrap',
              }}
            >
              <span>{item.label}</span>
              <strong style={{ color: 'var(--dt-white)', fontWeight: 600 }}>
                {item.value}
              </strong>
            </span>
          ))}
        </div>

        {totalCount > 0 && (
          <div style={{ position: 'relative', width: 175, flexShrink: 0 }}>
            <Search
              size={12.5}
              style={{
                position: 'absolute',
                left: 11,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--dt-secondary)',
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter packages..."
              style={{
                width: '100%',
                height: 30,
                boxSizing: 'border-box',
                padding: '0 12px 0 30px',
                fontSize: 12,
                borderRadius: 9999,
                border: 'none',
                background: 'var(--dt-pkg-search-bg)',
                boxShadow: 'var(--dt-pkg-search-shadow)',
                color: 'var(--dt-white)',
                outline: 'none',
              }}
            />
          </div>
        )}
      </div>

      {/* Package Grid */}
      {packages.length > 0 ? (
        showGroups ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'var(--dt-secondary)',
                  letterSpacing: '0.02em',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  paddingLeft: 2,
                }}
              >
                <span>Dependencies</span>
                <span style={{ opacity: 0.7, fontVariantNumeric: 'tabular-nums' }}>
                  {runtimePackages.length}
                </span>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: 8,
                }}
              >
                {runtimePackages.map((pkg) => (
                  <PackageChip key={pkg.name} pkg={pkg} />
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'var(--dt-secondary)',
                  letterSpacing: '0.02em',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  paddingLeft: 2,
                }}
              >
                <span>Dev Dependencies</span>
                <span style={{ opacity: 0.7, fontVariantNumeric: 'tabular-nums' }}>
                  {devPackages.length}
                </span>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: 8,
                }}
              >
                {devPackages.map((pkg) => (
                  <PackageChip key={pkg.name} pkg={pkg} />
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 8,
            }}
          >
            {runtimePackages.concat(devPackages).map((pkg) => (
              <PackageChip key={pkg.name} pkg={pkg} />
            ))}
          </div>
        )
      ) : (
        <div
          style={{
            fontSize: 12.5,
            color: 'var(--dt-secondary)',
            padding: '18px 0',
            textAlign: 'center',
          }}
        >
          {emptyLabel}
        </div>
      )}
    </div>
  );
};

export const ProjectOverviewSection: React.FC<ProjectOverviewSectionProps> = ({
  project,
  overview,
  loading,
  syncing,
  onRefresh,
}) => {
  const { showToast } = useToast();

  const [readmeModalOpen, setReadmeModalOpen] = useState(false);
  const [licenseModalOpen, setLicenseModalOpen] = useState(false);
  const [packageSearch, setPackageSearch] = useState('');
  const [selectedTab, setSelectedTab] = useState<CodebaseTab>('frontend');

  const copyToClipboard = (text: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    showToast(`${label} copied to clipboard.`, 'info');
  };

  const fePackages = overview?.frontend?.packages || [];
  const bePackages = overview?.backend?.packages || [];
  const hasFrontend = Boolean(overview?.frontend?.has_frontend || fePackages.length > 0);
  const hasBackend = Boolean(overview?.backend?.primary_language || bePackages.length > 0);
  const hasReadme = Boolean(overview?.readme?.found && overview?.readme?.content);
  const hasLicense = Boolean(overview?.license?.found || overview?.license?.name);

  // Pick a sensible default tab if the selected one has no data
  const availableTabs = useMemo(() => {
    const tabs: {
      id: CodebaseTab;
      label: string;
      count?: number;
      icon: React.ReactNode;
    }[] = [];

    if (hasFrontend) {
      tabs.push({
        id: 'frontend',
        label: 'Frontend',
        count: fePackages.length,
        icon: <Code size={13.5} />,
      });
    }
    if (hasBackend) {
      tabs.push({
        id: 'backend',
        label: 'Backend',
        count: bePackages.length,
        icon: <Terminal size={13.5} />,
      });
    }
    if (hasReadme) {
      tabs.push({
        id: 'readme',
        label: 'README',
        icon: <BookOpen size={13.5} />,
      });
    }
    if (hasLicense) {
      tabs.push({
        id: 'license',
        label: 'License',
        icon: <Scale size={13.5} />,
      });
    }
    return tabs;
  }, [hasFrontend, hasBackend, hasReadme, hasLicense, fePackages.length, bePackages.length]);

  const activeTab: CodebaseTab = availableTabs.some((t) => t.id === selectedTab)
    ? selectedTab
    : availableTabs[0]?.id || 'readme';

  const query = packageSearch.trim().toLowerCase();
  const filteredFePackages = fePackages.filter((p) =>
    p.name.toLowerCase().includes(query)
  );
  const filteredBePackages = bePackages.filter((p) =>
    p.name.toLowerCase().includes(query)
  );

  // GitHub summary bar (shown only when connected)
  const rawRepoName =
    overview?.remote_git?.full_name ||
    project.github?.github_repo_name ||
    project.github_repo_name ||
    '';
  const repoFullName =
    rawRepoName
      .replace(/^https?:\/\/github\.com\//, '')
      .replace(/\.git\/?$/, '')
      .trim() || 'Repository';
  const isConnected = Boolean(
    (overview?.remote_git?.connected && overview?.remote_git?.repository_url) ||
      (project.github?.connected && project.github_repo_name?.trim())
  );
  const repoUrl =
    overview?.remote_git?.repository_url ||
    project.github?.repository_url ||
    (repoFullName !== 'Repository' ? `https://github.com/${repoFullName}` : '');
  const defaultBranch = overview?.remote_git?.default_branch || 'main';
  const latestRelease = overview?.remote_git?.latest_release_tag;
  const commitHash = overview?.remote_git?.latest_commit_hash;

  const hasAnyCodebaseInfo = availableTabs.length > 0;

  if (!isConnected && !hasAnyCodebaseInfo && !loading) {
    return null;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, height: '100%', minHeight: 0 }}>
      {/* Optional compact GitHub bar (only when GitHub repo is connected) */}
      {isConnected && (
        <div
          className="dt-card"
          style={{
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flexWrap: 'wrap' }}>
            <IconGitHub size={16} />
            {repoUrl ? (
              <a
                href={repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  fontSize: 13.5,
                  fontWeight: 600,
                  color: 'var(--dt-white)',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <span>{repoFullName}</span>
                <ExternalLink size={12} style={{ color: 'var(--dt-secondary)' }} />
              </a>
            ) : (
              <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--dt-white)' }}>
                {repoFullName}
              </span>
            )}
            <span style={{ fontSize: 12, color: 'var(--dt-secondary)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <GitBranch size={12} /> {defaultBranch}
            </span>
            {latestRelease && (
              <span style={{ fontSize: 12, color: 'var(--dt-secondary)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <GitPullRequest size={12} /> {latestRelease}
              </span>
            )}
            {commitHash && (
              <span style={{ fontSize: 12, color: 'var(--dt-secondary)', fontFamily: 'var(--dt-font-mono)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <GitCommit size={12} /> {commitHash.slice(0, 7)}
              </span>
            )}
            {typeof overview?.remote_git?.stars_count === 'number' && overview.remote_git.stars_count > 0 && (
              <span style={{ fontSize: 12, color: 'var(--dt-secondary)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Star size={12} /> {overview.remote_git.stars_count}
              </span>
            )}
          </div>

          <DTButton
            type="button"
            variant="secondary"
            size="xs"
            loading={syncing}
            icon={<RefreshCw size={12} />}
            onClick={() => onRefresh(true)}
          >
            Sync
          </DTButton>
        </div>
      )}

      {/* Single Unified Codebase Overview Box: Frontend | Backend | README | License */}
      {hasAnyCodebaseInfo && (
        <div
          className="dt-card"
          style={{
            padding: '16px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            flex: 1,
            minHeight: 0,
            overflow: 'hidden',
          }}
        >
          {/* Header + Sub-tabs */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
              paddingBottom: 12,
              borderBottom: '1px solid var(--dt-border-subtle)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 9999,
                  background: 'var(--dt-chip-bg)',
                  boxShadow: 'var(--dt-chip-shadow)',
                  border: 'none',
                  color: 'var(--dt-white)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Layers size={15} />
              </span>
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--dt-white)' }}>
                  Codebase Overview
                </h3>
                <span style={{ fontSize: 12, color: 'var(--dt-secondary)' }}>
                  {overview?.local_path_valid
                    ? 'Scanned automatically from local project folder'
                    : 'Scanned from connected repository'}
                </span>
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Codebase sections"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: 4,
                borderRadius: 9999,
                background: 'var(--dt-pill-subtle-bg)',
                border: 'none',
                flexWrap: 'wrap',
              }}
            >
              {availableTabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setSelectedTab(tab.id);
                      setPackageSearch('');
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '6px 13px',
                      borderRadius: 9999,
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: 12.5,
                      fontWeight: isActive ? 600 : 500,
                      background: isActive ? 'var(--dt-active-pill-bg)' : 'transparent',
                      color: isActive ? 'var(--dt-active-pill-fg)' : 'var(--dt-secondary)',
                      transition: 'all 0.14s ease',
                    }}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                    {typeof tab.count === 'number' && tab.count > 0 && (
                      <span
                        style={{
                          fontSize: 11,
                          opacity: isActive ? 0.75 : 0.65,
                        }}
                      >
                        ({tab.count})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Tab Body (keeps block height strictly fixed) */}
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', paddingRight: 2 }}>
          {/* Tab: Frontend */}
          {activeTab === 'frontend' && (
            <PackageTabPanel
              meta={[
                ...(overview?.frontend?.framework
                  ? [{ label: 'Framework', value: overview.frontend.framework }]
                  : []),
                ...(overview?.frontend?.build_tool
                  ? [{ label: 'Bundler', value: overview.frontend.build_tool }]
                  : []),
                ...(overview?.frontend?.package_manager
                  ? [{ label: 'Manager', value: overview.frontend.package_manager }]
                  : []),
              ]}
              packages={filteredFePackages}
              totalCount={fePackages.length}
              search={packageSearch}
              onSearchChange={setPackageSearch}
              emptyLabel="No matching frontend packages."
            />
          )}

          {/* Tab: Backend */}
          {activeTab === 'backend' && (
            <PackageTabPanel
              meta={[
                ...(overview?.backend?.primary_language
                  ? [{ label: 'Language', value: overview.backend.primary_language }]
                  : []),
                ...(overview?.backend?.framework
                  ? [{ label: 'Framework', value: overview.backend.framework }]
                  : []),
                ...(overview?.backend?.package_manager
                  ? [{ label: 'Manager', value: overview.backend.package_manager }]
                  : []),
              ]}
              packages={filteredBePackages}
              totalCount={bePackages.length}
              search={packageSearch}
              onSearchChange={setPackageSearch}
              emptyLabel="No matching backend packages."
            />
          )}

          {/* Tab: README */}
          {activeTab === 'readme' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <FileText size={14} style={{ color: 'var(--dt-secondary)' }} />
                  <strong style={{ color: 'var(--dt-white)' }}>
                    {overview?.readme?.file_name || 'README.md'}
                  </strong>
                  <span
                    style={{
                      fontSize: 11,
                      padding: '1.5px 7px',
                      borderRadius: 4,
                      border: '1px solid var(--dt-border-subtle)',
                      color: 'var(--dt-secondary)',
                    }}
                  >
                    {overview?.readme?.source || 'local'}
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--dt-secondary)' }}>
                    {overview?.readme?.word_count?.toLocaleString() || 0} words
                    {(overview?.readme?.headings?.length || 0) > 0
                      ? ` · ${overview?.readme?.headings?.length} sections`
                      : ''}
                  </span>
                </div>

                <DTButton
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={<BookOpen size={13} />}
                  onClick={() => setReadmeModalOpen(true)}
                  style={{ height: 30, padding: '0 12px', fontSize: 12 }}
                >
                  View Full README
                </DTButton>
              </div>

              {(overview?.readme?.headings?.length || 0) > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {overview!.readme!.headings.map((heading, idx) => (
                    <span
                      key={idx}
                      style={{
                        fontSize: 11.5,
                        padding: '3px 9px',
                        borderRadius: 5,
                        background: 'var(--dt-bg-subtle)',
                        border: '1px solid var(--dt-border-subtle)',
                        color: 'var(--dt-light)',
                      }}
                    >
                      {heading}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab: License */}
          {activeTab === 'license' && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Scale size={14} style={{ color: 'var(--dt-secondary)' }} />
                  <strong style={{ color: 'var(--dt-white)', fontSize: 13.5 }}>
                    {overview?.license?.name || 'Software License'}
                  </strong>
                  {overview?.license?.spdx_id && (
                    <span
                      style={{
                        fontSize: 11,
                        padding: '1.5px 7px',
                        borderRadius: 4,
                        border: '1px solid var(--dt-border-subtle)',
                        color: 'var(--dt-secondary)',
                      }}
                    >
                      {overview.license.spdx_id}
                    </span>
                  )}
                </div>
                <span style={{ fontSize: 12, color: 'var(--dt-secondary)' }}>
                  {overview?.license?.source === 'local'
                    ? 'Detected from local LICENSE file.'
                    : overview?.license?.source === 'github'
                    ? 'Detected from connected GitHub repository.'
                    : 'No standalone LICENSE file detected in the folder yet.'}
                </span>
              </div>

              <DTButton
                type="button"
                variant="outline"
                size="sm"
                icon={<Eye size={13} />}
                disabled={!overview?.license?.content}
                onClick={() => setLicenseModalOpen(true)}
                style={{ height: 30, padding: '0 12px', fontSize: 12 }}
              >
                View License Text
              </DTButton>
            </div>
          )}
          </div>
        </div>
      )}

      {/* MODAL: FULL README VIEWER */}
      <DTModal
        open={readmeModalOpen}
        onClose={() => setReadmeModalOpen(false)}
        title={`README — ${overview?.readme?.file_name || 'README.md'}`}
        maxWidth="780px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingBottom: 8,
              borderBottom: '1px solid var(--dt-border-subtle)',
            }}
          >
            <span style={{ fontSize: 12, color: 'var(--dt-secondary)' }}>
              Source: <strong>{overview?.readme?.source}</strong> ·{' '}
              {overview?.readme?.word_count?.toLocaleString() || 0} words
            </span>
            <DTButton
              type="button"
              variant="outline"
              size="sm"
              icon={<Copy size={12} />}
              onClick={() => copyToClipboard(overview?.readme?.content || '', 'README')}
            >
              Copy Content
            </DTButton>
          </div>

          <pre
            style={{
              margin: 0,
              padding: 14,
              borderRadius: 6,
              background: 'var(--dt-bg-input)',
              border: '1px solid var(--dt-border-subtle)',
              color: 'var(--dt-light)',
              fontFamily: 'var(--dt-font-mono)',
              fontSize: 12,
              lineHeight: 1.6,
              maxHeight: 500,
              overflowY: 'auto',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}
          >
            {overview?.readme?.content || 'No content.'}
          </pre>
        </div>
      </DTModal>

      {/* MODAL: FULL LICENSE VIEWER */}
      <DTModal
        open={licenseModalOpen}
        onClose={() => setLicenseModalOpen(false)}
        title={`License — ${overview?.license?.name || 'LICENSE'}`}
        maxWidth="620px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingBottom: 8,
              borderBottom: '1px solid var(--dt-border-subtle)',
            }}
          >
            <span style={{ fontSize: 12, color: 'var(--dt-secondary)' }}>
              {overview?.license?.spdx_id} · Source: {overview?.license?.source}
            </span>
            <DTButton
              type="button"
              variant="outline"
              size="sm"
              icon={<Copy size={12} />}
              onClick={() => copyToClipboard(overview?.license?.content || '', 'License')}
            >
              Copy Content
            </DTButton>
          </div>

          <pre
            style={{
              margin: 0,
              padding: 14,
              borderRadius: 6,
              background: 'var(--dt-bg-input)',
              border: '1px solid var(--dt-border-subtle)',
              color: 'var(--dt-light)',
              fontFamily: 'var(--dt-font-mono)',
              fontSize: 12,
              lineHeight: 1.6,
              maxHeight: 460,
              overflowY: 'auto',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}
          >
            {overview?.license?.content || 'No license text found.'}
          </pre>
        </div>
      </DTModal>
    </div>
  );
};
