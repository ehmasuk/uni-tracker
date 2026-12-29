# Design

## Context

Phase 1 delivered the guest tracker with default statuses, built-in columns, inline editing, and trash. `prisma/schema.prisma` defines Status models with key, name, color, position, isDefault, deletedAt. `src/lib/store/local-store.ts` implements TrackerStore with addApplication, updateCell, deleteApplication, restoreApplication, purgeExpiredTrash. `src/components/ui/` has DropdownMenu, Dialog, Alert, Button, Tooltip, Checkbox, Select; sonner Toaster is root-mounted.

## Goals / Non-Goals

**Goals:**
- Status management: add, rename, recolor, reorder, delete statuses (FR6–FR7)
- Default status cannot be deleted until another status is made default (FR8)
- Deleting a status with rows requires choosing a destination status; rows move there (FR8)
- "Move to" menu on each row changes its status and moves the row to the end of the destination group (FR4)
- Date color labels: start/end date conditions map to green/yellow/red plus text labels

**Non-Goals:**
- Custom columns (Phase 3), filters/search (Phase 3)
- Drag-and-drop reordering (SRS says planned later)
- Dark mode (never)

## Decisions

### 1. Status management via a statuses dialog

Status add/rename/recolor/reorder/delete happens in a `<StatusManager>` dialog opened from a "Statuses" button in the top bar.

### 2. "Move to" uses existing DropdownMenu

Each row's status cell shows a `<DropdownMenuTrigger>` button with status-colored badge, opening a `<DropdownMenuContent>` listing all non-deleted statuses. Selecting one calls `updateCell` with the new `statusKey`; LocalStore assigns position at end of group.

### 3. Date color/label as pure functions

`src/lib/dates.ts` gains pure functions `dateColor` and `dateLabel`. Applied in `EditableCell` for date columns.

### 4. Status deletion with destination selection

Deleting a status opens a confirmation dialog listing destination statuses. Selecting one updates all affected applications' `statusKey` via `updateCell` in a batch, then soft-deletes the status. Default status deletion is blocked unless another status is `isDefault`.

## Risks / Trade-offs

- [Reordering statuses changes positions] → Use fractional positions (`max + 1000`); reorder via up/down buttons in StatusManager
- [Base UI DropdownMenuLabel context] → Wrap `DropdownMenuLabel` in `DropdownMenuGroup` (as established in `add-google-auth` fix); `pnpm typecheck`/`build` do not catch this runtime error
- [Date label "X days left" computation] → Pure date math; compare with `new Date().toISOString().slice(0, 10)` for user's local date

## Migration Plan

1. Add date color/label functions to `src/lib/dates.ts`
2. Add `<StatusManager>` dialog component under `src/components/statuses/`; wire "Statuses" button in top bar
3. Add "Move to" DropdownMenu to each row's status cell in `tracker-table.tsx`
4. Apply date color/label rendering in `EditableCell` for date columns
5. Verify `pnpm typecheck`, `pnpm lint`, `pnpm build`

## Open Questions

None