# Proposal

## Why

`uni-tracker-srs.md` requires MongoDB Atlas with Prisma 6 as the persistence layer so signed-in users can store their applications in their own account (SRS sections 2 and 6, Phase 4). The project is still the bare Next.js 16 starter with no Prisma packages, schema, or server database client, so no server-side data layer exists yet.

This change lays the Prisma/MongoDB foundation only, keeping later Auth.js session wiring and table/sync features out of scope.

## What Changes

- Pin `prisma@^6` (dev) and `@prisma/client@^6` (runtime) with pnpm; Prisma 7 does not support MongoDB, so all Prisma packages stay on major version 6.
- Add `prisma/schema.prisma` with the MongoDB datasource and the three app models from SRS section 6 (`Status`, `Column`, `Application`), including `userId`-scoped unique/position indexes and soft-delete `deletedAt` fields.
- Add Auth.js Prisma adapter models (`User`, `Account`, `Session`, `VerificationToken`) in their MongoDB `ObjectId` form with cascade delete relations, so account deletion can remove all related data later.
- Add a server-only Prisma Client singleton at `src/server/db.ts` and package scripts for `prisma generate` and `prisma db push` (MongoDB has no Prisma Migrate).
- Align the project folder layout with the SRS `src/` structure so `src/server/db.ts` lives alongside the future `src/app/` and `src/auth.ts`: move the existing root `app/`, `components/`, `hooks/`, and `lib/` into `src/` and update TypeScript path aliases accordingly.
- Verify `DATABASE_URL` includes a database name, without committing or printing secrets.

Out of scope: Auth.js Google login, `src/auth.ts`, session-protected Server Actions, `RemoteStore`, guest sync, and any UI changes beyond what is required to keep the starter app running.

## Capabilities

### New Capabilities

- `database-persistence`: MongoDB/Prisma 6 data model for users, statuses, columns, and applications; server-only client access; schema deployment via `db push`.

### Modified Capabilities

None (no existing specs).

## Impact

- Dependencies: `package.json`, `pnpm-lock.yaml`; `prisma@6` and `@prisma/client@6`.
- New files: `prisma/schema.prisma`, `src/server/db.ts`, `.env.example` (keys only, no values).
- Moved files: `app/` → `src/app/`, `components/` → `src/components/`, `hooks/` → `src/hooks/`, `lib/` → `src/lib/`; `tsconfig.json` `@/*` path updated to `./src/*` per the Next.js 16 `src` folder convention.
- Scripts: add `db:generate`, `db:push` (and `postinstall` for client generation if verified safe with the Vercel build).
- Environment: reads existing `DATABASE_URL` from `.env` (already ignored by `.gitignore`); no secrets logged or committed.
- Downstream phases: provides the typed Prisma client consumed by future `src/auth.ts` and `src/server/actions/`.
