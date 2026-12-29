# Proposal

## Why

Account deletion adds complexity (cascade deletion of statuses, columns, applications, sessions, and accounts) without clear user benefit. Removing it simplifies the authentication flow: users can sign in and sign out, but cannot delete their account through the UI.

## What Changes

- Remove `deleteAccountAction` Server Action from `src/server/actions/auth.ts`
- Remove "Delete account" button and confirmation dialog from `src/components/auth/account-menu.tsx`
- Remove `deleteAccountAction` prop passing from `src/app/page.tsx` through `TrackerWorkspace` to `AccountMenu`
- Remove `deleteAccountAction` prop from `AccountMenu` component
- **BREAKING**: Users can no longer delete their account through the UI; accounts persist until manually removed from the database

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `user-auth`: "Account deletion" requirement is removed; users can no longer delete their account through the UI
- `database-persistence`: "Account and authentication records" requirement is updated to remove cascade deletion on user deletion

## Impact

- Removed files: none (existing files modified in place)
- Modified files: `src/server/actions/auth.ts`, `src/components/auth/account-menu.tsx`, `src/app/page.tsx`, `src/lib/store/remote-store.ts`
- Specs: delta specs for `user-auth` and `database-persistence`
