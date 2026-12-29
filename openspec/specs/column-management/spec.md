# column-management Specification

## Purpose

Lets users tailor the application table with custom columns and built-in column customization, control which statuses each column applies to, and recover deleted custom columns without losing row values.

## Requirements

### Requirement: Built-in column customization

Built-in columns SHALL be renameable and reorderable but MUST NOT be deletable. Their key, type, and built-in flag MUST remain unchanged across edits.

#### Scenario: Renaming a built-in column
- **WHEN** a user renames a built-in column in the Columns dialog
- **THEN** the new name appears in the table header immediately and survives a reload

#### Scenario: Reordering columns
- **WHEN** a user moves a column up or down
- **THEN** the table headers and cells follow the new order

#### Scenario: Attempting to delete a built-in column
- **WHEN** a user looks for a delete action on a built-in column
- **THEN** no delete action is offered and the column remains present

### Requirement: Custom column types and lifecycle

Users SHALL be able to add, rename, reorder, configure, and delete custom columns of type text, long text, number, date, dropdown, checkbox, or link. Every non-deleted custom column SHALL exist on every application row with an empty default value, and cell edits MUST follow the same validation rules as built-in columns of the same type.

#### Scenario: Adding a custom column
- **WHEN** a user adds a custom column with a name, type, and optional dropdown options
- **THEN** the column appears in the table for every status group with an empty value on each row

#### Scenario: Editing a custom cell
- **WHEN** a user enters a valid value for a custom column
- **THEN** the value is saved automatically and survives a reload

#### Scenario: Rejecting an invalid custom value
- **WHEN** a user enters text in a number column, a malformed date, or a non-HTTP/S link
- **THEN** the invalid value is rejected and the previous value is kept

### Requirement: Status applicability

Every column SHALL have a "Used for statuses" selection; an empty selection means all statuses. When a row's status is not in a column's selection, the cell MUST render greyed out with "—", MUST NOT be editable, and MUST retain its stored value unchanged.

#### Scenario: Column applicable to all statuses
- **WHEN** a column's "Used for statuses" selection is empty
- **THEN** the column is editable in every status group

#### Scenario: Column hidden in other statuses
- **WHEN** a row's status is outside a column's selection
- **THEN** the cell is greyed out with "—" and does not accept edits

#### Scenario: Returning to an applicable status
- **WHEN** a row moves back into a status where the column applies
- **THEN** the previously stored value is visible again and was never erased

### Requirement: Applied date defaulting

The built-in Applied date column SHALL be applicable to the Applied, Accepted, and Rejected statuses. When an application first becomes Applied from another status, the system MUST set its Applied date to today's local date in `YYYY-MM-DD` format if the cell is empty, and MUST NOT overwrite an existing date.

#### Scenario: Moving a row into Applied
- **WHEN** a user moves a row with an empty Applied date into Applied
- **THEN** Applied date is filled with the user's local date

#### Scenario: Existing Applied date preserved
- **WHEN** a row that already has an Applied date becomes Applied again
- **THEN** the existing date is left unchanged

### Requirement: Column trash and restoration

Deleting a custom column SHALL mark it with a soft-delete timestamp, hide it from the table, and keep its values on all rows. Deleted custom columns MUST be listed in a Column Trash view, MUST be restorable within 30 days with their values intact, and MUST be purged once older than 30 days.

#### Scenario: Deleting and restoring a custom column
- **WHEN** a user deletes a custom column and later restores it from Column Trash within 30 days
- **THEN** the column reappears in its previous position with all row values intact

#### Scenario: Purging expired column trash
- **WHEN** the app loads after a deleted custom column has been in trash for more than 30 days
- **THEN** the column and its stored values are removed permanently
