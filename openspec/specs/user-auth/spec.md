# user-auth Specification

## Purpose

Lets users sign in with Google only while keeping guest access available, and gives server-side operations a trusted session-derived user identity for isolating each account's data.

## Requirements

### Requirement: Google-only authentication

The system SHALL offer Google as the sole sign-in method and MUST NOT provide credentials, email/password, or other OAuth providers. Signing in SHALL create or reuse the user's account and establish a session.

#### Scenario: Signing in with Google
- **WHEN** a user completes the Google OAuth flow
- **THEN** the user is persisted with their Google account link and receives a session tied to that user
- **AND** no other sign-in method is exposed in the UI

### Requirement: Guest access remains allowed

The system SHALL allow unauthenticated visitors to load the homepage without a redirect. Guests MUST see the banner "Your data is saved only in this browser. Sign in with Google to keep it safe." with a Google sign-in action.

#### Scenario: Visiting the homepage as a guest
- **WHEN** an unauthenticated visitor opens the homepage
- **THEN** the page renders normally without redirecting to a login route
- **AND** the exact guest banner and sign-in action are visible

### Requirement: Session lifecycle

The system SHALL maintain a server-backed session for signed-in users and SHALL invalidate that session on sign-out. Session state MUST NOT be supplied by the client.

#### Scenario: Signing out
- **WHEN** a signed-in user chooses Sign out
- **THEN** the session is invalidated on the server
- **AND** the next page load shows the guest banner instead of the account menu

### Requirement: Trusted server-side user identity

Server-side data operations SHALL obtain the user identity exclusively from the authenticated session and MUST NOT accept a user identifier from client input. Every data query MUST be filtered by that session user so two accounts cannot read or modify each other's records.

#### Scenario: Signed-in request for user data
- **WHEN** a signed-in user triggers a server-side data operation
- **THEN** the operation resolves the user from the session and filters by that user only
- **AND** records belonging to other users are never returned or modified

#### Scenario: Unauthenticated server data operation
- **WHEN** an unauthenticated request attempts a protected server-side data operation
- **THEN** the operation is rejected before touching the database
- **AND** no user identifier from the request is accepted as a substitute

### Requirement: Account deletion

A signed-in user SHALL be able to delete their account and all associated data. Deletion MUST remove every status, column, and application belonging to that user as well as authentication records, then end the session.

#### Scenario: Deleting an account
- **WHEN** a signed-in user confirms account deletion
- **THEN** all of that user's statuses, columns, applications, accounts, and sessions are removed
- **AND** the user is signed out and the guest experience is restored

### Requirement: Authentication configuration

The system SHALL read Google credentials from `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`, and the session secret from `AUTH_SECRET`, alongside `DATABASE_URL`. Secrets MUST stay in uncommitted environment files and MUST NOT be logged or committed. The OAuth callback path SHALL be `/api/auth/callback/google`.

#### Scenario: Configuring Google OAuth
- **WHEN** Google credentials and `AUTH_SECRET` are set in the local environment
- **THEN** the sign-in flow redirects to Google and handles the callback at `/api/auth/callback/google`
- **AND** no secret value appears in logs, source files, or commits
