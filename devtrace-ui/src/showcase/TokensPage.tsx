import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { tokens } from '../../tokens/tokens';
import { Button, Card, Table } from '../components';

function resolveVal(val: string): string {
  const m = val.match(/^\{([^}]+)\}$/);
  if (!m) return val;
  let cur: unknown = tokens;
  for (const k of m[1].split('.')) {
    cur = (cur as Record<string, unknown>)?.[k];
  }
  return typeof cur === 'string' ? resolveVal(cur) : val;
}

export const TokensPage: React.FC = () => {
  const [copied, setCopied] = useState<string | null>(null);

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1400);
  };

  const colorRows = Object.entries(tokens.semantic.color).map(([name, vals]) => ({
    name: `--dt-color-${name}`,
    light: resolveVal(vals.light),
    dark: resolveVal(vals.dark),
    previewVar: `var(--dt-color-${name})`,
  }));

  const spaceRows = Object.entries(tokens.primitive.space).map(([name, val]) => ({
    name: `--dt-space-${name}`,
    value: val,
  }));

  const radiusRows = Object.entries(tokens.primitive.radius).map(([name, val]) => ({
    name: `--dt-radius-${name}`,
    value: val,
  }));

  return (
    <>
      <div className="dt-sc-row" style={{ justifyContent: 'space-between' }}>
        <div>
          <h1 className="dt-sc-page-title">Design Tokens</h1>
          <p className="dt-sc-page-sub">
            Single source of truth from tokens.json. Every swatch updates live with the theme toggle.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          icon={copied === '__json' ? <Check size={14} /> : <Copy size={14} />}
          onClick={() => copyText(JSON.stringify(tokens, null, 2), '__json')}
        >
          {copied === '__json' ? 'Copied JSON' : 'Copy tokens.json'}
        </Button>
      </div>

      <Card title="Semantic Color Tokens" subtitle={`${colorRows.length} theme-paired tokens`} headerDivider>
        <Table
          data={colorRows}
          rowKey={(r) => r.name}
          columns={[
            { key: 'name', header: 'Token', render: (r) => <span className="dt-sc-mono">{r.name}</span> },
            { key: 'light', header: 'Light', render: (r) => <span className="dt-sc-mono">{r.light}</span> },
            { key: 'dark', header: 'Dark', render: (r) => <span className="dt-sc-mono">{r.dark}</span> },
            {
              key: 'preview',
              header: 'Live Swatch',
              render: (r) => (
                <div className="dt-sc-row">
                  <span className="dt-sc-swatch" style={{ background: r.previewVar }} />
                  <Button
                    variant="ghost"
                    size="xs"
                    icon={copied === r.name ? <Check size={12} /> : <Copy size={12} />}
                    onClick={() => copyText(`var(${r.name})`, r.name)}
                  >
                    {copied === r.name ? 'Copied' : 'Copy'}
                  </Button>
                </div>
              ),
            },
          ]}
        />
      </Card>

      <div className="dt-sc-grid-2">
        <Card title="Spacing Scale" subtitle="4px base grid" headerDivider>
          <Table
            data={spaceRows}
            rowKey={(r) => r.name}
            columns={[
              { key: 'name', header: 'Token', render: (r) => <span className="dt-sc-mono">{r.name}</span> },
              { key: 'value', header: 'Value', render: (r) => <span className="dt-sc-mono">{r.value}</span> },
              {
                key: 'bar',
                header: 'Sample',
                render: (r) => (
                  <div
                    style={{
                      height: 'var(--dt-space-2)',
                      width: r.value,
                      background: 'var(--dt-color-brand)',
                      borderRadius: 'var(--dt-radius-full)',
                    }}
                  />
                ),
              },
            ]}
          />
        </Card>

        <Card title="Radius Scale" subtitle="Consistent corner progression" headerDivider>
          <Table
            data={radiusRows}
            rowKey={(r) => r.name}
            columns={[
              { key: 'name', header: 'Token', render: (r) => <span className="dt-sc-mono">{r.name}</span> },
              { key: 'value', header: 'Value', render: (r) => <span className="dt-sc-mono">{r.value}</span> },
              {
                key: 'sample',
                header: 'Sample',
                render: (r) => (
                  <div
                    style={{
                      width: 'var(--dt-space-8)',
                      height: 'var(--dt-space-6)',
                      background: 'var(--dt-color-surface-subtle)',
                      border: 'var(--dt-border-1) solid var(--dt-color-border-strong)',
                      borderRadius: r.value,
                    }}
                  />
                ),
              },
            ]}
          />
        </Card>
      </div>
    </>
  );
};
