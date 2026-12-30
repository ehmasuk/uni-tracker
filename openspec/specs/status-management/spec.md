# status-management Specification

## Purpose

Lets users manage status groups (add, rename, recolor, reorder, delete), change a row's status via a "Move to" menu, and view date color labels, so each application can be organized and tracked through its lifecycle.

## Requirements

### Requirement: Status management

The system SHALL allow users to add, rename, recolor, reorder, and delete statuses. Every status SHALL have a name, color, fractional position, and optional soft-delete timestamp.

#### Scenario: Adding a status
- **WHEN** a user adds a new status
- **THEN** the status appears in the status list and as a table group heading

#### Scenario: Renaming a status
- **WHEN** a user renames a status
- **THEN** the new name appears everywhere the status is referenced

#### Scenario: Recoloring a status
- **WHEN** a user changes a status color
- **THEN** the status group heading and row status indicators use the new color

#### Scenario: Reordering statuses
- **WHEN** a user reorders statuses
- **THEN** status group headings appear in the new order

#### Scenario: Deleting a status with no rows
- **WHEN** a user deletes a status that has no applications
- **THEN** the status and its group heading are removed

#### Scenario: Deleting a status with rows
- **WHEN** a user deletes a status that has applications
- **THEN** the user must choose a destination status, and rows move to that group

#### Scenario: Deleting the only status with rows
- **WHEN** a user attempts to delete the only remaining status while it has applications
- **THEN** the deletion is blocked with a message to add another status first

### Requirement: Move to menu changes row status

The system SHALL provide a "Move to" menu on each application row that changes the row's status and moves the row to the end of the destination group, on desktop and mobile.

#### Scenario: Changing a row's status
- **WHEN** a user selects a different status from a row's "Move to" menu
- **THEN** the row moves to the end of the destination status group

### Requirement: Date color labels

The system SHALL color-code dates: start date future is green, start date today or past is red; end date more than 30 days away is green, end date within 30 days is yellow, end date past is red. Dates SHALL be stored as YYYY-MM-DD and compared with the user's local date.

#### Scenario: Future start date color
- **WHEN** an application's start date is in the future
- **THEN** the start date cell is green

#### Scenario: Past or today start date color
- **WHEN** an application's start date is today or in the past
- **THEN** the start date cell is red

#### Scenario: End date far in the future color
- **WHEN** an application's end date is more than 30 days away
- **THEN** the end date cell is green

#### Scenario: End date within 30 days color
- **WHEN** an application's end date is within 30 days including today
- **THEN** the end date cell is yellow

#### Scenario: End date past color
- **WHEN** an application's end date is in the past
- **THEN** the end date cell is red

#### Scenario: No dates shown
- **WHEN** an application has no dates
- **THEN** the date cell shows "—"

### Requirement: Date text labels

The system SHALL show text labels for dates: "Opens in X days" (future start), "X days left" (end within 30 days), "Open" (start only, reached), "Closed" (end passed). With no dates, show "—".

#### Scenario: Start date future label
- **WHEN** an application has a future start date only
- **THEN** the label shows "Opens in X days"

#### Scenario: Start date reached label
- **WHEN** an application has a start date that is today or past, with no end date
- **THEN** the label shows "Open"

#### Scenario: End date left label
- **WHEN** an application has an end date within 30 days
- **THEN** the label shows "X days left"

#### Scenario: End date passed label
- **WHEN** an application's end date is in the past
- **THEN** the label shows "Closed"
