import type { ComponentMeta } from '../../lib/meta';

export const switchMeta: ComponentMeta = {
  name: 'Switch',
  category: 'Primitives',
  description: 'Monochrome binary toggle switch with smooth thumb translation and full ARIA switch semantics.',
  files: ['Switch.tsx', 'Switch.css', 'index.ts', 'meta.ts'],
  variants: ['default'],
  sizes: ['md'],
  states: ['unchecked', 'checked', 'focus-visible', 'disabled'],
  props: [
    { name: 'checked', type: 'boolean', required: true, description: 'Current on/off state.' },
    { name: 'onChange', type: '(checked: boolean) => void', required: true, description: 'Called with next boolean value.' },
    { name: 'disabled', type: 'boolean', defaultValue: 'false', description: 'Disables interaction.' },
    { name: 'aria-label', type: 'string', description: 'Accessible label when no visible label wraps the switch.' },
  ],
  tokensUsed: [
    '--dt-color-brand',
    '--dt-color-brand-foreground',
    '--dt-color-border-strong',
    '--dt-color-surface-subtle',
    '--dt-color-focus-ring',
    '--dt-radius-full',
  ],
  a11yNotes: [
    'Uses role="switch" with aria-checked reflecting state.',
    'Supports Space and Enter activation natively as a <button>.',
  ],
};
