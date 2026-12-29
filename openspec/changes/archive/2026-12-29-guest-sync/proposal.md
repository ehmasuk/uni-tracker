# Proposal

## Why

Phase 1 delivered guest tracking with localStorage persistence, and Phases 2–3 added status management, custom columns, and filters — all client-side only. SRS Phase 5 (FR15–FR19) is needed so signed-in users can persist data to MongoDB via RemoteStore, keep a per-user cache for fast loading and offline read-only access, and import guest data on first sign-in without duplicates or data loss.

## What Changes

- Add `RemoteStore` implementing `TrackerStore` via server actions: every read/write filtered by session-derived `userId`, never accepted from client input.
- Add per-user cache keyed by `uni-tracker:user:<userId>` — show cache first, then refresh; apply edits optimistically and roll back on failure.
- On first sign-in, upload guest data to the server; clear the guest copy only after the server confirms. Merge statuses and columns by `key`; add guest applications under new positions. Repeating an import creates no duplicates.
- Offline, signed-in users see cached data read-only; guests keep editing an already loaded page.
- Logout clears that user's cache.
- Account deletion removes the user's statuses, columns, and applications.

## Capabilities

### New Capabilities

- `guest-sync`: RemoteStore server-side persistence, per-user read/write cache, offline read-only caching, guest-data import/merge on first sign-in, logout cache clearing, and account data deletion.

### Modified Capabilities

- None. The existing `database-persistence` and `user-auth` specs already cover the Prisma schema, Google auth, and server-only database access. `guest-sync` adds the store/cache/import layer on top without changing the database schema or auth behavior.

## Impact

- New files under `src/lib/store/remote-store.ts` (RemoteStore class) and `src/lib/store/cache.ts` (per-user cache helpers).
- Extended `src/components/table/tracker-workspace.tsx` to select LocalStore vs RemoteStore based on session and to orchestrate guest import on first sign-in.
- Extended `src/app/page.tsx` to handle sign-in import flow and logout cache clearing.
- Server Actions under `src/server/actions/` for remote read/write of statuses, columns, and applications.
- No new dependencies; reuses existing Prisma client, NextAuth session, and `sonner` Toast.
- Out of scope: saved filter presets, sorting, drag-and-drop, dark mode, multi-tenant sharing.
