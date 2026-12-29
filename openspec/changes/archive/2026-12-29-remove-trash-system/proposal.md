# Proposal

## Why

The trash system adds complexity (soft-delete timestamps, 30-day TTL, restore/purge logic, Trash dialogs) without clear user benefit. Removing it simplifies the data model and UI: deletes become permanent and immediate, with no recovery path.

## What Changes

- Remove application trash: delete applications permanently instead of soft-deleting; remove TrashDialog, Undo action, restore, and purge logic.
- Remove column trash: delete custom columns permanently instead of soft-deleting; remove ColumnTrashDialog, restore, and purge logic.
- Remove `deletedAt` soft-delete semantics from applications and columns; deletes are immediate and irreversible.
- Remove the Trash button from the top bar and all trash-related UI state.
- Simplify `TrackerStore` interface and implementations (LocalStore, RemoteStore) by removing trash-related methods.
- Update `deleteAccountAction` and related server actions to hard-delete instead of soft-delete.
- **BREAKING**: Deleted applications and columns cannot be recovered; there is no Undo or Trash view.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `application-tracker`: "Delete with Undo and 30-day Trash" requirement is replaced with permanent deletion (no trash, no restore, no purge).
- `column-management`: "Column trash and restoration" requirement is replaced with permanent column deletion (no trash, no restore, no purge).

## Impact

- Removed files: `src/components/trash/trash-dialog.tsx`, `src/components/columns/column-trash-dialog.tsx`
- Modified files: `src/components/table/tracker-workspace.tsx`, `src/components/table/tracker-table.tsx`, `src/lib/store/tracker-store.ts`, `src/lib/store/local-store.ts`, `src/lib/store/remote-store.ts`, `src/server/actions/tracker.ts`, `src/server/actions/auth.ts`, `src/lib/types.ts` (remove `deletedAt` if no longer needed)
- Specs: delta specs for `application-tracker` and `column-management`
