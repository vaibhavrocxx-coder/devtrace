import type { ComponentMeta } from '../../lib/meta';

export const textareaMeta: ComponentMeta = {
  name: 'Textarea',
  category: 'Primitives',
  description: 'Multi-line frosted-glass input sharing Input field semantics, label, helper text, and error handling.',
  files: ['Textarea.tsx', 'Textarea.css', 'index.ts', 'meta.ts'],
  variants: ['default'],
  sizes: ['md'],
  states: ['default', 'hover', 'focus-visible', 'disabled', 'error'],
  props: [
    { name: 'label', type: 'string', description: 'Visible field label.' },
    { name: 'helperText', type: 'string', description: 'Optional secondary description.' },
    { name: 'error', type: 'string', description: 'Validation message rendered with role="alert".' },
    { name: 'rows', type: 'number', defaultValue: '4', description: 'Initial visible rows.' },
    { name: 'disabled', type: 'boolean', defaultValue: 'false', description: 'Disables editing.' },
  ],
  tokensUsed: [
    '--dt-color-surface',
    '--dt-color-surface-raised',
    '--dt-color-border',
    '--dt-color-focus-ring',
    '--dt-color-danger',
    '--dt-leading-relaxed',
  ],
  a11yNotes: [
    'Links label to textarea via generated id.',
    'Sets aria-invalid and aria-errormessage on validation error.',
  ],
};
