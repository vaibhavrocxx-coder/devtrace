import type { ComponentMeta } from '../../lib/meta';

export const tableMeta: ComponentMeta = {
  name: 'Table',
  category: 'Composites',
  description: 'Generic typed data table inside a borderless frosted-glass surface with tabular numbers, empty state, and keyboard-accessible row clicks.',
  files: ['Table.tsx', 'Table.css', 'index.ts', 'meta.ts'],
  variants: ['default'],
  sizes: ['md'],
  states: ['populated', 'empty', 'row-hover', 'focus-visible'],
  props: [
    { name: 'columns', type: 'TableColumn<T>[]', required: true, description: 'Column definitions with optional custom render.' },
    { name: 'data', type: 'T[]', required: true, description: 'Array of rows.' },
    { name: 'rowKey', type: '(row: T, index: number) => string | number', required: true, description: 'Unique key extractor.' },
    { name: 'onRowClick', type: '(row: T) => void', description: 'Makes rows clickable and keyboard focusable.' },
    { name: 'emptyMessage', type: 'string', defaultValue: "'No records found.'", description: 'Message rendered when data is empty.' },
    { name: 'showRowArrow', type: 'boolean', defaultValue: 'false', description: 'Shows trailing navigation arrow on clickable rows.' },
  ],
  tokensUsed: [
    '--dt-color-surface',
    '--dt-color-surface-hover',
    '--dt-color-border',
    '--dt-color-text-muted',
    '--dt-radius-xl',
    '--dt-shadow-2',
  ],
  a11yNotes: [
    'Clickable rows support Tab focus and Enter/Space activation.',
    'Numeric values use font-variant-numeric: tabular-nums.',
  ],
};
