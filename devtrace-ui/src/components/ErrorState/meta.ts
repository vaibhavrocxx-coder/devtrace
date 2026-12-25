import type { ComponentMeta } from '../../lib/meta';

export const errorStateMeta: ComponentMeta = {
  name: 'ErrorState',
  category: 'Composites',
  description: 'Inline alert state for failed requests or empty error views with an optional retry action.',
  files: ['ErrorState.tsx', 'index.ts', 'meta.ts'],
  variants: ['default'],
  sizes: ['md'],
  states: ['error'],
  props: [
    { name: 'message', type: 'string', required: true, description: 'Error description shown to the user.' },
    { name: 'onRetry', type: '() => void', description: 'Optional retry callback rendered as an outline Button.' },
    { name: 'retryLabel', type: 'string', defaultValue: "'Try again'", description: 'Label for the retry button.' },
  ],
  tokensUsed: [
    '--dt-color-danger',
    '--dt-color-danger-bg',
    '--dt-radius-full',
  ],
  a11yNotes: [
    'Uses role="alert" so assistive technology announces errors immediately.',
  ],
};
