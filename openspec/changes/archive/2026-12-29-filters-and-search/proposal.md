# Proposal

## Why

SRS §5 calls for a slim top bar with search and status, type, and priority filters. As users add applications across eight status groups and custom columns, they need a fast way to narrow the table to a specific university, status, or program type without scrolling through every group.

## What Changes

- Add a case-insensitive search input that matches active application cell values (empty search means no restriction).
- Add status, type, and priority filters as multi-select menus in the top bar; an empty selection in any category means all values.
- Combine categories with AND and selections within a category with OR; search and filters combine with AND.
- Show only matching active rows in each status group, hide groups with no matching rows while filtering is active, and make heading counts reflect visible rows.
- Add a Clear action when any search or filter is active that resets the view without changing any stored application or cell value.
- Keep Trash and row editing independent of active filters.

## Capabilities

### New Capabilities

- `table-filtering`: Search and status/type/priority filtering of the application table, including combination semantics, clear behavior, and non-destructive view state.

### Modified Capabilities

- `application-tracker`: "Table layout and status groups" now reflects filtered rows (visible counts and hiding empty groups while a filter is active).

## Impact

- New pure helper `src/lib/table-filters.ts` for search/filter predicates and option extraction.
- View state (search text, selected status/type/priority values) in `src/components/table/tracker-workspace.tsx`, passed into `src/components/table/tracker-table.tsx` for top-bar controls and row/group filtering.
- Reuses existing `Input`, `Button`, `DropdownMenu`, `Checkbox`, and `Badge` primitives; no new dependencies, no snapshot schema change, and no persistence of view state.
- Out of scope: saved filter presets, sorting, column-specific filters beyond status/type/priority, remote sync (Phase 5).
