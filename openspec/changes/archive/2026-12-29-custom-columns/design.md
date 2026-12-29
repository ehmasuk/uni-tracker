# Design

## Context

See `proposal.md` for motivation. The existing `TrackerColumn` type (`src/lib/types.ts`) already carries every field needed: `key`, `name`, `type` (all seven required types), `builtIn`, `options`, `statusKeys`, fractional `position`, and `deletedAt`. `src/lib/validation.ts` has `columnSchema`, `LIMITS` (`COLUMNS: 200`), `snapshotSchema`, and `validateCellValue` covering all seven types including date-range and `http(s)` link checks. `src/lib/store/tracker-store.ts` holds pure snapshot reducers plus `TRASH_TTL_MS` (30 days), `LocalStore` validates and persists snapshots to `uni-tracker:guest`, and `TrackerTable` derives active columns sorted by `position` with the first column sticky. `StatusManager` and `TrashDialog` establish the dialog + top-bar wiring pattern.

## Goals / Non-Goals

**Goals:**
- Reuse the existing snapshot shape and validation rather than adding a parallel column store.
- Preserve cell values across status hiding, column deletion, and restoration.
- Keep validation, link safety, and automatic persistence identical for built-in and custom cells.

**Non-Goals:**
- Filters, search, remote persistence/sync, drag-and-drop column ordering, dark mode.

## Decisions

### 1. Pure reducers + `LocalStore` persistence

Add column reducers (`addColumnToSnapshot`, `updateColumnInSnapshot`, `reorderColumnInSnapshot`, `setColumnDeletedAt`, `purgeExpiredColumnsInSnapshot`) to `tracker-store.ts` and expose them through `LocalStore` plus the existing `save` method. `TrackerWorkspace` owns the snapshot state and calls these reducers exactly as it does for statuses and applications.

*Alternative considered:* mutating `snapshot.columns` inside dialog components. Rejected because it bypasses `snapshotSchema` validation and `localStorage` persistence, and risks mutating React state in place.

### 2. Applicability via `statusKeys` with read-only greyed cells

An empty `statusKeys` array means all statuses. `TrackerTable` computes whether a column applies to a row's status and passes `disabled`/applicable state into `EditableCell`, which renders a greyed "—" and ignores edits when inapplicable. Values in `application.values[column.key]` are never cleared or overwritten by hiding.

*Alternative considered:* deleting values for inapplicable statuses. Rejected by FR12 ("Values are never erased") and by the restoration requirement.

### 3. Applied date defaulting on entering Applied

`defaults.ts` sets the built-in Applied date column's `statusKeys` to `["applied", "accepted", "rejected"]`. `moveApplicationInSnapshot` (and `addApplicationToSnapshot` when a row is created directly in Applied) sets `values["applied-date"]` to the user's local `YYYY-MM-DD` date only when the cell is empty and the destination status is `applied`. Existing values are never overwritten. Existing guest snapshots created before this change have `statusKeys: []` on Applied date; on load, seed the default applicability for that built-in column when it is still untouched (`[]`, built-in, not deleted).

*Alternative considered:* a post-move UI effect in `TrackerWorkspace`. Rejected because it would not apply consistently to every status-change path or to persisted snapshots.

### 4. Column trash via `deletedAt`, reusing the 30-day TTL

Deleting a custom column sets `deletedAt` and removes it from the table; values remain in every application's `values` map. `ColumnTrashDialog` lists soft-deleted columns with a Restore action that clears `deletedAt`. `purgeExpiredTrashInSnapshot` (called on `LocalStore.load`) also removes columns whose `deletedAt` is older than `TRASH_TTL_MS`, together with their values from all applications (including trashed rows). Built-in columns have no delete action.

*Alternative considered:* a separate `columnTrash` collection. Rejected because it duplicates the snapshot shape and Zod schema for no benefit.

### 5. Column manager UI and identity rules

Create `src/components/columns/column-manager.tsx` and `src/components/columns/column-trash-dialog.tsx`, opened from a "Columns" button in `TrackerTable`'s header via `TrackerWorkspace` (same pattern as `StatusManager`). Up/down buttons reorder columns by assigning `(index + 1) * 1000` positions. Custom column keys are generated from the trimmed name (slugified, deduplicated against all existing column keys, <=100 chars). Dropdown options are edited as one-per-line text, trimmed and capped at 100 options of <=100 characters. Built-in columns allow name and applicability edits but keep `key`, `type`, `builtIn`, and options immutable; deletion is disabled.

### 6. Table rendering

`TrackerTable` keeps deriving active columns sorted by `position`, renders no extra column for deleted ones, keeps index 0 sticky, retains the "Move to" column immediately after the first column, and uses `activeColumns.length + 2` for status-group `colSpan`.

## Risks / Trade-offs

- [Renaming a built-in column could break key-based behavior] → keep `key`, `type`, and `builtIn` immutable; all logic references keys, not display names.
- [Purging expired column trash permanently loses values] → display the 30-day retention note in Column Trash and only purge items older than `TRASH_TTL_MS`.
- [Auto-filling Applied date may surprise users] → only fills an empty cell on first entry into Applied; never overwrites user-entered dates.
- [Zod `LIMITS.COLUMNS` counts soft-deleted columns] → purge expired columns before capacity checks on add/restore, and cap total stored columns at 200.
- [Base UI `DropdownMenuLabel` context requirement] → wrap labels in `DropdownMenuGroup` wherever dropdown menus are used (already established in `setup-statuses-move-to`).

## Migration Plan

1. Add column reducers, validation helpers, and Applied date defaults (including the one-time guest snapshot applicability seed on load).
2. Add `ColumnManager` and `ColumnTrashDialog`, wire "Columns" into `TrackerWorkspace`/`TrackerTable`.
3. Add applicability gating to `EditableCell` and dynamic custom column rendering to `TrackerTable`.
4. Verify `pnpm typecheck`, `pnpm lint`, `pnpm build`, and scripted checks for all seven column types, applicability preservation, applied-date defaulting, and column trash restore/purge.
5. Rollback: no database migration is required; reverting the commit restores the prior local-storage behavior without data loss because existing column records remain schema-compatible.
