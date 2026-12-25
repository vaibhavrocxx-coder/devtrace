import type { ComponentMeta } from '../../lib/meta';

export const buttonMeta: ComponentMeta = {
  name: 'Button',
  category: 'Primitives',
  description: 'Capsule action button with primary obsidian/pearl gradient, frosted secondary surfaces, danger tint, and built-in loading spinner.',
  files: ['Button.tsx', 'Button.css', 'index.ts', 'meta.ts'],
  variants: ['primary', 'secondary', 'outline', 'ghost', 'danger'],
  sizes: ['xs', 'sm', 'md', 'lg'],
  states: ['default', 'hover', 'focus-visible', 'active', 'disabled', 'loading'],
  props: [
    { name: 'variant', type: "'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'", defaultValue: "'primary'", description: 'Visual surface style.' },
    { name: 'size', type: "'xs' | 'sm' | 'md' | 'lg'", defaultValue: "'md'", description: 'Height and horizontal padding scale.' },
    { name: 'fullWidth', type: 'boolean', defaultValue: 'false', description: 'Expands button to fill parent width.' },
    { name: 'loading', type: 'boolean', defaultValue: 'false', description: 'Shows centered CSS spinner and disables clicks.' },
    { name: 'icon', type: 'ReactNode', description: 'Leading icon slot.' },
    { name: 'trailingIcon', type: 'ReactNode', description: 'Trailing icon slot.' },
    { name: 'disabled', type: 'boolean', defaultValue: 'false', description: 'Disables interaction and reduces opacity.' },
  ],
  tokensUsed: [
    '--dt-color-primary-btn-bg',
    '--dt-color-primary-btn-hover',
    '--dt-color-brand-foreground',
    '--dt-color-chip',
    '--dt-color-surface-raised',
    '--dt-color-danger',
    '--dt-color-danger-bg',
    '--dt-color-focus-ring',
    '--dt-radius-full',
    '--dt-shadow-1',
  ],
  a11yNotes: [
    'Defaults to type="button" so it does not accidentally submit forms.',
    'Sets aria-busy while loading and aria-disabled when disabled.',
    'Visible :focus-visible outline uses --dt-color-focus-ring.',
  ],
};
