# Tasks

## 1. Store reducers, validation, and defaults

- [x] 1.1 Set the built-in Applied date column's `statusKeys` to `["applied", "accepted", "rejected"]` in `src/lib/store/defaults.ts` and seed that applicability in `LocalStore.load` for untouched existing guest snapshots; verify a focused script shows correct applicability for fresh and pre-existing snapshots.
- [x] 1.2 Add column reducers to `src/lib/store/tracker-store.ts` (add, update, reorder, soft-delete, restore, and purge expired columns together with their values) and extend `purgeExpiredTrashInSnapshot` to use `TRASH_TTL_MS`; verify a focused script confirms add/rename/reorder/delete/restore/purge behavior and value preservation.
- [x] 1.3 Add Zod validation for custom column definitions (name length, 7 types, dropdown options, `statusKeys`, `LIMITS.COLUMNS`) in `src/lib/validation.ts` and expose column methods on `LocalStore`; verify `pnpm typecheck` passes and invalid definitions are rejected.

## 2. Column manager and column trash UI

- [x] 2.1 Create `src/components/columns/column-manager.tsx` with built-in rename/reorder/applicability editing and custom column add/rename/reorder/configure/delete for all seven types (including dropdown options and "Used for statuses" selection), with no delete action for built-in columns; verify `pnpm typecheck` and a component harness confirm built-in immutability and custom column CRUD.
- [x] 2.2 Create `src/components/columns/column-trash-dialog.tsx` listing deleted custom columns with Restore and a 30-day retention note, following the `TrashDialog` pattern; verify a component harness confirms Restore clears `deletedAt` and leaves values intact.
- [x] 2.3 Wire the "Columns" button and both dialogs into `TrackerWorkspace`'s top bar with `localStore.save` persistence; verify `pnpm typecheck` and `pnpm lint` pass and the dialogs open/close.

## 3. Table rendering, applicability, and applied-date default

- [x] 3.1 Update `src/components/table/tracker-table.tsx` and `EditableCell` to render active custom columns in configured order, grey out and block edits for inapplicable statuses with "—" while preserving stored values, and keep the first column sticky with grouping `colSpan` accurate; verify `pnpm typecheck`, `pnpm lint`, and a component harness confirm all seven types and applicability behavior.
- [x] 3.2 Trigger Applied date auto-fill in `moveApplicationInSnapshot` and `addApplicationToSnapshot` when a row first becomes Applied and the cell is empty, using local `YYYY-MM-DD`; verify a focused script covers moving into Applied, preserving an existing date, and retaining values on Accepted/Rejected.

## 4. Integration verification

- [x] 4.1 Run `pnpm build`, start the app, and verify all seven custom column types, built-in rename/reorder, status applicability preservation, Applied date defaulting, column trash restore/purge, `openspec validate custom-columns --strict`, and that no secrets appear in build output or logs.
