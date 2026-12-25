import type { ComponentMeta } from '../../lib/meta';

export const emptyStateMeta: ComponentMeta = {
  name: 'EmptyState',
  category: 'Composites',
  description: 'Centered placeholder with circular frosted icon chip, message, and optional call-to-action for empty lists or filtered views.',
  files: ['EmptyState.tsx', 'EmptyState.css', 'index.ts', 'meta.ts'],
  variants: ['default'],
  sizes: ['md'],
  states: ['empty'],
  props: [
    { name: 'title', type: 'string', required: true, description: 'Short headline.' },
    { name: 'description', type: 'string', description: 'Helpful next-step copy.' },
    { name: 'icon', type: 'ReactNode', description: 'Optional icon inside circular chip.' },
    { name: 'action', type: 'ReactNode', description: 'Optional button or link slot.' },
  ],
  tokensUsed: [
    '--dt-color-chip',
    '--dt-color-text',
    '--dt-color-text-muted',
    '--dt-radius-full',
    '--dt-shadow-1',
  ],
  a11yNotes: [
    'Icon chip is marked aria-hidden="true".',
  ],
};
