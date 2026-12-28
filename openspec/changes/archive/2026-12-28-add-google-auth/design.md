# Design

## Context

See `proposal.md` and `specs/user-auth/spec.md` for motivation and requirements. Observed project state:

- Next.js 16.5.3 App Router, React 19.3.1, Prisma 6.19.3 with MongoDB Atlas; `prisma/schema.prisma` already has `User`, `Account`, `Session`, and `VerificationToken` in Auth.js MongoDB adapter form with `onDelete: Cascade` on `Account`/`Session`.
- `src/server/db.ts` exports a `server-only` Prisma singleton; `src/components/ui/` has Button, DropdownMenu, Dialog, Alert, Badge, and a root-mounted `<Toaster />`.
- `.env` has `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `DB_NAME`, and `JWT_SECRET`; `.env.example` already lists `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.
- Registry check: `next-auth@5.0.0-beta.32` declares peer `next: ^14 || ^15 || ^16` and `react: ^18.2 || ^19`; `@auth/prisma-adapter@2.11.3` supports `@prisma/client >= 6`.

## Goals / Non-Goals

**Goals:**
- Complete Google-only sign-in/sign-out and account deletion on top of the existing Prisma adapter collections.
- Provide one trusted server-side helper that resolves the session user so all later Server Actions isolate data per user.
- Keep guests fully able to load the homepage and see the exact SRS sign-up banner.

**Non-Goals:**
- No guest-to-account data import, `LocalStore`/`RemoteStore`, local cache, or offline read-only mode (FR15–FR18).
- No tracker table/status/column/trash features, no SRS skills, no password or multi-provider login.

## Decisions

### 1. Auth.js v5 with Prisma adapter and database sessions

Install pinned `next-auth@5.0.0-beta.32` and `@auth/prisma-adapter@^2.11.3`. `src/auth.ts` calls `NextAuth({ adapter: PrismaAdapter(prisma), providers: [Google] })` and exports `{ handlers, auth, signIn, signOut }`. `src/app/api/auth/[...nextauth]/route.ts` re-exports `GET` and `POST` from `handlers`. With an adapter and no explicit `session.strategy`, Auth.js uses database sessions stored in the existing `Session` collection; sign-out deletes the session record. Bearer/JWT sessions were rejected because the SRS expects adapter-backed sessions and server-side revocation on sign-out/account deletion.

### 2. Type-safe session user id

With database sessions, `callbacks.session({ session, user })` sets `session.user.id = user.id`, and a `next-auth` module augmentation declares `Session.user.id: string` so TypeScript callers get a non-optional id. A separate server-only guard `src/server/auth.ts` (`requireUserId()`) calls `auth()` and throws a plain `Error("Unauthorized")` if absent; future Server Actions call it and pass the returned `userId` into every Prisma `where` clause. Next.js's `unauthorized()` was considered but requires experimental `authInterrupts`, so a plain error avoids experimental config.

### 3. Environment variable rename and callback URI

Rename only the two Google keys in local `.env` (`GOOGLE_CLIENT_ID` → `AUTH_GOOGLE_ID`, `GOOGLE_CLIENT_SECRET` → `AUTH_GOOGLE_SECRET`) without printing values; leave `DB_NAME` and `JWT_SECRET` untouched. Auth.js v5 auto-detects `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, and `AUTH_SECRET`. `.env.example` already documents the target names. Google Cloud Console must register `http://localhost:3000/api/auth/callback/google` and `https://<vercel-domain>/api/auth/callback/google` (documented in the README/planning artifacts, not changed by code).

### 4. Server-rendered auth UI using existing UI kit

`src/app/page.tsx` becomes an async Server Component that calls `auth()` and renders either:
- Guest: an `<Alert>` with exact SRS text "Your data is saved only in this browser. Sign in with Google to keep it safe." plus a Google sign-in `<Button>`.
- Signed-in: a `<DropdownMenu>` showing name/email, Sign out, and Delete account (with a `<Dialog>` confirmation). Because `DropdownMenuLabel` maps to Base UI's `Menu.GroupLabel`, it MUST be rendered inside `<DropdownMenuGroup>` (`Menu.Group`); otherwise opening the menu throws Base UI error #31 (`MenuGroupContext is missing`) at runtime.

Actions live in `src/server/actions/auth.ts` (`"use server"`): `signInWithGoogle()` calls `signIn("google")`, `signOutAction()` calls `signOut({ redirectTo: "/" })`, and `deleteAccountAction()` resolves `userId` via `requireUserId()`, deletes `Status`, `Column`, and `Application` records for that `userId` inside `prisma.$transaction` followed by `prisma.user.delete({ where: { id: userId } })` (cascade removes `Account`/`Session`), then signs out. No client passes a user id. Server rendering avoids client-side session hydration mismatches at the cost of making the homepage dynamic, which is required for session-aware UI.

## Risks / Trade-offs

- [Auth.js v5 is still beta] → Pin exact `5.0.0-beta.32` (verified Next 16 peer support); do not auto-upgrade to new betas without checking build and OAuth callback.
- [Google OAuth needs external console configuration] → Rename env keys and verify the app redirects to Google's authorization URL; full callback success requires the redirect URI to be registered in Google Cloud Console by the project owner.
- [Account deletion is irreversible] → Require an explicit confirmation dialog and scope every delete by the session-derived `userId`; use a transaction so partial deletion cannot leave orphaned data (Atlas provides the required replica set).
- [Calling `auth()` makes the homepage dynamic] → Expected for session-aware UI; guest access still works with no login redirect, and no client-side session state is hydrated.
- [Base UI group-part context errors are runtime-only] → `pnpm typecheck` and `pnpm build` do not catch missing `Menu.Group` ancestors for `DropdownMenuLabel`; verify the signed-in account menu actually opens in a browser or integration check.
- [Secret exposure] → `.env*` remains gitignored apart from `.env.example`; verification checks key presence and flow behavior only, never printing secret values.

## Migration Plan

1. Install pinned dependencies and rename the two Google env keys locally.
2. Add `src/auth.ts`, the `[...nextauth]` route handler, `src/server/auth.ts`, `src/server/actions/auth.ts`, and the auth UI on the homepage.
3. Verify `pnpm typecheck`, `pnpm lint`, `pnpm build`, homepage rendering for guests, the Google sign-in redirect URL, and user-scoped deletion logic without printing secrets.
4. Rollback: revert the commit and rename the two `.env` keys back to their previous names.

## Open Questions

None.
