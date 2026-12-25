export interface PropMeta {
  name: string;
  type: string;
  defaultValue?: string;
  required?: boolean;
  description: string;
}

export interface ComponentMeta {
  name: string;
  category: 'Primitives' | 'Layout' | 'Composites' | 'App-specific';
  description: string;
  files: string[];
  props: PropMeta[];
  variants: string[];
  sizes: string[];
  states: string[];
  tokensUsed: string[];
  a11yNotes: string[];
}
