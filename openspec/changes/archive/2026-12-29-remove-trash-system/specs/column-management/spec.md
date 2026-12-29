# Spec Delta

## MODIFIED Requirements

### Requirement: Column trash and restoration

Deleting a custom column SHALL permanently remove it immediately. Deleted columns cannot be recovered; there is no Column Trash, Undo, or restore path.

#### Scenario: Deleting and restoring a custom column
- **WHEN** a user deletes a custom column
- **THEN** the column is permanently removed and no restore action is offered

#### Scenario: Purging expired column trash
- **WHEN** a user deletes a custom column
- **THEN** there is no Column Trash view and no items to purge; the deletion is immediate and final
