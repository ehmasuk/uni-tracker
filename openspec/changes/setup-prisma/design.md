# Design

## Context

See `proposal.md` and `specs/database-persistence/spec.md` for motivation and behavior. Current state observed in the repo:

- Next.js 16.5.3 App Router starter, React 19.3.1, TypeScript 5, Tailwind 4, shadcn/ui (`components.json` points `tailwind.css` at `app/globals.css`), pnpm 10.30.2.
- Application folders are at the repo root (`app/`, `components/`, `hooks/`, `lib/`), with `tsconfig.json` mapping `@/*` to `./*`, while `uni-tracker-srs.md` §6 specifies `src/app/`, `src/lib/`, `src/server/`.
- `.env` already contains `DATABASE_URL` (valid `mongodb` URI with database name), `AUTH_SECRET`, `AUTH_URL`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`; `.gitignore` ignores `.env*`. Google variable names will be reconciled with `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` in the later Auth.js change.
- Per `node_modules/next/dist/docs/app/api-reference/file-conventions/src-folder.md`, `src/app` is ignored when a root `app/` exists, so moving to `src/` must be a complete switch, not a partial one.

## Goals / Non-Goals

**Goals:**
- Establish a working, typed Prisma 6 + MongoDB Atlas schema matching SRS §6, including Auth.js adapter collections.
- Provide a server-only shared Prisma Client that later Server Actions and Auth.js can consume without refactoring paths.
- Make schema deployment repeatable via pnpm scripts on a clean checkout.

**Non-Goals:**
- No Auth.js configuration, Google OAuth, session reading, or user-scoped Server Actions (next phase).
- No `TrackerStore` implementations, guest import, trash purging, or UI work beyond keeping the starter page compiling.
- No `prisma migrate` setup, seed scripts, or database backups.

## Decisions

### 1. Pin Prisma 6.19.x with `prisma-client-js`

Install `prisma@~6.19` as a dev dependency and `@prisma/client@~6.19` as a runtime dependency using the `prisma-client-js` generator (default `node_modules/.prisma/client` output). Prisma 7 has no MongoDB support, and Prisma 8 MongoDB support is Early Access; SRS §2 mandates Prisma 6. Keeping the default generator avoids custom output paths and Vercel build surprises. Alternatives considered: Prisma 7/8 (rejected for MongoDB support/stability), custom `src/generated/prisma` output (unnecessary extra config and ignore rules).

### 2. Single schema file with app models plus Auth.js MongoDB adapter models

`prisma/schema.prisma` contains:
- `datasource db { provider = "mongodb"; url = env("DATABASE_URL") }` and `generator client { provider = "prisma-client-js" }`.
- `Status`, `Column`, `Application` exactly as specified in SRS §6: `id String @id @default(auto()) @map("_id") @db.ObjectId`, `userId String @db.ObjectId` with compound indexes (`@@unique([userId, key])`, `@@index([userId, statusKey, position])`), `Float` positions for gap-based reordering, `Json` values on `Application`, and `DateTime? deletedAt` for 30-day trash support.
- `User`, `Account`, `Session`, `VerificationToken` from the official Auth.js Prisma adapter MongoDB schema, with `@db.ObjectId` on `userId` and `@db.String` on token fields, plus `onDelete: Cascade` on `Account.user` and `Session.user`. `Authenticator` is omitted because WebAuthn is not in the SRS.

Auth.js adapter models are added now because adding collections later requires re-running `db push`, and account deletion semantics (SRS FR19) depend on them. Application records are deleted explicitly when an account is deleted, as SRS §6 requires.

### 3. Server-only singleton client

`src/server/db.ts` starts with `import "server-only"` (Next.js 16 handles this import internally and supplies its types; no npm package required), then creates one `PrismaClient` on `globalThis` outside production to survive dev hot reloads, and exports `prisma`. No `serverExternalPackages` change is needed for the Node.js runtime; `next build` verification will catch any bundling issue.

### 4. Migrate starter folders into `src/`

Move `app/` → `src/app/`, `components/` → `src/components/`, `hooks/` → `src/hooks/`, `lib/` → `src/lib/`; keep `public/` and config files at the root. Update `tsconfig.json` `paths["@/*"]` to `["./src/*"]` and `components.json` `tailwind.css` to `"src/app/globals.css"`. Tailwind v4's automatic source detection in Next.js 16 does not need a content path change. Alternative: keep root folders and only add `src/server/` — rejected because it diverges from SRS §6 and would require moving files again in later phases.

### 5. pnpm scripts for client generation and schema push

Add `"db:generate": "prisma generate"`, `"db:push": "prisma db push"`, and `"postinstall": "prisma generate"` (so a fresh `pnpm install` produces a typed client; `prisma generate` reads `schema.prisma` only and does not require a live database connection). `prisma db push` is the only schema deployment mechanism because MongoDB has no Prisma Migrate.

## Risks / Trade-offs

- [Prisma 6 is an older line (6.19 is its final release)] → Pinned to `~6.19` per SRS §2; all DB calls will live under `src/server/` so the ORM can be swapped later. Do not upgrade Prisma major versions without checking MongoDB support.
- [`db push` can drop or alter collections/indexes when the schema changes] → Run `prisma db push` only against the intended database named in `DATABASE_URL`; never use `--accept-data-loss` without reviewing the diff.
- [Moving starter files into `src/` can break imports or shadcn CLI paths] → Update `tsconfig.json` and `components.json` together, then verify with `pnpm typecheck`, `pnpm lint`, and `pnpm build`.
- [MongoDB transactions require a replica set] → Atlas provides one by default; confirmed against `DATABASE_URL` pointing to an Atlas cluster.
- [Secret exposure via logs or commits] → `.env*` is already gitignored; scripts and verification must never print credential values, only success/failure status.

## Migration Plan

1. Apply dependency, folder, schema, and client changes in one change set so the app stays buildable.
2. Run `pnpm install`, `pnpm db:generate`, `pnpm db:push` against the configured Atlas database; verify the expected collections/indexes exist without printing credentials.
3. Verify `pnpm typecheck`, `pnpm lint`, and `pnpm build` pass.
4. Rollback: revert the commit and run `prisma db push` with the prior `schema.prisma` if indexes were created; dropping a newly created empty database is safe because no user data exists yet.

## Open Questions

None. Google OAuth variable renaming (`GOOGLE_CLIENT_ID` → `AUTH_GOOGLE_ID`, etc.) is deferred to the Auth.js change because it does not affect Prisma setup or this change's tasks.
