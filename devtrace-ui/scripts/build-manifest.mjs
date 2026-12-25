import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const componentsDir = path.join(root, 'src', 'components');
const tokens = JSON.parse(fs.readFileSync(path.join(root, 'tokens', 'tokens.json'), 'utf8'));

function parseMetaFile(content) {
  const getStr = (key) => {
    const m = content.match(new RegExp(`${key}:\\s*'([^']*)'`));
    return m ? m[1] : '';
  };
  const getArr = (key) => {
    const m = content.match(new RegExp(`${key}:\\s*\\[([\\s\\S]*?)\\]`));
    if (!m) return [];
    return [...m[1].matchAll(/'([^']*)'/g)].map((x) => x[1]);
  };
  const getProps = () => {
    const m = content.match(/props:\s*\[([\s\S]*?)\],\s*\n/);
    if (!m) return [];
    const objs = [...m[1].matchAll(/\{([^{}]+)\}/g)];
    return objs.map((o) => {
      const s = o[1];
      const field = (k) => {
        const fm = s.match(new RegExp(`${k}:\\s*'([^']*)'`));
        return fm ? fm[1] : undefined;
      };
      return {
        name: field('name') || '',
        type: field('type') || '',
        defaultValue: field('defaultValue'),
        required: /required:\s*true/.test(s) || undefined,
        description: field('description') || '',
      };
    });
  };
  return {
    name: getStr('name'),
    category: getStr('category'),
    description: getStr('description'),
    files: getArr('files'),
    props: getProps(),
    variants: getArr('variants'),
    sizes: getArr('sizes'),
    states: getArr('states'),
    tokensUsed: getArr('tokensUsed'),
    a11y: getArr('a11yNotes'),
  };
}

const dirs = fs
  .readdirSync(componentsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

const components = [];
for (const dir of dirs) {
  const metaPath = path.join(componentsDir, dir, 'meta.ts');
  if (!fs.existsSync(metaPath)) continue;
  const parsed = parseMetaFile(fs.readFileSync(metaPath, 'utf8'));
  components.push(parsed);
}

const manifest = {
  name: tokens.meta.name,
  version: tokens.meta.version,
  stack: {
    framework: 'React 19',
    language: 'TypeScript 5.7',
    bundler: 'Vite 6',
    styling: 'CSS Custom Properties (no Tailwind)',
    icons: 'lucide-react',
  },
  themeStrategy: {
    attribute: 'data-theme',
    themes: tokens.meta.themes,
    storageKey: 'dt-theme',
    systemFallback: 'prefers-color-scheme: dark',
  },
  tokens: {
    file: 'tokens/tokens.json',
    css: 'tokens/tokens.css',
    categories: ['primitive.color', 'primitive.space', 'primitive.radius', 'primitive.font', 'semantic.color', 'semantic.shadow'],
  },
  components,
  showcase: {
    routes: ['#/foundations', '#/tokens', '#/unified', ...components.map((c) => `#/components/${c.name}`)],
  },
};

fs.writeFileSync(path.join(root, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log(`Generated manifest.json with ${components.length} components.`);
