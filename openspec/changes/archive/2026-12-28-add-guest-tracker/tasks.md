# Tasks

## 1. Data model, validation, and defaults

- [x] 1.1 Install `zod` with pnpm; verify `pnpm list zod` reports the installed version.
- [x] 1.2 Create `src/lib/types.ts`, `src/lib/dates.ts`, and `src/lib/validation.ts` with the Prisma-aligned client snapshot types, `YYYY-MM-DD` and end-after-start date checks, size limits, and an `http`/`https`-only URL guard; verify `pnpm typecheck` passes and date/URL validation checks reject invalid input.
- [x] 1.3 Create `src/lib/store/defaults.ts` seeding the 8 default statuses (Enlisted default) and 17 built-in columns with their SRS dropdown options; verify `pnpm typecheck` passes and the seeded counts/options match FR6 and FR9.

## 2. TrackerStore and LocalStore

- [x] 2.1 Create `src/lib/store/tracker-store.ts` with the async `TrackerStore` interface and pure snapshot transition helpers for adding, editing, soft-deleting, restoring, and purging applications; verify `pnpm typecheck` passes and transitions assign UUID `key` values and end-of-group positions.
- [x] 2.2 Create `src/lib/store/local-store.ts` using localStorage key `uni-tracker:guest` with Zod validation on load, 30-day expired trash purging, and storage-error handling; verify a focused test (or script with a mocked localStorage) confirms persistence across reloads, corrupt-data fallback to defaults, and 30-day purge.

## 3. Guest tracker UI

- [x] 3.1 Create `src/components/table/tracker-table.tsx` with the slim top bar (name, New application, Trash), one horizontally scrollable table with all built-in columns, sticky University column on wide screens, status heading rows with active count and collapse control, global/group add, inline auto-saving cell editing, and `http`/`https`-only link rendering; verify `pnpm typecheck` and `pnpm lint` pass.
- [x] 3.2 Create `src/components/trash/trash-dialog.tsx` and wire delete with an Undo toast plus Trash restore into the client workspace, integrated into `src/app/page.tsx` while preserving `<GuestSignIn>` and `<AccountMenu>`; verify `pnpm typecheck` and `pnpm lint` pass.

## 4. Integration verification

- [x] 4.1 Run `pnpm build`; start the app and verify the guest homepage renders the exact guest banner and tracker table with no login redirect, guest edits survive refresh, Undo and Trash restore work, invalid values are rejected, and non-HTTP links are plain text.
