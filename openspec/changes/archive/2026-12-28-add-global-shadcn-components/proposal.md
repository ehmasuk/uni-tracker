# Proposal

## Why

The UI requirements in `uni-tracker-srs.md` (sections 2, 5, and 7) call for a spreadsheet-like table, inline editing, menus, dialogs, filters, search, and undo toasts, but the project currently ships only a single `button.tsx` under `src/components/ui/` plus a dark-mode-enabled starter theme. Adding the shared shadcn primitives now lets every later feature build on one consistent, light-mode-only component set instead of installing ad-hoc dependencies per phase.

## What Changes

- Add a curated set of shadcn/ui components to `src/components/ui/` using the project's configured `base-luma` style and `hugeicons` icon library: `input`, `textarea`, `checkbox`, `select`, `dropdown-menu`, `dialog`, `popover`, `table`, `badge`, `label`, `separator`, `tooltip`, `sonner`, `scroll-area`, `tabs`, `skeleton`, and `alert` (17 new components; `button` stays unchanged).
- **BREAKING (starter theme):** Enforce light mode only, per SRS §2 and §7 — remove the `next-themes` provider, dark-mode hotkey, `.dark` token block, and dark-mode hint from the starter page; adapt the generated `sonner` Toaster to a fixed light theme and remove the `next-themes` dependency.
- Mount the global `Toaster` in the root layout so any feature can show toasts (Undo on delete, optimistic rollback errors) without extra setup.
- Keep generated components as source files in `src/components/ui/` so future features can customize them directly.

Out of scope: feature-specific UI (top bar, table headers, status/column editors, trash view), row drag and drop, sorting, dark mode, and creating the SRS opencode skills.

## Capabilities

### New Capabilities

- `global-ui-kit`: Shared shadcn/ui primitives and light-mode-only theming available across the whole app, including a root-mounted toast host for global feedback.

### Modified Capabilities

None (no archived specs exist yet).

## Impact

- New files: 17 component files in `src/components/ui/`.
- Modified files: `src/app/layout.tsx` (mount `Toaster`, remove `ThemeProvider`), `src/app/page.tsx` (remove dark-mode hint), `src/app/globals.css` (remove `.dark` tokens and dark-only variants), `package.json` and `pnpm-lock.yaml` (add `sonner`, remove `next-themes`).
- Deleted file: `src/components/theme-provider.tsx`.
- Downstream phases: Phase 1 table/inline editing, Phase 2 status menus and date colors, Phase 3 custom columns/filters/trash, and Phase 4 auth/account UI consume these primitives.
