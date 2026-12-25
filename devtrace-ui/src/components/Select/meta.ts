import type { ComponentMeta } from '../../lib/meta';

export const selectMeta: ComponentMeta = {
  name: 'Select',
  category: 'Primitives',
  description: 'Accessible portaled dropdown select with frosted glass menu, optional item icons, and full keyboard navigation.',
  files: ['Select.tsx', 'Select.css', 'index.ts', 'meta.ts'],
  variants: ['default'],
  sizes: ['md'],
  states: ['default', 'open', 'hover', 'focus-visible', 'disabled', 'error'],
  props: [
    { name: 'label', type: 'string', description: 'Visible field label.' },
    { name: 'options', type: 'SelectOption[]', required: true, description: 'Array of { value, label, disabled?, icon? }.' },
    { name: 'value', type: 'string', description: 'Currently selected option value.' },
    { name: 'onChange', type: '(value: string) => void', description: 'Called when an option is selected.' },
    { name: 'error', type: 'string', description: 'Validation error message.' },
    { name: 'helperText', type: 'string', description: 'Secondary hint text.' },
    { name: 'disabled', type: 'boolean', defaultValue: 'false', description: 'Disables opening the menu.' },
  ],
  tokensUsed: [
    '--dt-color-surface',
    '--dt-color-surface-raised',
    '--dt-color-surface-hover',
    '--dt-color-focus-ring',
    '--dt-shadow-3',
    '--dt-z-tooltip',
  ],
  a11yNotes: [
    'Implements role="combobox" + portaled role="listbox" with aria-expanded and aria-selected.',
    'Supports ArrowUp, ArrowDown, Enter, Space, and Escape keys.',
  ],
};
