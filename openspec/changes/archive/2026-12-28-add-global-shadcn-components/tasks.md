# Tasks

## 1. Install curated shadcn components

- [x] 1.1 Run `pnpm exec shadcn add -y` with `input textarea checkbox select dropdown-menu dialog popover table badge label separator tooltip sonner scroll-area tabs skeleton alert`; verify 17 new `.tsx` files exist under `src/components/ui/`, `button.tsx` is unchanged, and `sonner` is added to `package.json`.
- [x] 1.2 Delete `src/components/theme-provider.tsx` and remove `next-themes` with pnpm; verify no `next-themes` imports remain under `src/` and `package.json` no longer lists it.

## 2. Enforce light mode and mount global feedback

- [x] 2.1 Remove the `.dark` token block and `@custom-variant dark` from `src/app/globals.css`, and strip `dark:` variant classes from every file in `src/components/ui/`; verify a search for `dark:` and `.dark` in `src/` returns no matches while `:root` tokens and `shadcn/tailwind.css` remain.
- [x] 2.2 Edit `src/components/ui/sonner.tsx` to remove `useTheme` and pass a fixed `theme="light"` to `<Sonner>`; verify `pnpm typecheck` passes and the file no longer imports `next-themes`.
- [x] 2.3 Update `src/app/layout.tsx` to remove `ThemeProvider`, the unused `Geist` import, and `suppressHydrationWarning`, and mount `<Toaster />` once inside `<body>`; remove the dark-mode hint from `src/app/page.tsx`. Verify `pnpm typecheck` and `pnpm lint` pass with zero warnings.

## 3. Integration verification

- [x] 3.1 Run `pnpm build` and verify it succeeds, all 18 component files are present under `src/components/ui/`, and no `next-themes` or `dark:` references appear in `src/`.
