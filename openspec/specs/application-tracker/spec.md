# application-tracker Specification

## Purpose

Lets guests manage university applications directly in the browser with a spreadsheet-like table, automatic local persistence, and 30-day recoverable deletion, using a data shape shared with future account sync.

## Requirements

### Requirement: Initial statuses and built-in columns

A new tracker SHALL start with the statuses Enlisted, Eligible, Not eligible, Will apply, Applied, Accepted, Rejected, and Skipped, and SHALL expose all built-in columns: University, Subject, City, Start date, End date, Applied date, Class start, Type (Restricted / Non restricted), Priority (High / Medium / Low), Semester fee, Apply via (uni-assist / Website / Both), IELTS, Late arrival, Deferral, Link, Contact, and Comment.

#### Scenario: First load with no saved data
- **WHEN** a guest opens the app with an empty browser store
- **THEN** all eight preconfigured statuses and all seventeen built-in columns are present

### Requirement: Guest local persistence

Guest statuses, columns, and applications SHALL be saved in the browser under the key `uni-tracker:guest` and MUST survive a page refresh without sign-in. Stored data MUST be validated on load; invalid, oversized, or unreadable content MUST NOT crash the app.

#### Scenario: Refreshing the page
- **WHEN** a guest adds or edits an application and reloads the page
- **THEN** the same statuses, columns, and application values are restored

#### Scenario: Corrupt or unavailable browser storage
- **WHEN** the stored value under `uni-tracker:guest` is malformed or localStorage is unavailable
- **THEN** the app loads with defaults and does not throw an unhandled error

### Requirement: Shared client data shape

Every status, column, and application SHALL have a client-generated UUID `key` unique within its collection, a fractional position for ordering, and optional soft-delete timestamps; applications SHALL store status references and a value map for column values so the shape matches the server data model.

#### Scenario: Creating multiple rows
- **WHEN** a guest adds two applications
- **THEN** each receives a distinct UUID `key` and its own position and value map

### Requirement: Adding applications

The system SHALL allow adding an application only after the user selects a status and enters both a university name and a subject name in the New application dialog, or directly inside a status group. The New application dialog SHALL contain only status, university name, and subject name, and all three fields are required. Remaining fields are editable from the row after the application is added. A new application MUST be placed at the end of its group.

#### Scenario: Global add without required fields
- **WHEN** the user opens New application from the top bar
- **THEN** the status field has no preselected status and the university name and subject name fields are empty
- **AND** the dialog shows only status, university name, and subject name

#### Scenario: Submitting with missing required fields
- **WHEN** the user submits the New application dialog without a status, university name, or subject name
- **THEN** no application is created and a warning is shown for each missing required field

#### Scenario: Submitting with whitespace-only names
- **WHEN** the user submits the New application dialog with a blank or whitespace-only university name or subject name
- **THEN** no application is created and a warning is shown for that field

#### Scenario: Global add with required fields filled
- **WHEN** the user selects a status, enters a university name and a subject name, and submits the New application dialog
- **THEN** a row is created under the selected status at the end of that group with those values

#### Scenario: Add inside a status group
- **WHEN** the user adds a row inside a specific status group
- **THEN** the dialog opens with that status preselected and the university name and subject name fields still required

### Requirement: Inline editing with automatic save

The user SHALL be able to edit application cells inline, and every valid edit MUST be saved automatically without an explicit save action. Invalid values MUST be rejected without corrupting stored data.

#### Scenario: Editing a cell
- **WHEN** a user changes a cell value and leaves the cell
- **THEN** the new value is persisted immediately and remains after refresh

#### Scenario: Rejecting an invalid value
- **WHEN** a user enters an end date earlier than the start date or a value exceeding size limits
- **THEN** the invalid value is rejected and the previous valid value is kept

### Requirement: Date and link safety

Dates SHALL be stored as `YYYY-MM-DD` and an end date MUST NOT be before its start date. Link cell values MUST only be rendered as clickable links for `http` and `https` URLs; other schemes MUST be shown as plain text.

#### Scenario: Rendering a link cell
- **WHEN** a link cell contains `https://example.org` or `javascript:alert(1)`
- **THEN** the HTTPS value is a clickable link and the JavaScript value is plain text

### Requirement: Table layout and status groups

The table SHALL show all built-in columns and all active custom columns in configured position order with horizontal scrolling, keep the first column (University by default) visible on wide screens, and render one heading row per status with its active row count and a collapse control. When search or filters are active, each heading MUST show the count of visible matching rows and status groups with no matching rows MUST be hidden. The layout MUST remain horizontally scrollable on mobile.

#### Scenario: Viewing a wide table on desktop
- **WHEN** the viewport is narrower than the table's total column width
- **THEN** all columns remain reachable by horizontal scrolling while the first column stays visible

#### Scenario: Viewing active custom columns
- **WHEN** one or more custom columns are active
- **THEN** their headers and cells appear in the table in their configured position order alongside built-in columns

#### Scenario: Filtered status group counts
- **WHEN** search or filters hide some rows
- **THEN** each visible status heading shows only its matching row count and groups with zero matches are hidden

#### Scenario: Collapsing a status group
- **WHEN** a user collapses a status heading row
- **THEN** that group's rows are hidden while its heading and count remain visible

### Requirement: Delete with Undo and 30-day Trash

Deleting an application SHALL permanently remove it immediately. Deleted applications cannot be recovered; there is no Trash, Undo, or restore path.

#### Scenario: Undoing a delete
- **WHEN** a user deletes a row
- **THEN** the row is permanently removed and no Undo action is offered

#### Scenario: Restoring from Trash and purging expired items
- **WHEN** a user deletes a row
- **THEN** there is no Trash view and no items to purge; the deletion is immediate and final
