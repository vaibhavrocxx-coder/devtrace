import React, { useState } from 'react';
import { CheckCircle2, CircleDot, FolderKanban, Plus, TrendingUp } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Skeleton,
  StatusBadge,
  Switch,
  Table,
  Textarea,
} from '../components';

export const UnifiedPage: React.FC = () => {
  const [notify, setNotify] = useState(true);
  const [viewMode, setViewMode] = useState<'ready' | 'loading' | 'empty' | 'error'>('ready');

  return (
    <>
      <div>
        <h1 className="dt-sc-page-title">Unified UI Screens</h1>
        <p className="dt-sc-page-sub">
          Realistic DevTrace screens composed exclusively from kit components and tokens.
        </p>
      </div>

      {/* Screen 1: Dashboard KPI + Recent Issues */}
      <div className="dt-sc-grid-4">
        {[
          { label: 'Total Projects', val: '6', icon: <FolderKanban size={16} /> },
          { label: 'Total Issues', val: '11', icon: <CircleDot size={16} /> },
          { label: 'In Progress', val: '3', icon: <TrendingUp size={16} /> },
          { label: 'Completed', val: '4', icon: <CheckCircle2 size={16} /> },
        ].map((stat) => (
          <Card key={stat.label} title={<span className="dt-sc-kpi">{stat.val}</span>} subtitle={stat.label} icon={stat.icon} />
        ))}
      </div>

      <Card
        title="Recent Issues"
        headerDivider
        actions={
          <div className="dt-sc-row">
            {(['ready', 'loading', 'empty', 'error'] as const).map((m) => (
              <Button key={m} size="xs" variant={viewMode === m ? 'primary' : 'outline'} onClick={() => setViewMode(m)}>
                {m}
              </Button>
            ))}
          </div>
        }
      >
        {viewMode === 'loading' && <Skeleton variant="rows" rows={3} />}
        {viewMode === 'empty' && (
          <EmptyState
            title="No issues match this filter"
            description="Try resetting filters or create a new issue."
            action={<Button size="sm" icon={<Plus size={14} />}>Add Issue</Button>}
          />
        )}
        {viewMode === 'error' && (
          <ErrorState message="Failed to load issues from server." onRetry={() => setViewMode('ready')} />
        )}
        {viewMode === 'ready' && (
          <Table
            data={[
              { id: 'PROJ-NOVA_1', title: 'Implement Inter Variable optical size tokens', project: 'Nova Design System', priority: 'High', status: 'In-progress', due: '23 Dec' },
              { id: 'PROJ-AURA_1', title: 'Streaming WebSocket aggregation buffer', project: 'Aura Analytics', priority: 'Medium', status: 'In-review', due: '24 Dec' },
              { id: 'PROJ-FLUX_1', title: 'Duplicate webhook retry race condition', project: 'Flux Payments', priority: 'Low', status: 'Completed', due: '25 Dec' },
            ]}
            rowKey={(r) => r.id}
            showRowArrow
            onRowClick={() => {}}
            columns={[
              { key: 'id', header: 'ID', render: (r) => <span className="dt-sc-mono">#{r.id}</span> },
              { key: 'title', header: 'Title' },
              { key: 'project', header: 'Project' },
              {
                key: 'priority',
                header: 'Priority',
                render: (r) => (
                  <Badge variant={r.priority === 'High' ? 'red' : r.priority === 'Medium' ? 'amber' : 'green'}>
                    {r.priority}
                  </Badge>
                ),
              },
              { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
              { key: 'due', header: 'Due', align: 'right' },
            ]}
          />
        )}
      </Card>

      {/* Screen 2: Settings Form */}
      <Card title="Workspace Settings" subtitle="Composed form screen with validation & switch" headerDivider>
        <div className="dt-sc-grid-2">
          <Input label="Workspace Name" defaultValue="DevTrace Local" />
          <Input label="Local Repo Path" error="Folder path must exist on disk." defaultValue="/invalid/path" />
        </div>
        <div style={{ marginTop: 'var(--dt-space-4)' }}>
          <Textarea label="Default Issue Template" placeholder="Steps to reproduce..." />
        </div>
        <div className="dt-sc-row" style={{ justifyContent: 'space-between', marginTop: 'var(--dt-space-4)' }}>
          <div className="dt-sc-row">
            <Switch checked={notify} onChange={setNotify} aria-label="Email notifications" />
            <span>Email notifications ({notify ? 'On' : 'Off'})</span>
          </div>
          <Button variant="primary" size="sm">Save Changes</Button>
        </div>
      </Card>
    </>
  );
};
