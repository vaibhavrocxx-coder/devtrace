import React, { useState } from 'react';
import { Layers, Plus, Sparkles } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  IconGitHub,
  Input,
  Modal,
  Select,
  Skeleton,
  StatusBadge,
  Switch,
  Table,
  Textarea,
  Toast,
} from '../components';
import type { ComponentMeta } from '../lib/meta';

export const ComponentPage: React.FC<{ meta: ComponentMeta }> = ({ meta }) => {
  const [selectVal, setSelectVal] = useState('in-progress');
  const [checked, setChecked] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const renderDemo = () => {
    switch (meta.name) {
      case 'Button':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--dt-space-4)' }}>
            <div className="dt-sc-row">
              <Button variant="primary" icon={<Plus size={14} />}>Add Project</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">Delete</Button>
            </div>
            <div className="dt-sc-row">
              <Button size="xs">XS</Button>
              <Button size="sm">SM</Button>
              <Button size="md">MD</Button>
              <Button size="lg">LG</Button>
              <Button loading>Saving</Button>
              <Button disabled>Disabled</Button>
            </div>
          </div>
        );
      case 'Badge':
        return (
          <div className="dt-sc-row">
            <Badge>Default</Badge>
            <Badge variant="solid">Solid</Badge>
            <Badge variant="outline">Outline</Badge>
            <Badge variant="muted">Muted</Badge>
            <Badge variant="red">High</Badge>
            <Badge variant="amber">Medium</Badge>
            <Badge variant="green">Low</Badge>
            <Badge variant="blue" icon={<Sparkles size={11} />}>Feature</Badge>
          </div>
        );
      case 'StatusBadge':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--dt-space-3)' }}>
            <div className="dt-sc-row">
              <StatusBadge status="Draft" />
              <StatusBadge status="In-progress" />
              <StatusBadge status="In-review" />
              <StatusBadge status="Completed" />
            </div>
            <div className="dt-sc-row">
              <StatusBadge status="Draft" iconOnly />
              <StatusBadge status="In-progress" iconOnly />
              <StatusBadge status="In-review" iconOnly />
              <StatusBadge status="Completed" iconOnly />
            </div>
          </div>
        );
      case 'Input':
        return (
          <div className="dt-sc-grid-2">
            <Input label="Project Name" placeholder="e.g. Aura Analytics" helperText="Shown across workspace cards." />
            <Input label="Password" type="password" defaultValue="secret123" />
            <Input label="Project ID" readOnly defaultValue="PROJ-NOVA" />
            <Input label="Repository" error="Enter a valid owner/repo slug." defaultValue="invalid" />
          </div>
        );
      case 'Textarea':
        return (
          <div className="dt-sc-grid-2">
            <Textarea label="Description" placeholder="Describe the issue..." helperText="Markdown supported." />
            <Textarea label="Notes" error="Description is required." />
          </div>
        );
      case 'Select':
        return (
          <div style={{ maxWidth: 280 }}>
            <Select
              label="Issue Status"
              value={selectVal}
              onChange={setSelectVal}
              options={[
                { value: 'draft', label: 'Draft' },
                { value: 'in-progress', label: 'In-progress' },
                { value: 'in-review', label: 'In-review' },
                { value: 'completed', label: 'Completed' },
              ]}
            />
          </div>
        );
      case 'Switch':
        return (
          <div className="dt-sc-row">
            <Switch checked={checked} onChange={setChecked} aria-label="Enable notifications" />
            <span>{checked ? 'Enabled' : 'Disabled'}</span>
            <Switch checked={false} disabled onChange={() => {}} aria-label="Disabled switch" />
          </div>
        );
      case 'Card':
        return (
          <div className="dt-sc-grid-2">
            <Card title="Project Overview" subtitle="Borderless frosted glass" icon={<Layers size={16} />} collapsible headerDivider>
              <p style={{ margin: 0, color: 'var(--dt-color-text-secondary)' }}>Collapsible card content with circular chip.</p>
            </Card>
            <Card variant="danger" title="Danger Zone" subtitle="Irreversible action">
              <Button variant="danger" size="sm">Delete Project</Button>
            </Card>
          </div>
        );
      case 'Modal':
        return (
          <>
            <Button onClick={() => setModalOpen(true)}>Open Modal</Button>
            <Modal
              open={modalOpen}
              onClose={() => setModalOpen(false)}
              title="System Architecture"
              subtitle="Clean divider-free glass modal"
              icon={<Layers size={16} />}
              footer={
                <>
                  <Button variant="danger" size="sm" onClick={() => setModalOpen(false)}>Delete</Button>
                  <Button variant="primary" size="sm" onClick={() => setModalOpen(false)}>Close</Button>
                </>
              }
            >
              <p style={{ margin: 0, color: 'var(--dt-color-text-secondary)' }}>
                Matches DevTrace&apos;s unified borderless frosted dialog pattern.
              </p>
            </Modal>
          </>
        );
      case 'Table':
        return (
          <Table
            data={[
              { id: 'PROJ-NOVA_1', title: 'Implement Inter Variable tokens', status: 'In-progress', due: '23 Dec' },
              { id: 'PROJ-SYNC_2', title: 'Benchmark concurrent sync worker', status: 'In-review', due: '08 Jan' },
              { id: 'PROJ-DOGJ_1', title: 'Polish dark-mode table header', status: 'Completed', due: '21 Dec' },
            ]}
            rowKey={(r) => r.id}
            showRowArrow
            onRowClick={() => {}}
            columns={[
              { key: 'id', header: 'ID', render: (r) => <span className="dt-sc-mono">#{r.id}</span> },
              { key: 'title', header: 'Title' },
              { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
              { key: 'due', header: 'Due', align: 'right' },
            ]}
          />
        );
      case 'Skeleton':
        return (
          <div className="dt-sc-grid-2">
            <Card title="Rows Variant"><Skeleton variant="rows" rows={3} /></Card>
            <Card title="Card Variant"><Skeleton variant="card" /></Card>
          </div>
        );
      case 'EmptyState':
        return (
          <EmptyState
            title="No issues found"
            description="Create your first issue to start tracking work in this workspace."
            action={<Button size="sm" icon={<Plus size={14} />}>Add Issue</Button>}
          />
        );
      case 'ErrorState':
        return <ErrorState message="Unable to reach the workspace API." onRetry={() => {}} />;
      case 'Toast':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--dt-space-3)', alignItems: 'flex-start' }}>
            <Toast type="info" message="Notification preferences updated." onDismiss={() => {}} />
            <Toast type="success" message="Project created successfully." onDismiss={() => {}} />
            <Toast type="error" message="Failed to save changes." onDismiss={() => {}} />
          </div>
        );
      case 'IconGitHub':
        return (
          <div className="dt-sc-row">
            <IconGitHub size={16} />
            <IconGitHub size={24} />
            <IconGitHub size={32} />
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <div>
        <h1 className="dt-sc-page-title">{meta.name}</h1>
        <p className="dt-sc-page-sub">{meta.description}</p>
      </div>

      <Card title="Live Preview" headerDivider>
        {renderDemo()}
      </Card>

      <Card title="Usage Snippet" headerDivider>
        <pre className="dt-sc-code">{`import { ${meta.name} } from './components/${meta.name}';`}</pre>
      </Card>

      <Card title="Props" headerDivider>
        <Table
          data={meta.props}
          rowKey={(p) => p.name}
          columns={[
            { key: 'name', header: 'Prop', render: (p) => <span className="dt-sc-mono">{p.name}</span> },
            { key: 'type', header: 'Type', render: (p) => <span className="dt-sc-mono">{p.type}</span> },
            { key: 'defaultValue', header: 'Default', render: (p) => p.defaultValue || '—' },
            { key: 'description', header: 'Description' },
          ]}
        />
      </Card>

      <div className="dt-sc-grid-2">
        <Card title="Accessibility" headerDivider>
          <ul style={{ margin: 0, paddingLeft: 'var(--dt-space-5)', color: 'var(--dt-color-text-secondary)' }}>
            {meta.a11yNotes.map((note, i) => <li key={i}>{note}</li>)}
          </ul>
        </Card>
        <Card title="Tokens Used" headerDivider>
          <div className="dt-sc-row">
            {meta.tokensUsed.map((t) => <Badge key={t} variant="muted">{t}</Badge>)}
          </div>
        </Card>
      </div>
    </>
  );
};
