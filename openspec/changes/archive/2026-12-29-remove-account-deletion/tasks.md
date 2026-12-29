# Tasks

## 1. Remove delete account server action

- [x] 1.1 Remove `deleteAccountAction` from `src/server/actions/auth.ts`; verify `pnpm typecheck` passes.

## 2. Remove delete account UI

- [x] 2.1 Remove "Delete account" DropdownMenuItem and confirmation dialog from `src/components/auth/account-menu.tsx`; remove `deleteAccountAction` prop from `AccountMenuProps`; verify `pnpm typecheck` passes.

## 3. Remove delete account from page and workspace

- [x] 3.1 Remove `deleteAccountAction` import and prop passing from `src/app/page.tsx`; verify `pnpm typecheck` passes.

## 4. Integration verification

- [x] 4.1 Run `pnpm build`, `pnpm typecheck`, `pnpm lint`, `openspec validate remove-account-deletion --strict`; verify no account deletion UI or server action remains; verify no secrets appear in build output or logs.

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
