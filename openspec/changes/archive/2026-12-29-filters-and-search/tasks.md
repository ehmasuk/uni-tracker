# Tasks

## 1. Filter predicate module

- [x] 1.1 Create `src/lib/table-filters.ts` with `FilterState`, `EMPTY_FILTERS`, `hasActiveFilters`, `filterApplications`, and `filterOptions`; verify a focused script confirms case-insensitive search over string/number/boolean cell values, status/type/priority AND-across and OR-within semantics, exclusion of deleted applications, option collection, and no input mutation.

## 2. View state and top-bar controls

- [x] 2.1 Add session-only `filters` state and a Clear handler in `src/components/table/tracker-workspace.tsx`, passing `filters` and `onFiltersChange` to `TrackerTable`; verify a component harness confirms filters start empty, updates propagate, and Clear resets to `EMPTY_FILTERS` without touching snapshot.
- [x] 2.2 Add the search `Input`, Status/Type/Priority `DropdownMenu` multi-selects (with `DropdownMenuLabel` wrapped in `DropdownMenuGroup`), selection count badges, and Clear button to `TrackerTable`'s top bar; verify `pnpm typecheck`, `pnpm lint`, and a component harness confirm search input, option lists, and Clear callback.

## 3. Filtered grouping

- [x] 3.1 Apply `filterApplications` in `src/components/table/tracker-table.tsx` so groups with no matching rows are hidden only while filters are active, heading counts show visible rows, and collapse state, sticky first column, "Move to" column, and `colSpan` remain correct; verify `pnpm typecheck`, `pnpm lint`, and a component harness confirm filtered counts, hidden empty groups, and restored full view on Clear.

## 4. Integration verification

- [x] 4.1 Run `pnpm build`, start the app, and verify search plus status/type/priority filter combinations, Clear behavior, editing/Trash independence from filters, `openspec validate filters-and-search --strict`, and that no secrets appear in build output or logs.
