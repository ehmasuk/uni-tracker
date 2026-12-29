# Proposal

## Why

Phase 1 delivered the guest tracker with default statuses, built-in columns, inline editing, and trash. Phase 2 (SRS §4, FR4 and FR6–FR8, plus date colors) is needed so users can organize their applications by changing a row's status via a "Move to" menu and managing the statuses themselves (add, rename, recolor, reorder, delete).

## What Changes

- Add status management: create, rename, recolor, reorder, and delete statuses (FR6–FR7). Deleting a status with rows requires choosing a destination status; the default status cannot be deleted until another status is made default (FR8).
- Add a "Move to" menu on each application row that changes its status and moves the row to the end of the destination group (FR4), on desktop and mobile.
- Add date color labels: start date future/past (green/red), end date more than 30 days away / within 30 days / past (green/yellow/red), plus text labels ("Opens in X days", "X days left", "Open", "Closed", "—") per the SRS Dates section.
- Keep status deletion safe: no deletion of the default status until another default exists; deletion of a status with rows cascades/moves rows to a chosen destination.

Out of scope: custom columns (Phase 3), filters/search (Phase 3), drag-and-drop reordering (SRS says planned later), dark mode (never).

## Capabilities

### New Capabilities

- `status-management`: Status lifecycle (add, rename, recolor, reorder, delete), default-status enforcement, row status changes via "Move to" menu, and date color/labels.

### Modified Capabilities

None.

## Impact

- Dependencies: none new (uses existing shadcn/ui DropdownMenu, Dialog, Alert, Button, Tooltip, and sonner Toaster).
- New files: status management components under `src/components/statuses/`, date color/label utilities under `src/lib/dates.ts` extensions.
- Modified files: `src/app/page.tsx` table integration for "Move to" menu and date colors.