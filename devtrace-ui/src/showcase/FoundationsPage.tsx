import React from 'react';
import { Bell, CircleDot, FolderKanban, Home, Layers, Settings } from 'lucide-react';
import { Badge, Button, Card } from '../components';

export const FoundationsPage: React.FC = () => (
  <>
    <div>
      <h1 className="dt-sc-page-title">Foundations</h1>
      <p className="dt-sc-page-sub">
        Typography, color hierarchy, elevation, circular iconography, and motion principles.
      </p>
    </div>

    <Card title="Typography — Inter Variable + JetBrains Mono" headerDivider>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--dt-space-3)' }}>
        <div style={{ fontSize: 'var(--dt-text-3xl)', fontWeight: 'var(--dt-weight-strong)' }}>Display / 28px · 650</div>
        <div style={{ fontSize: 'var(--dt-text-2xl)', fontWeight: 'var(--dt-weight-strong)' }}>Page Title / 24px · 650</div>
        <div style={{ fontSize: 'var(--dt-text-xl)', fontWeight: 'var(--dt-weight-semibold)' }}>Heading / 20px · 600</div>
        <div style={{ fontSize: 'var(--dt-text-md)', fontWeight: 'var(--dt-weight-semibold)' }}>Section / 14px · 600</div>
        <div style={{ fontSize: 'var(--dt-text-base)' }}>Body copy / 13px · 400 — Tabular numerals: 1,248 · 94.2%</div>
        <div className="dt-sc-mono">Mono / JetBrains Mono — #PROJ-NOVA_1 · v2.4.0</div>
      </div>
    </Card>

    <div className="dt-sc-grid-3">
      <Card title="Elevation 1" subtitle="Circular chips & buttons">
        <p style={{ margin: 0, color: 'var(--dt-color-text-muted)' }}>Used for small floating controls and icon badges.</p>
      </Card>
      <Card variant="elevated" title="Elevation 2–3" subtitle="Modals, popovers & toasts">
        <p style={{ margin: 0, color: 'var(--dt-color-text-muted)' }}>Stronger blur and softer ambient separation.</p>
      </Card>
      <Card variant="ghost" title="Ghost Surface" subtitle="Hairline container">
        <p style={{ margin: 0, color: 'var(--dt-color-text-muted)' }}>Used for subtle nested groupings with no blur stack.</p>
      </Card>
    </div>

    <div className="dt-sc-grid-2">
      <Card title="Semantic Roles" headerDivider>
        <div className="dt-sc-row">
          <Badge variant="green">Success / Completed</Badge>
          <Badge variant="amber">Warning / In-progress</Badge>
          <Badge variant="blue">Info / In-review</Badge>
          <Badge variant="red">Danger / High Priority</Badge>
          <Badge variant="slate">Neutral / Draft</Badge>
        </div>
      </Card>

      <Card title="Iconography — Lucide Outline" headerDivider>
        <div className="dt-sc-row">
          {[Home, FolderKanban, CircleDot, Bell, Layers, Settings].map((Icon, i) => (
            <span
              key={i}
              style={{
                width: 'var(--dt-space-8)',
                height: 'var(--dt-space-8)',
                borderRadius: 'var(--dt-radius-full)',
                background: 'var(--dt-color-chip)',
                boxShadow: 'var(--dt-shadow-1)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon size={16} />
            </span>
          ))}
        </div>
      </Card>
    </div>

    <Card title="Focus Ring & Interaction" subtitle="Press Tab to inspect keyboard focus indicators" headerDivider>
      <div className="dt-sc-row">
        <Button>Primary Focus Target</Button>
        <Button variant="outline">Secondary Focus Target</Button>
        <Button variant="danger">Danger Focus Target</Button>
      </div>
    </Card>
  </>
);
