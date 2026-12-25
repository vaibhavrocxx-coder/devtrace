import type { ComponentMeta } from '../../lib/meta';

export const statusBadgeMeta: ComponentMeta = {
  name: 'StatusBadge',
  category: 'Primitives',
  description: 'DevTrace workflow status pill with bespoke progressive-ring SVG icons for Draft, In-progress, In-review, and Completed.',
  files: ['StatusBadge.tsx', 'StatusBadge.css', 'index.ts', 'meta.ts'],
  variants: ['Draft', 'In-progress', 'In-review', 'Completed'],
  sizes: ['pill', 'iconOnly'],
  states: ['default', 'clickable', 'focus-visible'],
  props: [
    { name: 'status', type: 'string', required: true, description: 'Status string mapped to Draft, In-progress, In-review, or Completed.' },
    { name: 'iconOnly', type: 'boolean', defaultValue: 'false', description: 'Renders only the circular icon with tooltip and aria-label.' },
    { name: 'onClick', type: 'MouseEventHandler', description: 'Makes the pill interactive with role="button".' },
  ],
  tokensUsed: [
    '--dt-color-surface-subtle',
    '--dt-color-warning-bg',
    '--dt-color-info-bg',
    '--dt-color-success-bg',
    '--dt-color-brand-foreground',
    '--dt-color-focus-ring',
    '--dt-radius-full',
  ],
  a11yNotes: [
    'Sets aria-label when iconOnly is true so screen readers announce the status.',
    'Decorative SVG icons include aria-hidden="true".',
  ],
};
