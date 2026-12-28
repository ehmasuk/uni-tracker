# database-persistence Specification

## Purpose

Provides a persistent, per-user MongoDB data model for university application tracking, with version-compatible database tooling and server-only access to stored records.

## Requirements

### Requirement: MongoDB-compatible ORM version

The system SHALL use Prisma major version 6 for both schema tooling and the runtime database client, because later Prisma 7 releases do not support MongoDB. Package resolution MUST keep tooling and client on the same major version.

#### Scenario: Installing database dependencies
- **WHEN** dependencies are installed from `package.json`
- **THEN** both Prisma CLI and runtime client resolve to version 6.x
- **AND** no Prisma 7 package is present

### Requirement: Connection configuration

The system SHALL read the database connection string from the `DATABASE_URL` environment variable, which MUST include an explicit database name in the MongoDB URI. Secrets MUST remain in uncommitted environment files and MUST NOT be logged, printed, or committed.

#### Scenario: Valid connection string
- **WHEN** `DATABASE_URL` contains a MongoDB URI with a database name
- **THEN** schema deployment commands connect to that database successfully

#### Scenario: Missing database name
- **WHEN** `DATABASE_URL` omits the database name
- **THEN** schema deployment fails with a configuration error rather than writing to a default database

### Requirement: User-owned records

Every status, column, and application record SHALL carry its owning user identifier, and queries MUST be able to scope all reads and writes to a single user. A user's client-generated `key` MUST be unique within that user's collection while remaining independent across users.

#### Scenario: Two users with the same client key
- **WHEN** two different users each create a status with the same `key`
- **THEN** both records are stored independently
- **AND** neither user's query returns the other user's record

#### Scenario: Duplicate key for one user
- **WHEN** one user attempts to create a second record with an existing `key` in the same collection
- **THEN** the database rejects the duplicate

### Requirement: Application data shape

The persisted application record SHALL store its status reference, a fractional position for ordering, and a flexible JSON value map for all built-in and custom column values, plus last-updated and optional soft-delete timestamps.

#### Scenario: Storing custom column values
- **WHEN** an application is saved with values for built-in and custom columns
- **THEN** all values are persisted in the value map without requiring schema changes per column
- **AND** the record retains its status reference, position, and update timestamp

#### Scenario: Soft-deleting an application
- **WHEN** an application is marked as deleted
- **THEN** its soft-delete timestamp is recorded while the record and its values remain retrievable for restoration until purged

### Requirement: Status and column metadata

The system SHALL persist statuses with name, color, fractional position, default flag, and soft-delete timestamp, and columns with name, type, built-in flag, dropdown options, status applicability keys, fractional position, and soft-delete timestamp.

#### Scenario: Storing a status-scoped column
- **WHEN** a custom column is configured for a subset of statuses
- **THEN** the column stores its applicability status keys alongside its options and position

#### Scenario: Marking a status as default
- **WHEN** a status is designated as the default
- **THEN** its default flag is persisted and queryable per user

### Requirement: Account and authentication records

The system SHALL persist user, account, session, and verification-token records using MongoDB ObjectId identifiers for records and user references, with cascade deletion of account and session records when the user is deleted.

#### Scenario: Deleting a user account
- **WHEN** a user record is deleted
- **THEN** all of that user's account and session records are deleted automatically

### Requirement: Server-only database access

Database client access SHALL be confined to server-side code so that connection credentials and database queries are never bundled into client-side JavaScript. A single shared client instance MUST be used across the server runtime to avoid connection exhaustion.

#### Scenario: Importing the database client
- **WHEN** server modules access the database
- **THEN** they share one client instance
- **AND** the client module cannot be imported by client components

### Requirement: Schema deployment

The system SHALL deploy the schema with `prisma db push` (MongoDB has no Prisma Migrate), regenerate the typed client from the schema, and succeed on a clean checkout when `DATABASE_URL` is configured.

#### Scenario: Pushing schema to a fresh Atlas database
- **WHEN** `prisma db push` is executed against an empty MongoDB Atlas database
- **THEN** all collections and unique/position indexes are created
- **AND** generated client types match the schema
