# Tasks

## 1. Remove trash UI components

- [x] 1.1 Delete `src/components/trash/trash-dialog.tsx` and remove its import from `TrackerWorkspace`; verify `pnpm typecheck` passes.
- [x] 1.2 Delete `src/components/columns/column-trash-dialog.tsx` and remove its import from `TrackerWorkspace`; verify `pnpm typecheck` passes.
- [x] 1.3 Remove the Trash button, `trashOpen` state, and `TrashDialog` JSX from `TrackerWorkspace`; verify `pnpm typecheck` and `pnpm lint` pass.
- [x] 1.4 Remove the Column Trash button, `columnTrashOpen` state, and `ColumnTrashDialog` JSX from `TrackerWorkspace` and `ColumnManager`; verify `pnpm typecheck` and `pnpm lint` pass.

## 2. Simplify store interface and implementations

- [x] 2.1 Remove `restoreApplication`, `restoreColumn`, and `purgeExpiredTrash` from `TrackerStore` interface in `tracker-store.ts`; verify `pnpm typecheck` passes.
- [x] 2.2 Convert `deleteApplication`/`setColumnDeletedAt` to hard-delete in `LocalStore` and remove trash methods; verify `pnpm typecheck` passes.
- [x] 2.3 Convert `deleteApplication`/`setColumnDeletedAt` to hard-delete in `RemoteStore` and remove trash methods; verify `pnpm typecheck` passes.

## 3. Simplify server actions

- [x] 3.1 Remove `restoreApplicationAction` and `purgeExpiredTrashAction` from `src/server/actions/tracker.ts`; convert delete actions to hard-delete; verify `pnpm typecheck` passes.
- [x] 3.2 Remove trash references from `deleteAccountAction` in `src/server/actions/auth.ts` if present; verify `pnpm typecheck` passes.

## 4. Update table UI to remove trash wiring

- [x] 4.1 Remove `onOpenTrash` prop and Trash button from `TrackerTable`; verify `pnpm typecheck` and `pnpm lint` pass.
- [x] 4.2 Remove trash-related handlers (`handleDelete` soft-delete, `handleRestore`) from `TrackerWorkspace` and replace with hard-delete; verify `pnpm typecheck` and `pnpm lint` pass.

## 5. Integration verification

- [x] 5.1 Run `pnpm build`, `pnpm typecheck`, `pnpm lint`, `openspec validate remove-trash-system --strict`, and start the app to confirm delete is permanent with no trash UI; verify no secrets appear in build output or logs.

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
