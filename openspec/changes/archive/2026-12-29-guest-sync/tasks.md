# Tasks

## 1. RemoteStore and server actions

- [x] 1.1 Create `src/lib/store/remote-store.ts` with `RemoteStore` implementing `TrackerStore` via Server Actions (load, addApplication, updateCell, addColumn, updateColumn, reorderColumn, setColumnDeletedAt, moveApplication, deleteApplication, restoreApplication, purgeExpiredTrash); verify `pnpm typecheck` passes.
- [x] 1.2 Create Server Actions under `src/server/actions/` for remote CRUD of statuses, columns, and applications, each reading `userId` from `auth()` session and filtering by `userId`; verify a focused script confirms no client-supplied `userId` is accepted.
- [x] 1.3 Add cache module `src/lib/store/cache.ts` with per-user cache keyed by `uni-tracker:user:<userId>`, show-cache-then-refresh, and optimistic-edit rollback; verify `pnpm typecheck` passes.

## 2. Store selection and workspace integration

- [x] 2.1 Update `TrackerWorkspace` to select `RemoteStore` when a user is signed in and `LocalStore` for guests, passing the active store to all handlers; verify a component harness confirms store switches on session change.
- [x] 2.2 Update `TrackerWorkspace` to preserve snapshot state across store switches without data loss; verify `pnpm typecheck` and `pnpm lint` pass.

## 3. Guest import on first sign-in

- [x] 3.1 Add a Server Action to upload guest snapshot to the server, merging statuses and columns by `key` and adding guest applications under new positions; verify a focused script confirms merge-by-key and no duplicate application keys.
- [x] 3.2 Update `src/app/page.tsx` to trigger guest import on first sign-in, clear guest localStorage only after server confirmation, and make repeated imports idempotent; verify `pnpm typecheck` passes.

## 4. Offline cache, logout, and account deletion

- [x] 4.1 Add offline read-only caching for signed-in users (show cached snapshot when offline, disable edits); verify `pnpm typecheck` passes.
- [x] 4.2 Add logout cache clearing — clear the per-user cache and redirect to guest view; verify `pnpm typecheck` passes.
- [x] 4.3 Add account deletion Server Action that removes the user's statuses, columns, and applications, then deletes the user record and signs out; verify `pnpm typecheck` passes.

## 5. Integration verification

- [x] 5.1 Run `pnpm build`, `pnpm typecheck`, `pnpm lint`, `openspec validate guest-sync --strict`, and verify no secrets appear in build output or logs.

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
