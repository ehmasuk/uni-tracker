# Proposal

## Why

Phase 1 delivered the built-in columns, but the tracker cannot yet capture program-specific fields (e.g., deadline portals, scholarships, language scores) or adapt built-in columns. Phase 3 (SRS §4 FR10–FR14) adds custom columns, status-based applicability, and recoverable column deletion so the table can fit each user's application workflow without losing data.

## What Changes

- Add a "Columns" dialog to manage columns: built-in columns can be renamed and reordered but not deleted; custom columns can be added, renamed, reordered, configured, and deleted.
- Support all seven custom column types: text, long text, number, date, dropdown (with editable options), checkbox, and link, using the same inline editing and validation as built-in cells.
- Add "Used for statuses" applicability: an empty selection means all statuses; in other statuses the cell is greyed out with "—" and its stored value is never erased.
- Set built-in Applied date applicability to Applied, Accepted, and Rejected; fill it with today's local date when a row first becomes Applied (or is moved into Applied from another status).
- Move deleted custom columns and their values to a Column Trash with 30-day recovery and purge; restoring a column brings back its values on every row.
- Render all active columns (built-in and custom) in configured position order in the horizontally scrollable table, keeping the first column sticky.

## Capabilities

### New Capabilities

- `column-management`: Column lifecycle (built-in rename/reorder, custom column CRUD across seven types), status applicability and value preservation, Applied date defaulting, and 30-day column trash/restore.

### Modified Capabilities

- `application-tracker`: "Table layout and status groups" now includes active custom columns alongside built-in columns in the wide table.

## Impact

- New components under `src/components/columns/` (column manager dialog, column trash dialog, optional dropdown-options editor) wired into `TrackerWorkspace` top bar.
- Extended `src/lib/validation.ts` (custom column create/update schemas, applicability limits, dropdown options), `src/lib/store/tracker-store.ts` and `src/lib/store/local-store.ts` (column mutations, column trash purge, applied-date defaulting on status change), and `src/components/table/tracker-table.tsx` (dynamic columns, applicability gating, link-safe rendering).
- No new dependencies; reuses existing shadcn/ui Dialog, Select, Input, Checkbox, Button, and sonner Toast primitives.
- Out of scope: filters and search (separate Phase 3 work), remote persistence/sync (Phase 5), drag-and-drop column reordering, dark mode.
