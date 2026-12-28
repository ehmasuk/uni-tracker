# Design

## Context

See `proposal.md` and `specs/application-tracker/spec.md` for motivation and requirements. Observed project state:

- Next.js 16.5.3 App Router, React 19.3.1, TypeScript strict, Tailwind 4, shadcn/ui Base UI kit under `src/components/ui/` (Table, Input, Textarea, Select, Checkbox, Dialog, DropdownMenu, Alert, Tooltip, Badge, Button), root-mounted `<Toaster />` from `sonner`, and `cn` from the `cn` package in `src/lib/utils.ts`.
- `src/app/page.tsx` is an async Server Component that calls `auth()` and renders `<GuestSignIn>` or `<AccountMenu>` from `src/components/auth/`, wrapped around the Next.js starter content.
- `prisma/schema.prisma` defines `Status`, `Column`, and `Application` with `key`, `position: Float`, `deletedAt`, `values: Json`, `options: String[]`, `statusKeys: String[]`, `isDefault`, `builtIn`, and `@@unique([userId, key])`.
- `openspec/specs/user-auth/spec.md` requires the exact guest banner and no login redirect; `openspec/specs/database-persistence/spec.md` fixes the server data shape that guest data must later merge into.

## Goals / Non-Goals

**Goals:**
- Establish one client data shape and `TrackerStore` contract that future `RemoteStore` and guest-to-account import can share without migration.
- Deliver a working guest spreadsheet with default statuses, built-in columns, inline auto-saving edits, and recoverable deletion.
- Keep all client persistence validated and safe against corrupt storage and unsafe link schemes.

**Non-Goals:**
- No status management (add/rename/recolor/reorder/delete, "Move to"), date color/label rendering, custom columns, built-in column rename/reorder, "Used for statuses" greying, applied-date auto-fill, search/filters, drag and drop, or sorting.
- No `RemoteStore`, Server Actions for tracker data, local cache, or guest-to-account import (FR15–FR18).

## Decisions

### 1. Client data shape mirrors Prisma app models

`src/lib/types.ts` defines `Status`, `TrackerColumn`, `Application`, and `TrackerSnapshot` matching the three Prisma app models minus server-only `id`/`userId`: `key: string` (`crypto.randomUUID()`), `position: number`, `deletedAt: string | null` (ISO timestamp), plus `values: Record<string, string | number | boolean>` on applications, `options: string[]` and `statusKeys: string[]` on columns, `isDefault` on statuses, and `createdAt`/`updatedAt` timestamps as needed. `statusKeys` and `deletedAt` on statuses/columns are stored now so later phases (FR12, FR14) do not need a shape change. Fractional positions use midpoint insertion at the end of a group (`max + 1000`) for stable ordering.

### 2. Zod validation and size limits

Add `zod` (SRS §2). `src/lib/validation.ts` holds Zod schemas for the entire snapshot and individual cell values; `src/lib/dates.ts` holds `YYYY-MM-DD` parsing, real-calendar checks, and end-not-before-start comparison. Limits: 100 statuses, 200 columns, 5,000 applications, and 2,000 characters per text value. `LocalStore.load()` parses the raw value with the snapshot schema and returns `createDefaultSnapshot()` if parsing fails. Link rendering uses a `new URL()` scheme allow-list of `http:` and `https:`.

### 3. `TrackerStore` interface and `LocalStore`

`src/lib/store/tracker-store.ts` declares an async interface (`load`, `addApplication`, `updateCell`, `deleteApplication`, `restoreApplication`, `purgeExpiredTrash`) so `RemoteStore` can implement the same contract later. `src/lib/store/local-store.ts` implements it against `localStorage` key `uni-tracker:guest`, purging applications with `deletedAt` older than 30 days on load and writing the full validated snapshot after each mutation. Pure state transition helpers live beside the store so both local and remote implementations share semantics; React state updates optimistically and rolls back with a `toast()` message on storage failure.

### 4. Defaults and seed data

`src/lib/store/defaults.ts` seeds 8 statuses (Enlisted default, Eligible, Not eligible, Will apply, Applied, Accepted, Rejected, Skipped) with distinct light-mode colors and gap-spaced positions, and all 17 built-in columns with their exact SRS names and dropdown options for Type, Priority, and Apply via. `builtIn: true`, `statusKeys: []`, and positions spaced by 1000 allow inline reorder/rename later without a shape change.

### 5. Client-rendered table with server auth shell

`src/app/page.tsx` keeps calling `auth()` for `<GuestSignIn>`/`<AccountMenu>` and renders a `"use client"` `<TrackerWorkspace>` initialized with `createDefaultSnapshot()`, then loads `LocalStore` in `useEffect` (never during render) to avoid hydration mismatches, and keeps `suppressHydrationWarning` off `<html>`. The slim top bar shows the app name, "New application", Trash, and the existing auth control. `<TrackerTable>` renders one `<TableContainer className="overflow-x-auto">` with all built-in columns, sticky University column on wide screens (`sticky left-0 bg-background` on the header and body cells), and a status heading row with active count and collapse control. Inline editing uses the existing Input/Textarea/Select primitives, committing on blur/Enter. Deleting sets `deletedAt` and shows a `toast` with an Undo action; a Trash dialog lists deleted rows for restoration.

## Risks / Trade-offs

- [localStorage unavailable or quota exceeded] → Catch storage errors, keep in-memory state, and show a toast; never crash the page.
- [Hydration mismatch from reading localStorage during render] → Render deterministic defaults on server and first client render; load guest data only in `useEffect`.
- [Snapshot schema changes drop guest data] → Include a `version` field in the snapshot and keep cell values permissive within explicit size limits so forward-compatible edits are not discarded.
- [Sticky column alignment during horizontal scroll] → Give columns explicit minimum widths and apply the same opaque background to sticky University header and body cells.
- [Base UI group-part context errors] → When adding dropdown menus in the table, wrap `DropdownMenuLabel` in `DropdownMenuGroup` (as established in `add-google-auth`); `pnpm typecheck`/`build` do not catch this runtime error.
- [Unsafe link values] → Allow only `http`/`https` URLs to render as anchors; all other strings render as plain text.

## Migration Plan

1. Install `zod`, add types/validation/defaults, and implement `TrackerStore` + `LocalStore`.
2. Build the client workspace, table, inline editing, Undo delete, and Trash view; wire into `src/app/page.tsx` while keeping auth controls.
3. Verify `pnpm typecheck`, `pnpm lint`, `pnpm build`, guest persistence across refresh, Undo/restore, 30-day purge, and invalid input/link handling.
4. Rollback: revert the commit; `uni-tracker:guest` is browser-local, so a user's own data is unaffected by code rollback.

## Open Questions

None.
