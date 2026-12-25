# DevTrace UI — Design Language (`design.md`)

## Design Intent
DevTrace UI captures a calm, luminous, borderless frosted-glass workspace aesthetic in both Light Mode (**Pastel-Glass** over icy blue `#eef8ff`) and Dark Mode (**Obsidian-Glass** over midnight slate `#0a0c12`). Surfaces float gently with soft ambient shadows instead of heavy wireframe borders; icons are crisp monochrome outlines housed in circular chips; actions use clean full-pill capsules; and semantic color is reserved strictly for status, priority, validation, and alerts.

## Token Model
Every value is prefixed `--dt-` and layered in `tokens/tokens.json`:
1. **Primitives (`--dt-primitive-*`)** — raw colors, spacing (4px base), radii, font sizes, durations, easings, z-index.
2. **Semantics (`--dt-color-*`, `--dt-shadow-*`)** — theme-paired roles with BOTH `light` and `dark` values. Components consume **only** semantic and scale tokens.

## Color Roles & Dark-Mode Rules
- **Canvas (`--dt-color-bg`)**: `#eef8ff` (light) → `#0a0c12` (dark) with diffuse radial aurora pools.
- **Surfaces (`--dt-color-surface`, `--dt-color-surface-raised`)**: translucent frosted glass (`backdrop-filter: blur(24px)`), slightly higher opacity for modals/menus/toasts.
- **Primary Brand Action (`--dt-color-brand`, `--dt-color-primary-btn-bg`)**: sleek obsidian pill in light mode → inverted pearl pill in dark mode.
- **Circular Chips (`--dt-color-chip`)**: `border-radius: 9999px`, borderless frosted fill + `--dt-shadow-1`.
- **Semantic Statuses**: `success` (Completed/Low), `warning` (In-progress/Medium), `info` (In-review/Feature), `danger` (High/Bug/Errors). Never use semantic accents decoratively.
- **Shadows**: Soft cool-slate ambient shadows in light mode; deeper black ambient shadows in dark mode. Zero white top-edge hairlines on cards.

## Typography
- Primary: **Inter** variable (`400`, `500`, `600`, `650`, `700`), optical size enabled.
- Monospace: **JetBrains Mono** for IDs, versions, and code snippets.
- Scale: `xs` (11px), `sm` (12px), `base` (13px), `md` (14px), `lg` (16px), `xl` (20px), `2xl` (24px), `3xl` (28px).
- Numeric figures, tables, and counters use `font-variant-numeric: tabular-nums`.

## Spacing, Radius, Elevation & Motion
- **Spacing**: 4px base (`--dt-space-1` = 4px through `--dt-space-12` = 48px).
- **Radius**: inputs/selects `10px`, tables/cards `18px`, modals `22px`, buttons/badges/chips/toasts `9999px` (full capsule).
- **Motion**: unified spring curve `cubic-bezier(0.22, 1, 0.36, 1)`. Fast `150ms`, base `220ms`, slow `280ms`. Toasts enter upward from bottom-center and exit downward.
- **Z-index**: sticky `50`, dropdown `1200`, modal `1600`, toast `1800`, tooltip `2200`.

## Accessibility Baseline
- All 24 audited foreground/background pairs in `audit/contrast.md` pass WCAG `>= 4.5:1` (`>= 3:1` for focus rings).
- Interactive elements always expose `:focus-visible` using `--dt-color-focus-ring`.
- Modals use `role="dialog"`, `aria-modal="true"`, Escape close, and container focus.
- Never convey state through color alone — always pair color with an icon or text label.

## Component Inventory

| Component | Category | Variants | Sizes |
| --- | --- | --- | --- |
| `Button` | Primitives | `primary`, `secondary`, `outline`, `ghost`, `danger` | `xs`, `sm`, `md`, `lg` |
| `Badge` | Primitives | `default`, `solid`, `outline`, `muted`, `red`, `blue`, `amber`, `green`, `slate` | `sm` |
| `StatusBadge` | Primitives | `Draft`, `In-progress`, `In-review`, `Completed` | `pill`, `iconOnly` |
| `Input` | Primitives | `text`, `password`, `email`, `search` | `md` |
| `Textarea` | Primitives | `default` | `md` |
| `Select` | Primitives | `default` | `md` |
| `Switch` | Primitives | `default` | `md` |
| `Card` | Layout | `default`, `elevated`, `ghost`, `danger` | `md` |
| `Modal` | Composites | `default` | custom `maxWidth` |
| `Table` | Composites | `default` | `md` |
| `Skeleton` | Primitives | `rows`, `card`, `minimal` | `auto` |
| `EmptyState` | Composites | `default` | `md` |
| `ErrorState` | Composites | `default` | `md` |
| `Toast` | Composites | `info`, `success`, `error` | `pill` |
| `IconGitHub` | App-specific | `outline` | custom `size` |

## When to Add a Token
Only add a token when a visual value appears in two or more components or needs distinct light/dark values. Add it to `tokens/tokens.json` first, mirror it in `tokens/tokens.css`, and re-run `node scripts/check-contrast.mjs`.
