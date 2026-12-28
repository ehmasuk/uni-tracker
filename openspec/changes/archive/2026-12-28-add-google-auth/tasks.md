# Tasks

## 1. Dependencies and environment

- [x] 1.1 Install `next-auth@5.0.0-beta.32` and `@auth/prisma-adapter@^2.11.3` with pnpm; verify `pnpm list next-auth @auth/prisma-adapter` shows those versions and install succeeds without peer errors for Next 16.
- [x] 1.2 Rename `GOOGLE_CLIENT_ID` → `AUTH_GOOGLE_ID` and `GOOGLE_CLIENT_SECRET` → `AUTH_GOOGLE_SECRET` in local `.env` without printing values; verify the new keys exist, the old keys are gone, `.env` is untracked, and `.env.example` matches the new names.

## 2. Auth core and session guard

- [x] 2.1 Create `src/auth.ts` with `PrismaAdapter(prisma)`, Google as the only provider, a `session` callback exposing `session.user.id`, and `next-auth` type augmentation; create `src/app/api/auth/[...nextauth]/route.ts` exporting `GET` and `POST` from `handlers`. Verify `pnpm typecheck` passes and `GET`/`POST` are the only exports.
- [x] 2.2 Create `src/server/auth.ts` starting with `import "server-only"` and exporting `requireUserId()` which resolves the user id from `auth()` and throws an unauthorized error when absent. Verify `pnpm typecheck` passes and no function parameter accepts a user id.

## 3. Auth actions and UI

- [x] 3.1 Create `src/server/actions/auth.ts` (`"use server"`) with `signInWithGoogle()`, `signOutAction()`, and `deleteAccountAction()` that uses `requireUserId()` and deletes the user's `Status`, `Column`, and `Application` records plus `User` in a transaction before signing out. Verify `pnpm typecheck` passes and no action takes a client-supplied `userId`.
- [x] 3.2 Update `src/app/page.tsx` to call `auth()` and render either the exact guest banner "Your data is saved only in this browser. Sign in with Google to keep it safe." with a Google sign-in button, or an account menu with sign-out and a delete-account confirmation dialog, using existing `src/components/ui/` primitives. Verify `pnpm typecheck`, `pnpm lint`, and that the guest banner text appears in the rendered homepage.
- [x] 3.3 Wrap `DropdownMenuLabel` in `DropdownMenuGroup` inside `src/components/auth/account-menu.tsx` so Base UI's `Menu.Group` context is present, and verify `pnpm typecheck`, `pnpm lint`, `pnpm build`, and that opening the signed-in account menu renders the name/email label without Base UI error #31.

## 4. Integration verification

- [x] 4.1 Run `pnpm build`; start the app and verify the guest homepage loads with HTTP 200 and no login redirect, `/api/auth/providers` lists only `google`, the Google sign-in action redirects to `accounts.google.com` with `/api/auth/callback/google`, and no `DATABASE_URL`, `AUTH_SECRET`, or Google secret value appears in output or logs.
