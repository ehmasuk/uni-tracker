# Proposal

## Why

SRS §2, §3, §6, and §8 (Phase 4) require Google-only sign-in via Auth.js v5 with the Prisma adapter so signed-in users have their own isolated MongoDB data while guests can still use the app. Prisma models and collections are already in place, but there is no authentication, session, or account control yet.

## What Changes

- Add `next-auth@5.0.0-beta.32` and `@auth/prisma-adapter` (Google OAuth only; no credentials or other providers).
- Add `src/auth.ts` with `PrismaAdapter(prisma)` and the `Google` provider, exporting `handlers`, `auth`, `signIn`, and `signOut`; add `src/app/api/auth/[...nextauth]/route.ts` exporting the GET/POST handlers.
- **BREAKING (env var names):** Rename `GOOGLE_CLIENT_ID` → `AUTH_GOOGLE_ID` and `GOOGLE_CLIENT_SECRET` → `AUTH_GOOGLE_SECRET` in local `.env` so Auth.js v5 auto-detects them; keep `AUTH_SECRET` and `DATABASE_URL`. No secret values are printed or committed.
- Add a server-only session guard that reads the user from the Auth.js session and returns the authenticated `userId`, so future Server Actions never accept a client-supplied `userId` and always filter queries by the session user.
- Add minimal auth UI: the exact SRS guest banner with a "Sign in with Google" button, and an account menu for signed-in users with sign-out and account deletion (with confirmation). Guests remain allowed on the homepage with no forced redirect.
- Add Server Actions for Google sign-in, sign-out, and account deletion (FR19): delete the user's `Status`, `Column`, and `Application` records explicitly before deleting the `User` record, relying on cascade delete for `Account` and `Session`.

Out of scope: guest-to-account data upload/merge (FR15–FR16), `LocalStore`/`RemoteStore`, client cache, offline read-only mode, logout cache clearing (FR17–FR18), tracker table/status/column/trash features, SRS opencode skills, and CSV/file upload.

## Capabilities

### New Capabilities

- `user-auth`: Google-only authentication with Auth.js v5 and Prisma adapter, session-derived user identity for server-side data scoping, guest access preservation, sign-out, and account deletion.

### Modified Capabilities

None (`database-persistence` and `global-ui-kit` requirements are unchanged).

## Impact

- Dependencies: `next-auth@5.0.0-beta.32`, `@auth/prisma-adapter@^2.11.3`; `pnpm-lock.yaml`.
- New files: `src/auth.ts`, `src/app/api/auth/[...nextauth]/route.ts`, `src/server/auth.ts` (session guard), `src/server/actions/auth.ts`, `src/components/auth/*`.
- Modified files: `.env` (key rename only), `src/app/page.tsx` (or root layout) to render the guest banner / account menu.
- External setup: Google OAuth callback URIs `http://localhost:3000/api/auth/callback/google` and `https://<vercel-domain>/api/auth/callback/google`.
- Downstream phases: guest sync, `RemoteStore`, and user-scoped Server Actions consume `auth()` / the session guard.
