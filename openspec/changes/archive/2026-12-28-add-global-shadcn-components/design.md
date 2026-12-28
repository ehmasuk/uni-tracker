# Design

## Context

See `proposal.md` and `specs/global-ui-kit/spec.md` for motivation and behavior. Observed project state:

- `shadcn@4.24.1`, `@base-ui/react@^1.10.0`, `@hugeicons/react`, `@hugeicons/core-free-icons`, Tailwind 4; `components.json` sets `style: "base-luma"`, `iconLibrary: "hugeicons"`, `css: "src/app/globals.css"`, `@/components/ui` alias.
- Only `src/components/ui/button.tsx` exists; it already uses Base UI and includes `dark:` classes and `cn` from the `cn` package.
- `src/app/layout.tsx` wraps children in `src/components/theme-provider.tsx` (`next-themes`, `defaultTheme="system"`, `d` hotkey), and `src/app/page.tsx` shows a "(Press d to toggle dark mode)" hint.
- `src/app/globals.css` defines `:root`, a `.dark` token block, `@custom-variant dark`, and imports `shadcn/tailwind.css`.
- `pnpm exec shadcn add --dry-run` for the 17 curated components resolves successfully: it creates 17 files under `src/components/ui/`, skips identical `button.tsx`, adds `sonner` and `next-themes`, and rewrites registry paths/IconPlaceholder references into `@/components/ui/*` and `HugeiconsIcon` imports.

## Goals / Non-Goals

**Goals:**
- Check in a coherent set of Base UI / shadcn primitives so later SRS phases only import from `@/components/ui/*`.
- Make light mode structurally true (tokens, generated classes, provider, and toast host), not just a default setting.
- Provide one root-mounted toast host for Undo (FR5) and optimistic rollback messages (FR15–FR17).

**Non-Goals:**
- No feature components: top bar, status groups, table rows, "Move to" menu wiring, column editor, filters, or trash view.
- No SRS skills creation (section 7), no date/color logic, no drag and drop or sorting.

## Decisions

### 1. Install a curated component list via the shadcn CLI

Run a single `pnpm exec shadcn add -y <components>` with: `input textarea checkbox select dropdown-menu dialog popover table badge label separator tooltip sonner scroll-area tabs skeleton alert`. The CLI already handles `base-luma` style translation, Hugeicons icon mapping, alias rewriting, and dependency installation. Alternatives: `shadcn add --all` (rejected — ~90+ unused components and unnecessary dependencies), hand-writing primitives (rejected — loses Base UI accessibility and style consistency).

### 2. Enforce light mode by removing the dark theme path

- Delete `src/components/theme-provider.tsx` and remove `next-themes` from `package.json` (`pnpm remove next-themes`).
- Remove the `.dark` token block and `@custom-variant dark` from `src/app/globals.css`; keep `:root` tokens and `@import "shadcn/tailwind.css"`.
- Strip `dark:` variants from `button.tsx` and newly generated components, since SRS §2 and §7 forbid dark mode and dead dark classes add noise.
- Remove the dark-mode hotkey/toggle hint from `src/app/page.tsx` and `suppressHydrationWarning` / unused `Geist` import from `src/app/layout.tsx` (also clears the pre-existing lint warning).

Alternative: keep `next-themes` with `forcedTheme="light"` — rejected because it leaves an unused dependency and system dark-mode classes still present in generated code.

### 3. Adapt `sonner.tsx` to a fixed light theme and mount `<Toaster />` globally

The generated `sonner.tsx` imports `useTheme` from `next-themes` and passes `theme` to `<Sonner>`. Replace that with `theme="light"`, keep the Hugeicons status icons and CSS variable-based light-mode styling, and render `<Toaster />` once inside `<body>` in `src/app/layout.tsx`. Any client feature can then call `toast(message, { action: { label: "Undo", onClick } })` directly.

### 4. Keep components as checked-in source

All 17 files live under `src/components/ui/` and are editable by later phases. `components.json` stays configured so future `shadcn add` calls use the same style and aliases, but runtime builds never contact the registry.

## Risks / Trade-offs

- [Generated `base-luma` components include dark-mode classes and a `next-themes` import in `sonner.tsx`] → Strip `dark:` variants during apply and replace `useTheme()` with `theme="light"`; verify with `pnpm typecheck` and a grep for `next-themes` / `dark:` in `src/`.
- [CLI can overwrite or skip existing `button.tsx`] → Run `shadcn add` without `--overwrite` so `button.tsx` is skipped; only strip its `dark:` classes manually.
- [Base UI / shadcn `sonner` API differs from Radix-based shadcn examples] → Use the generated Base UI component's exported `Toaster` and `sonner`'s `toast()` API as-is; do not assume Radix primitives in feature code.
- [Removing `next-themes` is a starter-theme change] → Only `theme-provider.tsx` and `sonner.tsx` reference it; removing both keeps the dependency graph clean.

## Migration Plan

1. Run `pnpm exec shadcn add -y` with the curated list, then remove `next-themes`.
2. Apply the light-mode cleanup (`globals.css`, `layout.tsx`, `page.tsx`, `theme-provider.tsx`, `sonner.tsx`, `dark:` stripping) in the same change set so the app stays buildable throughout.
3. Verify `pnpm typecheck`, `pnpm lint`, and `pnpm build`; confirm all 18 `src/components/ui/*.tsx` files exist and no `next-themes` or `dark:` references remain.
4. Rollback: revert the commit and run `pnpm install` to restore `next-themes` and the starter theme provider.

## Open Questions

None.
