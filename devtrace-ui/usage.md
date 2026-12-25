# DevTrace UI — Usage Guide (`usage.md`)

## 1. 60-Second Quickstart
1. Copy `tokens/` and `src/components/` plus `src/lib/` into your React project.
2. Install peer dependencies:
   ```bash
   pnpm add lucide-react
   ```
3. Import `tokens/tokens.css` once at your app entry point (`main.tsx`).
4. Wrap your app root in `<ThemeProvider>` from `tokens/theme-provider.tsx`.

## 2. Exact Copy List
- **Required:** `tokens/tokens.css`, `tokens/tokens.json`, `tokens/tokens.ts`, `tokens/theme-provider.tsx`, `src/lib/cn.ts`, `src/lib/meta.ts`, `src/components/**`.
- **Optional (showcase & audits):** `src/showcase/**`, `scripts/check-contrast.mjs`, `scripts/build-manifest.mjs`, `audit/contrast.md`, `manifest.json`.

## 3. Framework Setup
- **React + Vite:** import `./tokens/tokens.css` in `src/main.tsx`, place the inline `data-theme` script from `index.html` inside `<head>` to avoid theme flash.
- **Next.js (App Router):** import `tokens/tokens.css` in `app/layout.tsx`, mark `ThemeProvider` as `'use client'`, and add the same inline theme script before hydration.

## 4. Import Conventions
```tsx
import { Button, Card, Input, StatusBadge, Modal, Table, Toast } from './components';
import { ThemeProvider, ThemeToggle, useTheme } from '../tokens/theme-provider';
```

## 5. Per-Component Minimal Snippets
- **Button:** `<Button variant="primary" size="md" loading={false}>Add Project</Button>`
- **Badge:** `<Badge variant="blue">Feature</Badge>`
- **StatusBadge:** `<StatusBadge status="In-progress" />`
- **Input:** `<Input label="Name" placeholder="Project name" error={err} />`
- **Textarea:** `<Textarea label="Description" rows={4} />`
- **Select:** `<Select label="Status" value={val} onChange={setVal} options={opts} />`
- **Switch:** `<Switch checked={on} onChange={setOn} aria-label="Toggle" />`
- **Card:** `<Card title="Overview" icon={<Layers size={16} />} headerDivider>{children}</Card>`
- **Modal:** `<Modal open={open} onClose={close} title="Preview">{children}</Modal>`
- **Table:** `<Table data={rows} rowKey={(r) => r.id} columns={cols} />`
- **Skeleton:** `<Skeleton variant="rows" rows={3} />`
- **EmptyState:** `<EmptyState title="No items" action={<Button>Create</Button>} />`
- **ErrorState:** `<ErrorState message="Request failed" onRetry={retry} />`
- **Toast:** `<Toast type="success" message="Saved." onDismiss={dismiss} />`
- **IconGitHub:** `<IconGitHub size={16} />`

## 6. Theming
- Toggle light/dark with `ThemeToggle` or `useTheme().toggleTheme()`.
- Override any `--dt-color-*` variable inside `:root` or `[data-theme="dark"]` to rebrand without touching component files.

## 7. Adding a New Component Checklist
1. Create `src/components/<Name>/<Name>.tsx`, `<Name>.css`, `index.ts`, `meta.ts`.
2. Use `--dt-*` tokens only (no raw hex/rgb/px).
3. Support `forwardRef` where meaningful and `:focus-visible`.
4. Register `meta.ts` in `src/showcase/registry.ts` and `src/showcase/ComponentPage.tsx`.
5. Run `npm run build:manifest && npm run typecheck && npm run build`.

## 8. Common Pitfalls
- Forgetting to import `tokens/tokens.css` (components render unstyled).
- Hardcoding `#fff` / `#0a0a0a` in consumer styles (breaks theme switching).
- Rendering `Modal` or `Select` inside containers with `transform` (kit uses `createPortal(..., document.body)` to avoid clipping).

## 9. Verification Checklist
- Run `npm run audit:contrast` (all pairs must pass in both themes).
- Run `npm run typecheck && npm run build`.
- Toggle light/dark across every screen.

## 10. Known Gaps
See `INVENTORY.md` for app-specific components intentionally excluded (router pages, `AppLayout`, `InlineIssuePickers`, `ShortcutsModal`).
