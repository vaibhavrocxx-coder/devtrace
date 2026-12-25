# DevTrace UI — Extraction Report

## Summary
- **Folder created:** `devtrace-ui/` (sibling of `frontend/`, strictly copy-only / additive).
- **Existing app & backend:** Untouched by this extraction (`frontend/` and `backend/` were never modified).
- **Components extracted:** **15** self-contained, strictly typed, tokens-only components (`Button`, `Badge`, `StatusBadge`, `Input`, `Textarea`, `Select`, `Switch`, `Card`, `Modal`, `Table`, `Skeleton`, `EmptyState`, `ErrorState`, `Toast`, `IconGitHub`).
- **Tokens:** Single source of truth in `tokens/tokens.json` + `tokens/tokens.css` (light + dark + `prefers-color-scheme: dark` fallback) + `tokens/tokens.ts` + `tokens/theme-provider.tsx`.
- **Contrast audit:** **24 / 24 pairs PASS** in both themes (`audit/contrast.md`).
- **Raw CSS audit:** Zero raw `#hex`, `rgb(`, `hsl(`, or bare `px` literals across `devtrace-ui/src/components/**/*.css`.
- **Typecheck & Build:** `pnpm --dir devtrace-ui run typecheck` (0 errors) and `pnpm --dir devtrace-ui run build` (`✓ built in 1.07s`).

## Key Consolidations & Gaps Fixed
1. **Removed `soodoh-ui` coupling:** Replaced `Spinner` in `Button` with a pure CSS spinner, and replaced `soodoh-ui` icons in `Select` with `lucide-react`.
2. **Removed inline raw values:** Moved component styling into co-located `<Component>.css` files consuming `--dt-*` tokens exclusively.
3. **Standardized accessibility & refs:** Added `forwardRef`, `cn()`, `aria-*`, and unified `:focus-visible` ring (`--dt-color-focus-ring`).
4. **Derived tokens formalized:** Standardized `--dt-color-brand`, `--dt-color-focus-ring`, `--dt-z-*`, `--dt-duration-*`, and `--dt-ease-*` in `tokens.json`.

## Intentionally Skipped
- Router pages (`frontend/src/pages/**`), app shell layouts (`Sidebar`, `TopBar`, `AppLayout`, `AuthLayout`), domain-coupled `InlineIssuePickers`, `ShortcutsModal`, `ErrorBoundary`, and unused `aurora/` prototype blocks. See `INVENTORY.md` for details.

## Run the Showcase
```bash
cd devtrace-ui
pnpm dev
```
Open **http://localhost:5174**.
