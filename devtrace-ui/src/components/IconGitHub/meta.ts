import type { ComponentMeta } from '../../lib/meta';

export const iconGitHubMeta: ComponentMeta = {
  name: 'IconGitHub',
  category: 'App-specific',
  description: 'Minimal outline GitHub brand mark used for repository connections and metadata.',
  files: ['IconGitHub.tsx', 'index.ts', 'meta.ts'],
  variants: ['outline'],
  sizes: ['custom numeric size'],
  states: ['default'],
  props: [
    { name: 'size', type: 'number', defaultValue: '16', description: 'Width and height in pixels.' },
    { name: 'className', type: 'string', description: 'Optional CSS class.' },
  ],
  tokensUsed: ['currentColor'],
  a11yNotes: ['Marked aria-hidden="true"; label parent control when used alone.'],
};
