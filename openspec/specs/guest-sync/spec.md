# guest-sync Specification

## Purpose

Lets signed-in users persist data to MongoDB via a server-side store, keep a per-user cache for fast loading and offline read-only access, and import guest data on first sign-in without duplicates or data loss.

## Requirements

### Requirement: RemoteStore server-side persistence

The system SHALL provide a `RemoteStore` implementing `TrackerStore` through Server Actions. Every Server Action SHALL read the user from the session and MUST NOT accept a `userId` from the client. Every query MUST filter by `userId` so two accounts cannot read or modify each other's records.

#### Scenario: Reading data as a signed-in user
- **WHEN** a signed-in user loads the tracker
- **THEN** the server returns only that user's statuses, columns, and applications

#### Scenario: Writing data as a signed-in user
- **WHEN** a signed-in user edits a cell or moves an application
- **THEN** the server updates only that user's record and rejects any client-supplied `userId`

### Requirement: Per-user read/write cache

The system SHALL maintain a per-user cache keyed by `uni-tracker:user:<userId>`. The app SHALL show cached data first, then refresh from the server. Edits SHALL be applied optimistically and rolled back with an error message on failure.

#### Scenario: Loading cached data
- **WHEN** a signed-in user opens the app
- **THEN** the cached data is shown immediately while the server refresh happens in the background

#### Scenario: Optimistic edit with rollback
- **WHEN** a server write fails
- **THEN** the edit is rolled back and an error message is shown

### Requirement: Guest data import on first sign-in

On first sign-in, the system SHALL upload guest data to the server and clear the guest copy only after the server confirms. Statuses and columns SHALL be merged by `key`; guest applications SHALL be added under new positions. Repeating an import SHALL create no duplicates.

#### Scenario: First sign-in imports guest data
- **WHEN** a guest signs in with Google for the first time
- **THEN** the guest's statuses, columns, and applications are uploaded and merged by key, and the guest copy is cleared after server confirmation

#### Scenario: Repeated import creates no duplicates
- **WHEN** a user signs in again after a previous import
- **THEN** no duplicate statuses, columns, or applications are created

#### Scenario: Never overwrite account data
- **WHEN** guest data conflicts with existing account data
- **THEN** account data is preserved and guest data is merged by key without overwriting

### Requirement: Offline read-only access

Signed-in users SHALL see cached data read-only when offline. Guests SHALL keep editing data in an already loaded page.

#### Scenario: Offline signed-in access
- **WHEN** a signed-in user opens the app offline
- **THEN** the cached data is shown read-only

#### Scenario: Guest offline editing
- **WHEN** a guest edits data in an already loaded page offline
- **THEN** the edits are saved to localStorage

### Requirement: Logout cache clearing

The system SHALL clear the signed-in user's cache on logout.

#### Scenario: Logging out
- **WHEN** a signed-in user chooses Sign out
- **THEN** the user's cache is cleared and the guest banner is shown

### Requirement: Account data deletion

The system SHALL delete a user's statuses, columns, and applications when the account is deleted.

#### Scenario: Deleting an account
- **WHEN** a user deletes their account
- **THEN** all of that user's statuses, columns, and applications are deleted
