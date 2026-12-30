# uni-tracker: SRS and system design (version 1)

## 1. Purpose
A clean, spreadsheet-like web app for tracking university applications. Public. Each user sees only their own data.

## 2. Stack
| Part | Choice |
|---|---|
| Framework | Next.js (App Router), TypeScript |
| UI | Tailwind, shadcn/ui, light mode, English |
| Database | MongoDB Atlas |
| ORM | Prisma 6 (`prisma@6`, `@prisma/client@6`). Prisma 7 has no MongoDB support |
| Auth | Auth.js (`next-auth@beta`), Google only, `@auth/prisma-adapter` |
| Validation | Zod |
| Package manager | pnpm |
| Hosting | Vercel free subdomain |

**Known risk:** Prisma 6 is an older line. Keep all database calls in `src/server/` so the ORM can be replaced later. Do not upgrade Prisma major versions without checking MongoDB support.

## 3. Users
- **Guest:** every feature, data saved in localStorage, sees a banner inviting sign-up.
- **Signed-in user:** data saved in MongoDB, with a local copy for fast loading.

## 4. Functional requirements

### Applications
- FR1: The New application dialog asks only for status, university name, and subject name; all three fields are required, and remaining details are edited from the row after adding. Adding inside a status group opens the same dialog with that status preselected.
- FR2: Edit cells inline; save automatically.
- FR3: All columns visible, with horizontal scroll. The university column stays visible on wide screens.
- FR4: A "Move to" menu on each row changes its status, on desktop and mobile. A moved row goes to the end of the group.
- FR5: Delete shows Undo. Deleted items stay in Trash for 30 days, can be restored, then are removed.

### Statuses (the group titles)
- FR6: Initial statuses: Enlisted, Eligible, Not eligible, Will apply, Applied, Accepted, Rejected, Skipped.
- FR7: Add, rename, recolor, reorder, delete. Changing a status moves the row.
- FR8: Deleting a status with rows requires choosing a destination, including rows in Trash. The only remaining status with rows cannot be deleted until another status is added.

### Columns
- FR9: Built-in: University, Subject, City, Start date, End date, Applied date, Class start, Type (Restricted / Non restricted), Priority (High / Medium / Low), Semester fee, Apply via (uni-assist / Website / Both), IELTS, Late arrival, Deferral, Link, Contact, Comment.
- FR10: Built-in columns can be renamed and reordered, not deleted.
- FR11: Custom columns: text, long text, number, date, dropdown, checkbox, link. A column exists on every row.
- FR12: "Used for statuses": empty means all. In other statuses the cell is greyed out with "—". Values are never erased.
- FR13: Applied date defaults to all of Applied, Accepted, Rejected, and is filled with today when a row first becomes Applied.
- FR14: Deleted custom columns go to Trash with their values.

### Dates
Start and end are optional. End cannot be before start.

| Condition | Color |
|---|---|
| Start date is in the future | Green |
| Start date is today or past | Red |
| End date is more than 30 days away | Green |
| End date is within 30 days, including today | Yellow |
| End date is past | Red |

Show a text label too: "Opens in X days", "X days left", "Open" (start only, reached) or "Closed". With no dates, show "—". Store dates as `YYYY-MM-DD` and compare with the user's local date.

### Guest, sync and offline
- FR15: On first sign-in, upload guest data. Clear the guest copy only after the server confirms.
- FR16: Never overwrite account data with guest data. Merge statuses and columns by `key`; add guest applications under new positions. Repeating an import creates no duplicates.
- FR17: Offline, signed-in users see cached data read-only. Guests can keep editing data in an already loaded page.
- FR18: Logout clears that user's cache.
- FR19: Users can delete their account and all data.

### Not in version 1
Row drag and drop, sorting (both planned later), email reminders, dark mode. **Never:** CSV import/export, file uploads.

## 5. UI
- No sidebar. Slim top bar: name, search, "New application", columns, trash, sign-in or account menu.
- Filters: status, type, priority.
- One table with a heading row per status showing its count; collapsible.
- Guest banner: "Your data is saved only in this browser. Sign in with Google to keep it safe."
- Mobile: same table with horizontal scroll, large touch targets.

## 6. System design

### Data flow
The UI talks to one `TrackerStore` interface with two implementations:
- `LocalStore`: localStorage key `uni-tracker:guest`.
- `RemoteStore`: Server Actions, with cache key `uni-tracker:user:<userId>`. Show the cache first, then refresh. Apply edits optimistically and roll back with a message on failure.

Both use the same data shape and client-generated UUID `key` values, so importing guest data is simple. Loading the app must not require login.

### Prisma schema (app models)
```prisma
datasource db {
  provider = "mongodb"
  url      = env("DATABASE_URL")
}

model Status {
  id        String    @id @default(auto()) @map("_id") @db.ObjectId
  userId    String    @db.ObjectId
  key       String
  name      String
  color     String
  position  Float
  deletedAt DateTime?
  @@unique([userId, key])
}

model Column {
  id         String    @id @default(auto()) @map("_id") @db.ObjectId
  userId     String    @db.ObjectId
  key        String
  name       String
  type       String
  builtIn    Boolean
  options    String[]
  statusKeys String[]
  position   Float
  deletedAt  DateTime?
  @@unique([userId, key])
}

model Application {
  id        String    @id @default(auto()) @map("_id") @db.ObjectId
  userId    String    @db.ObjectId
  key       String
  statusKey String
  position  Float
  values    Json
  updatedAt DateTime  @updatedAt
  deletedAt DateTime?
  @@unique([userId, key])
  @@index([userId, statusKey, position])
}
```
Add the Auth.js `User`, `Account`, `Session` and `VerificationToken` models from the official Prisma adapter guide, in their MongoDB form, with cascade delete. Delete app records explicitly when an account is deleted.

Use `prisma db push` (MongoDB has no Prisma Migrate). Purge trash older than 30 days when a user's data is loaded, and filter expired guest items the same way.

### Security
- Every Server Action reads the user from the session. Never accept `userId` from the client.
- Every query filters by `userId`.
- Validate all input with Zod, including imported guest data. Limit sizes.
- Render only `http` and `https` links.
- Secrets stay in `.env`, which is not committed.

Environment variables: `DATABASE_URL` (include the database name), `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`. If the Google variables have other names, rename them.

Google redirect URIs: `http://localhost:3000/api/auth/callback/google` and the same path on the Vercel domain.

### Folder structure
```
prisma/schema.prisma
src/auth.ts
src/app/            page.tsx, api/auth/[...nextauth]/route.ts
src/components/     table/, statuses/, columns/, trash/, ui/
src/lib/            types.ts, dates.ts, validation.ts
src/lib/store/      tracker-store.ts, local-store.ts, remote-store.ts
src/server/         db.ts, actions/
.opencode/skills/
```

## 7. opencode skills
Create each as `.opencode/skills/<name>/SKILL.md`, with `name` and `description` in the frontmatter. The agent loads the matching skill before building that feature.

| Skill | Use it for | Must say |
|---|---|---|
| `nextjs-app` | Project setup, routes, actions | App Router, server/client boundaries, check docs for the installed version |
| `prisma-mongodb` | Schema and queries | Prisma 6 only, `db push`, ObjectId types, filter by `userId` |
| `authjs-google` | Login and logout | Auth.js v5, Google only, Prisma adapter, guests stay allowed |
| `guest-sync` | Storage, cache, import | Sections 4 and 6 sync rules |
| `tracker-table` | Table, statuses, columns | FR1 to FR14, date colors |
| `ui-style` | All UI | shadcn/ui, light mode, no sidebar, mobile |
| `testing` | Every feature | Vitest for logic, Playwright for main flows |

## 8. Build phases
| Phase | Work | Done when |
|---|---|---|
| 0 | Create skills, then the project | App runs; skills are listed |
| 1 | Types, `LocalStore`, table, inline editing | Guest data survives refresh |
| 2 | Statuses, "Move to" menu, date colors | All FR6 to FR8 and date cases pass |
| 3 | Custom columns, filters, search, trash | Restore works |
| 4 | Atlas, Prisma, Google login | Two users cannot see each other's data |
| 5 | `RemoteStore`, cache, guest import | Import twice gives no duplicates |
| 6 | Mobile polish, tests, deploy | Main flows pass on Vercel |

## 9. First prompt for opencode
> Read `uni-tracker-srs.md`. First create the skills in section 7 under `.opencode/skills/`, checking current official documentation for the versions in section 2. Then show me a plan for phase 0 and wait for my approval. Build one phase at a time, and never print or commit secrets.
