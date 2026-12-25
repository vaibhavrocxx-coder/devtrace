# DevTrace UI

Standalone, token-driven React + TypeScript UI extraction kit mirroring DevTrace's luminous Pastel-Glass (light) and Obsidian-Glass (dark) design system.

## Run the Showcase
```bash
cd devtrace-ui
pnpm install
pnpm dev
```
Open **http://localhost:5174**.

## Key Files
- `tokens/tokens.json` & `tokens/tokens.css` — Single source of truth for light & dark design tokens.
- `src/components/` — 15 extracted, self-contained, accessible components (zero `soodoh-ui` or API coupling).
- `design.md` — Complete design language specification.
- `usage.md` — Quickstart, integration guide, and per-component snippets.
- `manifest.json` — Machine-readable component & token index generated from `meta.ts`.
- `INVENTORY.md` — Phase 0 inventory of the source app.
- `EXTRACTION_REPORT.md` — Final counts, gaps, and verification results.
