# Tasks

## 1. Align folder layout and install Prisma 6

- [x] 1.1 Move `app/`, `components/`, `hooks/`, and `lib/` into `src/`, update `tsconfig.json` `paths["@/*"]` to `["./src/*"]`, and update `components.json` `tailwind.css` to `"src/app/globals.css"`; verify no root `app/` remains and `pnpm typecheck` passes.
- [x] 1.2 Install `prisma@~6.19` (dev) and `@prisma/client@~6.19` (runtime) with pnpm; verify `pnpm list prisma @prisma/client` reports only 6.x versions.

## 2. Define the MongoDB schema

- [x] 2.1 Create `prisma/schema.prisma` with the `mongodb` datasource reading `env("DATABASE_URL")` and the `prisma-client-js` generator; verify `pnpm exec prisma validate` succeeds.
- [x] 2.2 Add `Status`, `Column`, and `Application` models from SRS §6 with `@db.ObjectId` IDs and `userId`, `@@unique([userId, key])`, `@@index([userId, statusKey, position])`, `Json` values, and `deletedAt`; verify `pnpm exec prisma validate` and `pnpm db:generate` succeed.
- [x] 2.3 Add Auth.js MongoDB adapter models `User`, `Account`, `Session`, and `VerificationToken` with `@db.ObjectId` references and `onDelete: Cascade` on `Account.user` and `Session.user`; verify `pnpm exec prisma validate` succeeds and generated client types include all seven models.

## 3. Server client, scripts, and environment documentation

- [x] 3.1 Add `src/server/db.ts` with `import "server-only"` and a `globalThis`-cached `PrismaClient` exported as `prisma`; verify `pnpm typecheck` passes and a temporary client-component import fails the build (then remove the temporary import).
- [x] 3.2 Add `db:generate`, `db:push`, and `postinstall` (`prisma generate`) scripts to `package.json`; verify `pnpm db:generate` regenerates the client without a database connection.
- [x] 3.3 Add `.env.example` listing `DATABASE_URL`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, and `AUTH_URL` with placeholder values only; verify no real secret values appear in the file or in `git status` tracked files.

## 4. Integration verification

- [x] 4.1 Confirm `DATABASE_URL` contains a `mongodb`/`mongodb+srv` URI with a database name without printing its value, then run `pnpm db:push` and verify the seven collections and their indexes are created in that Atlas database.
- [x] 4.2 Run `pnpm typecheck`, `pnpm lint`, and `pnpm build`; verify all three succeed and that no `DATABASE_URL` value appears in build output or logs.
