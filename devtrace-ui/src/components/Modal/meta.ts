import type { ComponentMeta } from '../../lib/meta';

export const modalMeta: ComponentMeta = {
  name: 'Modal',
  category: 'Composites',
  description: 'Unified borderless frosted-glass dialog rendered in a portal with circular header icon chip, Escape dismissal, and clean divider-free layout.',
  files: ['Modal.tsx', 'Modal.css', 'index.ts', 'meta.ts'],
  variants: ['default'],
  sizes: ['custom maxWidth'],
  states: ['open', 'closed'],
  props: [
    { name: 'open', type: 'boolean', required: true, description: 'Controls dialog visibility.' },
    { name: 'onClose', type: '() => void', required: true, description: 'Called on Escape, backdrop click, or close button.' },
    { name: 'title', type: 'string', required: true, description: 'Accessible dialog title.' },
    { name: 'subtitle', type: 'string', description: 'Optional metadata subtitle.' },
    { name: 'icon', type: 'ReactNode', description: 'Rendered inside a circular frosted chip.' },
    { name: 'maxWidth', type: 'string', defaultValue: "'540px'", description: 'Max dialog width.' },
    { name: 'footer', type: 'ReactNode', description: 'Footer action bar.' },
  ],
  tokensUsed: [
    '--dt-color-overlay',
    '--dt-color-surface-raised',
    '--dt-color-chip',
    '--dt-color-focus-ring',
    '--dt-radius-2xl',
    '--dt-shadow-3',
    '--dt-z-modal',
  ],
  a11yNotes: [
    'Uses role="dialog", aria-modal="true", and aria-labelledby tied to the title.',
    'Closes on Escape and focuses container to avoid unwanted visual ring on the close button.',
  ],
};
