import type { ComponentMeta } from '../../lib/meta';

export const inputMeta: ComponentMeta = {
  name: 'Input',
  category: 'Primitives',
  description: 'Frosted-glass text input with label, required mark, leading/trailing slots, password visibility toggle, helper text, and error alert.',
  files: ['Input.tsx', 'Input.css', 'index.ts', 'meta.ts'],
  variants: ['text', 'password', 'email', 'search'],
  sizes: ['md'],
  states: ['default', 'hover', 'focus-visible', 'disabled', 'readOnly', 'error'],
  props: [
    { name: 'label', type: 'string', description: 'Visible field label linked via htmlFor.' },
    { name: 'helperText', type: 'string', description: 'Secondary hint shown when no error is present.' },
    { name: 'error', type: 'string', description: 'Error message rendered with role="alert".' },
    { name: 'leadingIcon', type: 'ReactNode', description: 'Icon placed inside left edge.' },
    { name: 'trailingElement', type: 'ReactNode', description: 'Custom trailing element slot.' },
    { name: 'rightLabelElement', type: 'ReactNode', description: 'Optional control aligned opposite the label.' },
    { name: 'readOnly', type: 'boolean', defaultValue: 'false', description: 'Shows muted surface and lock icon.' },
    { name: 'disabled', type: 'boolean', defaultValue: 'false', description: 'Disables editing.' },
  ],
  tokensUsed: [
    '--dt-color-surface',
    '--dt-color-surface-raised',
    '--dt-color-border',
    '--dt-color-focus-ring',
    '--dt-color-danger',
    '--dt-color-danger-bg',
    '--dt-radius-md',
  ],
  a11yNotes: [
    'Associates label with input via generated unique id.',
    'Sets aria-invalid and aria-errormessage when error is provided.',
    'Password visibility button includes dynamic aria-label.',
  ],
};
