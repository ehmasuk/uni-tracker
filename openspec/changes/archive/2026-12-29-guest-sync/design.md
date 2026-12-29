# Design

## Context

See `proposal.md` for motivation. The project already has `TrackerStore` interface (`src/lib/store/tracker-store.ts`) with pure snapshot reducers, `LocalStore` implementation persisting to `uni-tracker:guest` localStorage, Prisma schema (`prisma/schema.prisma`) with Status/Column/Application/User/Account/Session/VerificationToken models, NextAuth with Google provider (`src/auth.ts`), and Server Actions (`src/server/actions/auth.ts`). `TrackerWorkspace` owns client snapshot state and calls `LocalStore` methods; `TrackerTable` renders from active applications.

## Goals / Non-Goals

**Goals:**
- `RemoteStore` implementing `TrackerStore` via Server Actions, all reads/writes filtered by session-derived `userId`.
- Per-user cache (`uni-tracker:user:<userId>`) shown first, then refreshed; optimistic edits with rollback.
- Guest import on first sign-in merged by `key`, no duplicates, guest copy cleared only after server confirmation.
- Offline read-only cache for signed-in users; guests keep editing loaded pages.
- Logout clears user cache; account deletion removes user's data.

**Non-Goals:**
- New database schema or Prisma model changes (existing schema suffices).
- Multi-tenant sharing between accounts.
- Real-time sync, conflict resolution beyond merge-by-key, or background sync while offline.

## Decisions

### 1. `RemoteStore` via Server Actions

Create `src/lib/store/remote-store.ts` implementing `TrackerStore`. Each method calls a corresponding Server Action in `src/server/actions/` that reads `userId` from `auth()` session and performs Prisma queries filtered by `userId`. Server Actions never accept `userId` from client input.

*Alternative considered:* A single generic `sync(snapshot)` Server Action. Rejected because it bypasses per-operation validation, makes optimistic rollback harder, and doesn't fit the existing `TrackerStore` interface used by `LocalStore`.

### 2. Store selection in `TrackerWorkspace`

`TrackerWorkspace` checks the session on load. If a user is signed in, it uses `RemoteStore`; otherwise `LocalStore`. The snapshot state and all existing handlers (`handleAdd`, `handleCellChange`, etc.) call the active store polymorphically.

### 3. Per-user cache with optimistic updates

On sign-in, `RemoteStore.load()` fetches from the server and seeds the client snapshot. Subsequent reads return the cached snapshot first, then refresh from the server in the background. Edits call `RemoteStore` optimistically; on failure, the snapshot is rolled back to the pre-edit value and a toast error is shown.

### 4. Guest import on first sign-in

When a guest signs in, `page.tsx` triggers an import Server Action that uploads the local guest snapshot to the server. The server merges statuses and columns by `key` (existing keys preserved, new keys added), adds guest applications under new positions (never overwriting existing application keys), and returns confirmation. Only after server confirmation is `localStorage` cleared. Repeated imports are idempotent because merge is by `key`.

### 5. Offline read-only caching

`RemoteStore` caches the last fetched snapshot in memory (and optionally `sessionStorage`). When offline, signed-in users see the cached snapshot with edit handlers disabled (read-only). Guests continue using `LocalStore` and can edit normally.

### 6. Logout and account deletion

Logout clears the in-memory cache and redirects to the guest view. Account deletion calls a Server Action that deletes all statuses, columns, and applications for the `userId`, then deletes the user record, then signs out.

## Risks / Trade-offs

- [Server Action failure leaves client stale] → optimistic rollback + toast error; next load re-syncs from server.
- [Guest import overwrites account data] → merge by key preserves account data; guest applications get new positions/keys.
- [Stale cache after concurrent edits from another tab] → refresh-on-load and background refresh mitigate; not fully real-time.
- [Prisma MongoDB ObjectId serialization] → use existing Prisma client patterns; no new dependencies.

## Migration Plan

1. Add `src/lib/store/remote-store.ts` (RemoteStore class) and Server Actions under `src/server/actions/`.
2. Update `TrackerWorkspace` to select store based on session and orchestrate guest import.
3. Update `page.tsx` for sign-in import flow and logout cache clearing.
4. Verify `pnpm typecheck`, `pnpm lint`, `pnpm build`, and scripted checks for RemoteStore CRUD, guest import merge/dedup, cache clearing, and account deletion.
5. Rollback: no database migration needed; reverting restores localStorage-only behavior.

## Open Questions

None.
