import type { ComponentMeta } from '../../lib/meta';

export const badgeMeta: ComponentMeta = {
  name: 'Badge',
  category: 'Primitives',
  description: 'Compact capsule label for metadata, priorities, issue types, and semantic counts.',
  files: ['Badge.tsx', 'Badge.css', 'index.ts', 'meta.ts'],
  variants: ['default', 'solid', 'outline', 'muted', 'red', 'blue', 'amber', 'green', 'slate'],
  sizes: ['sm'],
  states: ['default'],
  props: [
    { name: 'variant', type: "'default' | 'solid' | 'outline' | 'muted' | 'red' | 'blue' | 'amber' | 'green' | 'slate'", defaultValue: "'default'", description: 'Semantic or neutral tone.' },
    { name: 'icon', type: 'ReactNode', description: 'Optional leading icon.' },
  ],
  tokensUsed: [
    '--dt-color-surface-subtle',
    '--dt-color-border',
    '--dt-color-danger-bg',
    '--dt-color-info-bg',
    '--dt-color-warning-bg',
    '--dt-color-success-bg',
    '--dt-radius-full',
  ],
  a11yNotes: [
    'Always pair semantic color with explicit text or icon; never communicate meaning by color alone.',
  ],
};
