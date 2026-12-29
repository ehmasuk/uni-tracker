# Design

## Context

See `proposal.md` for motivation. The app currently has two trash systems: application trash (`TrashDialog`, soft-delete with 30-day TTL, restore/purge) and column trash (`ColumnTrashDialog`, soft-delete with 30-day TTL, restore/purge). Both rely on `deletedAt` timestamps on `Application` and `TrackerColumn` records, `purgeExpiredTrashInSnapshot` in `tracker-store.ts`, and Server Actions in `src/server/actions/tracker.ts`. `TrackerWorkspace` manages trash dialog state and passes `onDelete`/`onRestore` handlers through `TrackerTable`.

## Goals / Non-Goals

**Goals:**
- Replace soft-delete with permanent deletion for applications and columns
- Remove all trash UI (TrashDialog, ColumnTrashDialog, Trash button)
- Simplify `TrackerStore` by removing trash-related methods
- Remove trash-related Server Actions and client-side trash state

**Non-Goals:**
- Add a confirmation dialog for deletions (beyond existing behavior)
- Add an archive or recovery mechanism
- Modify database schema (Prisma models already have `deletedAt`; it will simply go unused)

## Decisions

### 1. Hard-delete instead of soft-delete

`deleteApplication` and `deleteColumn` will perform actual deletion (Prisma `delete` instead of `update` setting `deletedAt`). `restoreApplication` and `restoreColumn` methods are removed. `purgeExpiredTrash` is removed since nothing is soft-deleted.

*Alternative considered:* Keep soft-delete but hide the UI. Rejected because it leaves dead code and stale data semantics.

### 2. Remove trash dialogs and UI state

Delete `src/components/trash/trash-dialog.tsx` and `src/components/columns/column-trash-dialog.tsx`. Remove `trashOpen`, `columnTrashOpen`, `handleRestore`, `handleRestoreColumn`, and the Trash/Column Trash buttons from `TrackerWorkspace` and `TrackerTable`. The "Trash" button in `TrackerTable`'s header is removed; "Column Trash" button in `ColumnManager` is removed.

### 3. Simplify TrackerStore interface

Remove `restoreApplication`, `restoreColumn`, and `purgeExpiredTrash` from `TrackerStore`. `deleteApplication` and `setColumnDeletedAt` (with `deletedAt = null` restore) become hard-delete operations. `setColumnDeletedAt` with a non-null value becomes a hard delete; with null it is removed entirely.

*Alternative considered:* Keep methods as no-ops. Rejected because dead code confuses maintainers.

### 4. Server Actions

Remove `restoreApplicationAction`, `purgeExpiredTrashAction`. `deleteApplicationAction` and column deletion become hard deletes via Prisma `delete`. `deleteAccountAction` already hard-deletes; no change needed.

## Risks / Trade-offs

- [Accidental deletion has no recovery] → Users must confirm intent; the existing delete confirmation in `handleDelete` remains.
- [Guest import may include soft-deleted records] → Import logic skips records with `deletedAt` set; after this change, no records will have `deletedAt`.
- [Column deletion orphans cell values] → Values for deleted columns are removed from application rows (existing behavior in `purgeExpiredTrashInSnapshot`); now handled directly in delete logic.

## Migration Plan

1. Remove `TrashDialog` and `ColumnTrashDialog` components and their imports.
2. Update `TrackerWorkspace` and `TrackerTable` to remove trash UI state, buttons, and handlers.
3. Simplify `TrackerStore` interface and `LocalStore`/`RemoteStore` implementations.
4. Update Server Actions to hard-delete.
5. Update `deleteAccountAction` if it references trash logic (it already hard-deletes).
6. Verify `pnpm typecheck`, `pnpm lint`, `pnpm build`.

## Open Questions

None.
