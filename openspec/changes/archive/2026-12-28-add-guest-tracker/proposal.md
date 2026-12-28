# Proposal

## Why

The app has a MongoDB/Prisma schema, a global UI kit, and Google login, but no tracker functionality yet: `src/app/page.tsx` is still the starter page and `src/lib/` has only `utils.ts`. SRS §3 requires every feature to work for guests with data saved in localStorage; Phase 1 establishes the shared client data shape and local store that later status management, custom columns, and guest-to-account sync (FR15–FR18) depend on.

## What Changes

- Define shared TypeScript types and Zod schemas in `src/lib/types.ts` and `src/lib/validation.ts` matching the Prisma app models (client-generated UUID `key`, `position: number`, soft-delete `deletedAt`, `values` value map), including size limits and `YYYY-MM-DD` date / end-after-start validation.
- Add the `TrackerStore` interface (`src/lib/store/tracker-store.ts`) and `LocalStore` implementation (`src/lib/store/local-store.ts`) using localStorage key `uni-tracker:guest`, with Zod validation on load, 30-day expired trash filtering, and safe handling of unavailable/corrupt storage.
- Seed 8 default statuses (FR6: Enlisted as default, Eligible, Not eligible, Will apply, Applied, Accepted, Rejected, Skipped) and all 17 built-in columns (FR9) with their dropdown options and positions.
- Replace the starter content on `src/app/page.tsx` with the slim top bar (name, "New application", Trash, plus existing auth controls) and one horizontally scrollable table with a heading row per status showing its count, collapsible groups, all built-in columns visible, and the University column sticky on wide screens (FR3, §5).
- Support global add (uses default status) and add inside a status group (FR1), inline cell editing with automatic saving (FR2), and delete with Undo toast plus a Trash view to restore soft-deleted applications within 30 days (FR5). Render link values only for `http`/`https` URLs (§6 Security).
- Preserve the existing guest sign-in banner and Google account menu from `user-auth` with no login requirement.

Out of scope: status add/rename/recolor/reorder/delete and "Move to" (FR4, FR7, FR8), date colors/labels, custom columns and built-in column rename/reorder (FR10–FR14), applied-date auto-fill (FR13), search and filters, row drag and drop, sorting, `RemoteStore`/cache/guest import (FR15–FR18), and CSV/file upload.

## Capabilities

### New Capabilities

- `application-tracker`: Guest-facing client data model, `LocalStore` persistence, spreadsheet-style table, inline editing, add/delete with Undo, and 30-day Trash.

### Modified Capabilities

None (`database-persistence`, `global-ui-kit`, and `user-auth` requirements are unchanged).

## Impact

- Dependencies: `zod` (SRS §2); `pnpm-lock.yaml`.
- New files: `src/lib/types.ts`, `src/lib/dates.ts` (date validation helpers only), `src/lib/validation.ts`, `src/lib/store/tracker-store.ts`, `src/lib/store/local-store.ts`, `src/lib/store/defaults.ts`, `src/components/table/*`, `src/components/trash/*`.
- Modified files: `src/app/page.tsx` (tracker UI), `package.json` (Zod).
- Downstream phases: status management, custom columns, date colors, filters, `RemoteStore`, and guest-to-account import build on `TrackerStore` and the shared client data shape.
