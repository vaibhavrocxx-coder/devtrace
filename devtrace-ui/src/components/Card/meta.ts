import type { ComponentMeta } from '../../lib/meta';

export const cardMeta: ComponentMeta = {
  name: 'Card',
  category: 'Layout',
  description: 'Borderless frosted-glass container with optional circular icon chip, header actions, collapsible toggle, and danger accent.',
  files: ['Card.tsx', 'Card.css', 'index.ts', 'meta.ts'],
  variants: ['default', 'elevated', 'ghost', 'danger'],
  sizes: ['md'],
  states: ['default', 'clickable', 'collapsed', 'focus-visible'],
  props: [
    { name: 'variant', type: "'default' | 'elevated' | 'ghost' | 'danger'", defaultValue: "'default'", description: 'Glass surface elevation.' },
    { name: 'title', type: 'ReactNode', description: 'Card heading.' },
    { name: 'subtitle', type: 'ReactNode', description: 'Secondary heading caption.' },
    { name: 'icon', type: 'ReactNode', description: 'Icon rendered in a circular frosted chip.' },
    { name: 'actions', type: 'ReactNode', description: 'Trailing header actions.' },
    { name: 'clickable', type: 'boolean', defaultValue: 'false', description: 'Enables hover lift and keyboard button semantics.' },
    { name: 'collapsible', type: 'boolean', defaultValue: 'false', description: 'Shows a circular collapse toggle button.' },
    { name: 'headerDivider', type: 'boolean', defaultValue: 'false', description: 'Adds a soft divider under the header.' },
  ],
  tokensUsed: [
    '--dt-color-surface',
    '--dt-color-surface-raised',
    '--dt-color-chip',
    '--dt-color-border',
    '--dt-color-danger',
    '--dt-radius-xl',
    '--dt-shadow-2',
  ],
  a11yNotes: [
    'Interactive cards expose role="button", tabIndex=0, and Enter/Space activation.',
    'Collapse toggle exposes aria-expanded and aria-label.',
  ],
};
