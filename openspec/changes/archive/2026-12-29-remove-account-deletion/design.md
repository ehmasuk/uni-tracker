# Design

## Context

See `proposal.md` for motivation. The app currently has account deletion functionality spread across:
- `src/server/actions/auth.ts` - `deleteAccountAction` server action that deletes user's statuses, columns, applications, sessions, accounts, and the user record
- `src/components/auth/account-menu.tsx` - "Delete account" menu item with confirmation dialog
- `src/app/page.tsx` - passes `deleteAccountAction` to `TrackerWorkspace`, which passes it to `AccountMenu`
- `Prisma schema` - User model with cascade delete for Account and Session records

The `TrackerWorkspace` component accepts `authControls` prop which includes `AccountMenu` with `deleteAccountAction`.

## Goals / Non-Goals

**Goals:**
- Remove account deletion functionality from the UI and server actions
- Keep sign-in and sign-out functionality intact
- Preserve user data persistence (no automatic deletion of user data)

**Non-Goals:**
- Remove the Prisma User model or database schema changes
- Remove Auth.js session management
- Add a new account recovery or deactivation feature

## Decisions

### 1. Remove `deleteAccountAction` server action

Remove the `deleteAccountAction` function from `src/server/actions/auth.ts`. The `signInWithGoogle` and `signOutAction` functions remain unchanged.

*Alternative considered:* Keep the server action but remove only the UI button. Rejected because dead server-side code that can never be invoked creates confusion and potential security surface.

### 2. Remove "Delete account" from AccountMenu

Remove the "Delete account" DropdownMenuItem and the delete confirmation Dialog from `src/components/auth/account-menu.tsx`. The `deleteAccountAction` prop is removed from `AccountMenuProps`.

*Alternative considered:* Keep the menu item but make it a no-op. Rejected because it would confuse users and leave dead code.

### 3. Remove `deleteAccountAction` prop from `TrackerWorkspace`

Remove the `deleteAccountAction` prop from `TrackerWorkspace` props and stop passing it to `AccountMenu`. The `TrackerWorkspace` no longer needs to handle account deletion.

*Alternative considered:* Pass a no-op function. Rejected because it adds unnecessary prop drilling for a removed feature.

### 4. Remove `deleteAccountAction` from `page.tsx`

Remove the import and prop passing of `deleteAccountAction` in `src/app/page.tsx`. The `signOutAction` remains.

### 5. Database schema unchanged

The Prisma schema keeps the User model with cascade delete for Account and Session records. Since account deletion through the UI is removed, the cascade delete is no longer triggered by user action, but the schema constraint remains for database integrity.

*Alternative considered:* Remove cascade delete from Prisma schema. Rejected because the database constraint is still valid and removing it requires a database migration.

## Risks / Trade-offs

- [Users cannot delete their accounts] → Users must contact support or an administrator to delete their account directly in the database
- [Orphaned data remains if users abandon accounts] → Expected behavior; no automatic data deletion mechanism is provided

## Migration Plan

1. Remove `deleteAccountAction` from `src/server/actions/auth.ts`
2. Remove "Delete account" menu item and confirmation dialog from `src/components/auth/account-menu.tsx`
3. Remove `deleteAccountAction` prop from `AccountMenu` component
4. Remove `deleteAccountAction` import and prop passing from `src/app/page.tsx`
5. Verify `pnpm typecheck`, `pnpm lint`, `pnpm build`

## Open Questions

None.
