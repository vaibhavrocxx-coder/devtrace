import type { ComponentMeta } from '../../lib/meta';

export const skeletonMeta: ComponentMeta = {
  name: 'Skeleton',
  category: 'Primitives',
  description: 'Animated shimmer loading placeholder harmonized with both light and dark frosted surfaces.',
  files: ['Skeleton.tsx', 'Skeleton.css', 'index.ts', 'meta.ts'],
  variants: ['rows', 'card', 'minimal'],
  sizes: ['auto'],
  states: ['loading'],
  props: [
    { name: 'variant', type: "'rows' | 'card' | 'minimal'", defaultValue: "'rows'", description: 'Layout shape of the placeholder.' },
    { name: 'rows', type: 'number', defaultValue: '4', description: 'Row count for rows variant.' },
  ],
  tokensUsed: [
    '--dt-color-surface-subtle',
    '--dt-color-surface-hover',
    '--dt-radius-xs',
    '--dt-duration-slow',
  ],
  a11yNotes: [
    'Sets aria-busy="true" and aria-label="Loading..." on the container.',
  ],
};
