import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const tokens = JSON.parse(fs.readFileSync(path.join(root, 'tokens/tokens.json'), 'utf8'));

function resolveToken(value) {
  if (typeof value !== 'string') return value;
  const match = value.match(/^\{([^}]+)\}$/);
  if (!match) return value;
  const parts = match[1].split('.');
  let cur = tokens;
  for (const p of parts) cur = cur?.[p];
  return resolveToken(cur);
}

function parseHex(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [
    parseInt(full.slice(0, 2), 16) / 255,
    parseInt(full.slice(2, 4), 16) / 255,
    parseInt(full.slice(4, 6), 16) / 255,
  ];
}

function luminance([r, g, b]) {
  const f = (v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function contrast(fgHex, bgHex) {
  const l1 = luminance(parseHex(fgHex));
  const l2 = luminance(parseHex(bgHex));
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

const pairs = [
  ['text', 'bg', 4.5],
  ['text', 'surface-solid', 4.5],
  ['text-secondary', 'bg', 4.5],
  ['text-secondary', 'surface-solid', 4.5],
  ['text-muted', 'bg', 4.5],
  ['text-muted', 'surface-solid', 4.5],
  ['brand-foreground', 'brand', 4.5],
  ['success', 'surface-solid', 4.5],
  ['warning', 'surface-solid', 4.5],
  ['danger', 'surface-solid', 4.5],
  ['info', 'surface-solid', 4.5],
  ['focus-ring', 'bg', 3.0],
];

const rows = [];
let failed = false;

for (const theme of ['light', 'dark']) {
  for (const [fgName, bgName, min] of pairs) {
    const fg = resolveToken(tokens.semantic.color[fgName][theme]);
    const bg = resolveToken(tokens.semantic.color[bgName][theme]);
    const ratio = contrast(fg, bg);
    const ok = ratio >= min;
    if (!ok) failed = true;
    rows.push(`| ${theme} | \`${fgName}\` (${fg}) | \`${bgName}\` (${bg}) | ${ratio.toFixed(2)}:1 | >= ${min}:1 | ${ok ? 'PASS' : 'FAIL'} |`);
  }
}

const md = `# Contrast Audit Report

Computed by \`scripts/check-contrast.mjs\` against \`tokens/tokens.json\`.

| Theme | Foreground | Background | Ratio | Threshold | Status |
| --- | --- | --- | --- | --- | --- |
${rows.join('\n')}

Overall: **${failed ? 'FAIL' : 'PASS'}**
`;

fs.mkdirSync(path.join(root, 'audit'), { recursive: true });
fs.writeFileSync(path.join(root, 'audit/contrast.md'), md, 'utf8');
console.log(md);
if (failed) process.exit(1);
