# Spec Delta

## MODIFIED Requirements

### Requirement: Delete with Undo and 30-day Trash

Deleting an application SHALL permanently remove it immediately. Deleted applications cannot be recovered; there is no Trash, Undo, or restore path.

#### Scenario: Undoing a delete
- **WHEN** a user deletes a row
- **THEN** the row is permanently removed and no Undo action is offered

#### Scenario: Restoring from Trash and purging expired items
- **WHEN** a user deletes a row
- **THEN** there is no Trash view and no items to purge; the deletion is immediate and final
