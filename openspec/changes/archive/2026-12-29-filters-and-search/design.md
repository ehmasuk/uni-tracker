# Design

## Context

See `proposal.md` for motivation. `TrackerWorkspace` (`src/components/table/tracker-workspace.tsx`) owns the `TrackerSnapshot` client state and all dialog open state; `TrackerTable` (`src/components/table/tracker-table.tsx`) renders the top bar and status-grouped table from active applications (`!app.deletedAt`), active statuses, and active columns sorted by `position`. Built-in `type` and `priority` columns are dropdowns with fixed option lists in `src/lib/store/defaults.ts`, and their keys cannot change even when renamed via `ColumnManager`. The UI kit already provides `Input`, `Button`, `DropdownMenu`, `Checkbox`, and `Badge`.

## Goals / Non-Goals

**Goals:**
- Keep filtering purely presentational: no snapshot mutation, no schema change, no persistence of filter state.
- Make the predicate reusable and unit-testable independent of React.
- Preserve all existing interactions (inline editing, Move to, status/column management, Trash) while filters are active.

**Non-Goals:**
- Saved filter presets, sorting, additional column filters, remote sync, dark mode.

## Decisions

### 1. Pure predicate module `src/lib/table-filters.ts`

Define `FilterState = { search: string; statuses: string[]; types: string[]; priorities: string[] }`, `EMPTY_FILTERS`, `hasActiveFilters(filters)`, `filterApplications(applications, snapshot, filters)`, and `filterOptions(snapshot)`.

- Search: trim + lowercase the query, then match any active application's cell values converted via `String(value)` (booleans and numbers included). Empty/whitespace query imposes no restriction.
- Status: match `app.statusKey` against `filters.statuses` when non-empty.
- Type and priority: read `app.values["type"]` and `app.values["priority"]` (built-in keys are immutable), matching when the value is in the corresponding selected array; empty selection imposes no restriction.
- AND across categories, OR within a category's selections. Deleted applications are always excluded by the caller (`activeApplications`) and never restored by clearing filters.

*Alternative considered:* inline filtering in `TrackerTable` JSX. Rejected because it mixes predicate logic with rendering and makes the combination semantics hard to test.

### 2. Session-only view state in `TrackerWorkspace`

Hold `filters` in `React.useState<FilterState>(EMPTY_FILTERS)` in `TrackerWorkspace` and pass `filters` plus `onFiltersChange` to `TrackerTable`. Filters are intentionally not stored in `TrackerSnapshot` or `localStorage`, so they never affect persisted data or guest/account sync.

*Alternative considered:* persisting filters in `localStorage`. Rejected for Phase 3 because saved filter state could hide rows unexpectedly on the next visit.

### 3. Top-bar controls and Clear action

Render a search `Input` and three `DropdownMenu` buttons (Status, Type, Priority) in `TrackerTable`'s header, each with `Checkbox` items built from active statuses and `filterOptions(snapshot)` (configured dropdown options merged with values present on rows). Show the selected count in each button and a "Clear" `Button` whenever `hasActiveFilters(filters)` is true that calls `onFiltersChange(EMPTY_FILTERS)`. Wrap `DropdownMenuLabel` in `DropdownMenuGroup` to satisfy the Base UI context requirement established in `setup-statuses-move-to`.

### 4. Group visibility and counts

`TrackerTable` computes `visibleApplications = filterApplications(activeApplications, snapshot, filters)` and groups them by status in `position` order. When `hasActiveFilters(filters)` is true, status groups with zero visible rows are omitted and each heading shows `visibleRows.length`; when no filter is active, all status groups render with their full active counts (matching existing behavior). The `collapsed` set, sticky first column, "Move to" column, and `colSpan` remain unchanged.

### 5. Interaction with editing and dialogs

Adding or editing a row while filters are active still goes through `LocalStore` and persists normally; the view recomputes from the updated snapshot, so a row may disappear from the filtered view when its values no longer match. Trash, StatusManager, ColumnManager, and their trash dialogs use the full snapshot and are unaffected by filters.

## Risks / Trade-offs

- [A filtered-out row can look "lost" after an edit] → Clear is always available when filters are active, and no data is erased.
- [Boolean/number cells converted to text for search may produce incidental matches] → deterministic `String(value)` conversion documented in the predicate.
- [Renamed Type or Priority columns] → filtering uses immutable built-in keys (`type`, `priority`), so renaming display names does not break filters.
- [Base UI `DropdownMenuLabel` context] → wrap labels in `DropdownMenuGroup`.

## Migration Plan

1. Add `src/lib/table-filters.ts` and verify predicates with a focused script (search, status, type, priority, combinations, clearing).
2. Add session filter state in `TrackerWorkspace` and top-bar search/filter/Clear controls in `TrackerTable`.
3. Wire filtered grouping and heading counts in `TrackerTable`.
4. Verify `pnpm typecheck`, `pnpm lint`, `pnpm build`, focused predicate and component-harness checks, and that no secrets appear in build output or logs.
5. Rollback: reverting the commit restores the unfiltered table without any data migration because snapshots were never modified.
