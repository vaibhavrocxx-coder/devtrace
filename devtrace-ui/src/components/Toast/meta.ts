import type { ComponentMeta } from '../../lib/meta';

export const toastMeta: ComponentMeta = {
  name: 'Toast',
  category: 'Composites',
  description: 'Bottom-center floating frosted-glass pill notification with slide-up enter and slide-down exit animation.',
  files: ['Toast.tsx', 'Toast.css', 'index.ts', 'meta.ts'],
  variants: ['info', 'success', 'error'],
  sizes: ['pill'],
  states: ['default', 'closing'],
  props: [
    { name: 'type', type: "'info' | 'success' | 'error'", defaultValue: "'info'", description: 'Icon tone.' },
    { name: 'message', type: 'string', required: true, description: 'Short status message.' },
    { name: 'closing', type: 'boolean', defaultValue: 'false', description: 'Triggers exit slide-down animation.' },
    { name: 'onDismiss', type: '() => void', description: 'Optional dismiss button handler.' },
  ],
  tokensUsed: [
    '--dt-color-toast-bg',
    '--dt-color-toast-text',
    '--dt-color-success-bg',
    '--dt-color-danger-bg',
    '--dt-radius-full',
    '--dt-shadow-3',
    '--dt-z-toast',
  ],
  a11yNotes: [
    'Uses role="status" and aria-live="polite" for non-intrusive announcements.',
    'Dismiss button includes aria-label="Dismiss notification".',
  ],
};
