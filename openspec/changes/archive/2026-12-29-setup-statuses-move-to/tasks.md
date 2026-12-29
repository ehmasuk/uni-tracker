# Tasks

## 1. Date color and label utilities

- [x] 1.1 Add `dateColor` and `dateLabel` functions to `src/lib/dates.ts` covering start/end date conditions (green/yellow/red, "Opens in X days", "X days left", "Open", "Closed", "—"); verify `pnpm typecheck` passes and a focused script confirms all date cases return expected values.

## 2. Status management dialog

- [x] 2.1 Create `src/components/statuses/status-manager.tsx` with add, rename, recolor, reorder (up/down), and delete statuses; enforce default-status deletion guard and destination selection when deleting a status with rows; verify `pnpm typecheck` passes and default status cannot be deleted when it is the only default.
- [x] 2.2 Wire "Statuses" button into the `TrackerWorkspace` top bar in `src/components/table/tracker-workspace.tsx`; verify `pnpm typecheck` and `pnpm lint` pass and the dialog opens/closes.

## 3. "Move to" menu and date rendering

- [x] 3.1 Add a "Move to" DropdownMenu to each row's status cell in `src/components/table/tracker-table.tsx` listing all statuses; selecting one changes the row's status and moves it to the end of the destination group; wrap `DropdownMenuLabel` in `DropdownMenuGroup` (Base UI context requirement); verify `pnpm typecheck` and `pnpm lint` pass.
- [x] 3.2 Apply date color and label rendering to start-date and end-date cells in `EditableCell` using the functions from task 1.1; verify `pnpm typecheck` and `pnpm lint` pass.

## 4. Integration verification

- [x] 4.1 Run `pnpm build`; start the app and verify: status add/rename/recolor/reorder/delete work, default status deletion is blocked when it is the only default, deleting a status with rows prompts for a destination, "Move to" changes row status and moves it to end of group, date colors/labels match all SRS conditions, and no secrets appear in build output or logs.