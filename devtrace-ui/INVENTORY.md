# DevTrace UI — Phase 0 Inventory & Stack Detection

Read-only inventory of the existing `frontend/` application (and data shape notes from `backend/`). Nothing in `frontend/` or `backend/` was modified, moved, renamed, or deleted.

## 1. Stack Detection

| Layer | Technology & Version |
| --- | --- |
| Framework | React `^19.0.0` (`react-dom` `^19.0.0`) |
| Language | TypeScript `~5.7.2` |
| Bundler | Vite `^6.0.5` (`@vitejs/plugin-react` `^4.3.4`) |
| Routing | `react-router-dom` `^7.1.0` |
| UI peer library | `soodoh-ui` `0.2.4` (used for `Spinner` in `DTButton` and `IconCheck`/`IconChevronDown` in `DTSelect`) |
| Icons | `lucide-react` `^1.48.0` + 4 custom inline status SVGs (`Draft`, `In-progress`, `In-review`, `Completed`) + `IconGitHub` |
| Styling | Plain CSS (`tokens.css`, `global.css`, `animations.css`, `layout.css`, `components.css`, `utilities.css`) — **no Tailwind** |
| Animation | Pure CSS keyframes & transitions (`cubic-bezier(0.22, 1, 0.36, 1)`) — no JS motion library |
| Class-name utility | None installed (manual array `.filter(Boolean).join(' ')` inside components); kit adds a tiny local `src/lib/cn.ts` |
| Fonts | `Inter` variable (`opsz,wght@14..32,400..700`) and `JetBrains Mono` (`400;500;600`) loaded via Google Fonts in `frontend/index.html` |
| Theme mechanism | `data-theme="light" \| "dark"` on `<html>` + `<body>`, classes `.light-theme`/`.dark-theme`, `localStorage['devtrace_theme']`, blocking inline pre-paint script in `index.html` |
| Package manager | `pnpm` (`/home/dexy/.local/share/pnpm/bin/pnpm`) |

## 2. Backend Data Shapes (read-only reference)

The Python FastAPI backend (`backend/app/`) exposes REST JSON APIs consumed by `frontend/src/services/api.ts`:
- `Project`: `project_id`, `project_name`, `description`, `version`, `status`, `created_at`, `due_date`, `issue_count`, `github`
- `Issue`: `issue_id`, `project_id`, `project_name`, `title`, `description`, `type` (`Bug`/`Feature`/`Task`), `priority` (`High`/`Medium`/`Low`), `status` (`Draft`/`In-progress`/`In-review`/`Completed`), `due_date`, `notification_enabled`
- `Notification`: `notification_id`, `title`, `message`, `type`, `read`, `created_at`, `project_name`, `issue_id`

## 3. Component Inventory

### In Scope (Extracted to `devtrace-ui/src/components/`)

| Source Path | Name | Category | Variants / Sizes / States | Props (inferred) |
| --- | --- | --- | --- | --- |
| `src/components/ui/DTButton.tsx` | `Button` | Primitive | variants: `primary`, `secondary`, `outline`, `ghost`, `danger`; sizes: `xs`, `sm`, `md`, `lg`; states: default, hover, focus-visible, active, disabled, loading | `variant`, `size`, `fullWidth`, `loading`, `icon`, `trailingIcon`, native button props |
| `src/components/ui/DTBadge.tsx` | `Badge` | Primitive | variants: `default`, `solid`, `light`, `outline`, `dashed`, `muted`, `red`, `blue`, `amber`, `green`, `slate` | `variant`, `icon`, `children`, `className` |
| `src/components/ui/DTBadge.tsx` | `StatusBadge` | Primitive | statuses: `Draft`, `In-progress`, `In-review`, `Completed`; modes: pill / `iconOnly` | `status`, `iconOnly`, `onClick`, `className` |
| `src/components/ui/DTInput.tsx` | `Input` | Primitive | types: `text`, `email`, `password`, `search`; states: default, hover, focus-visible, disabled, readOnly, error | `label`, `helperText`, `error`, `leadingIcon`, `trailingElement`, `rightLabelElement`, native input props |
| `src/components/ui/DTTextarea.tsx` | `Textarea` | Primitive | states: default, hover, focus-visible, disabled, error; `autoResize` | `label`, `helperText`, `error`, `leadingIcon`, `autoResize`, `minHeight`, `maxHeight`, native textarea props |
| `src/components/ui/DTSelect.tsx` | `Select` | Primitive | states: default, open, hover, focus-visible, disabled, error; keyboard nav | `label`, `options`, `value`, `onChange`, `error`, `helperText`, `leadingIcon`, `disabled` |
| `src/components/ui/DTToggle.tsx` | `Switch` | Primitive | variants: `primary`, `default`; states: unchecked, checked, focus-visible, disabled | `checked`, `onChange`, `disabled`, `variant`, `aria-label` |
| `src/components/ui/DTCard.tsx` | `Card` | Layout | variants: `default`, `elevated`, `ghost`, `danger`; `clickable`, `collapsible`, `headerDivider` | `title`, `subtitle`, `icon`, `actions`, `headerContent`, `variant`, `clickable`, `collapsible`, `defaultCollapsed`, `headerDivider`, `padding` |
| `src/components/ui/DTModal.tsx` | `Modal` | Composite | sizes via `maxWidth`; states: open, closing, focus-trap, Escape | `open`, `onClose`, `title`, `subtitle`, `icon`, `maxWidth`, `footer`, `children` |
| `src/components/ui/DTTable.tsx` | `Table` | Composite | states: populated, empty, clickable rows with optional arrow | `columns`, `data`, `rowKey`, `onRowClick`, `emptyMessage`, `caption`, `showRowArrow` |
| `src/components/feedback/StateViews.tsx` | `EmptyState` | Composite | optional icon, description, action | `title`, `description`, `icon`, `action` |
| `src/components/feedback/StateViews.tsx` | `ErrorState` | Composite | alert card with optional retry button | `message`, `onRetry` |
| `src/components/feedback/StateViews.tsx` | `Skeleton` | Primitive | variants: `rows`, `cards`, `dashboard`, `table`, `detail`, `minimal` | `variant`, `rows`, `label` |
| `src/components/feedback/ToastContext.tsx` | `Toast` | Composite | types: `info`, `success`, `error`; optional action; bottom-center glass pill | `type`, `message`, `action`, `closing`, `onDismiss` |
| `src/components/feedback/ConfirmDialog.tsx` | `ConfirmDialog` | Composite | Consolidated note: wraps `Modal` + `Button` in kit demo / Unified UI | `open`, `title`, `message`, `confirmLabel`, `variant`, `onConfirm`, `onCancel` |
| `src/components/ui/DTIcons.tsx` | `IconGitHub` | App-specific | inline SVG brand icon | `size`, `className` |

### Out of Scope / Not Extracted

| Source Path | Reason Skipped |
| --- | --- |
| `src/pages/**` | Router page containers coupled to API fetching (`services/api.ts`) and `react-router-dom`. |
| `src/layouts/AppLayout.tsx`, `TopBar.tsx`, `Sidebar.tsx`, `AuthLayout.tsx` | App-shell orchestration coupled to `AuthContext`, router `NavLink`, and search API. Represented visually in the showcase's **Unified UI** page using kit primitives. |
| `src/components/issues/InlineIssuePickers.tsx` | Domain-coupled picker bound to issue status/priority API mutations. Represented via `Select` + `StatusBadge` + `Badge`. |
| `src/components/feedback/ShortcutsModal.tsx` | Feature-specific modal wrapping `Modal`. |
| `src/components/feedback/ErrorBoundary.tsx` | Runtime React error boundary rather than a styled UI primitive. |
| `src/components/aurora/*` | Standalone prototype blocks not wired into production pages. |
| `src/features/auth/*`, `src/hooks/*`, `src/services/api.ts` | Application state, routing, and API transport layer. |

## 4. Existing Design Tokens & Values Found

- **Light theme** ("Mo CRM Luminous Pastel-Glass"):
  - Base icy-blue canvas `#EEF8FF` / `#E9F3FC` with diffuse radial pastel glows (periwinkle `#D8E3F6`, lavender `#E5DFF4`, peach `#F0DAD1`, apricot `#F4D7B4`, blush `#F2DCEB`, bottom blue `#E1E9F8`).
  - Borderless frosted white glass cards (`rgba(255, 255, 255, 0.60)` + `blur(26px) saturate(180%)`).
  - Near-black ink `#0f1219`, secondary slate `#626d82`, muted `#8490a5`.
  - Sleek obsidian primary button pill (`#273041 → #161b26 → #0e1118`).
- **Dark theme** ("Luminous Obsidian-Glass"):
  - Deep midnight slate canvas `#0a0c12` with muted indigo/violet/amber/rose radial aurora pools.
  - Borderless frosted dark glass cards (`rgba(255, 255, 255, 0.062 → 0.026 → 0.044)` + `blur(26px) saturate(145%)`).
  - Crisp ivory ink `#f4f6fb`, secondary slate `#8f9bb0`, muted `#657188`.
  - Inverted pearl primary button pill (`#ffffff → #dde4f0`).
- **Semantic status hues**: Red (High/Bug/Danger), Blue (In-review/Feature/Info), Amber (Medium/In-progress/Warning), Green (Low/Completed/Success), Slate (Draft/Task).
- **Typography**: `Inter` variable (`400`, `500`, `600`, `650`, `700`), `JetBrains Mono` for IDs/versions/code, `tabular-nums` for figures.

## 5. Gaps Identified & Fixed in the Kit

1. **Inline raw values in components** — original components mixed `var(--dt-...)` with inline `px` and `rgba(...)` literals. In `devtrace-ui/`, every component moves its styling into `<Component>.css` using `--dt-*` tokens exclusively.
2. **External `soodoh-ui` coupling** — original `DTButton` imported `Spinner` and `DTSelect` imported `IconCheck`/`IconChevronDown` from `soodoh-ui`. The kit makes them completely self-contained (zero `soodoh-ui` dependency) using a CSS-only `Spinner` and `lucide-react` icons.
3. **Inconsistent focus-visible rings** — original buttons/inputs used varied focus outlines. The kit standardizes a single `--dt-color-focus-ring` token across all interactive controls.
4. **Ref forwarding & class-name merging** — original `DTButton`, `DTCard`, `DTBadge`, `DTToggle` did not use `forwardRef`. All interactive/surface primitives in the kit support `forwardRef` and a shared `cn()` helper.
5. **Contrast on muted text** — verified and adjusted light/dark muted and semantic foreground tokens in Phase 1 via `scripts/check-contrast.mjs` to meet WCAG 4.5:1 for normal text and 3:1 for large text/UI boundaries.
6. **Derived dark/light tokens** — `--dt-color-brand` (`#161b26` light / `#f4f6fb` dark), `--dt-color-focus-ring`, and `--dt-z-*` / `--dt-motion-*` scales were formalized into `tokens/tokens.json` as the single source of truth.
