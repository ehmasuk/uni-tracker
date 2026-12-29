# table-filtering Specification

## Purpose

Lets users narrow the application table with a quick search and status, type, and priority filters so they can find relevant rows across many status groups without changing stored data.

## Requirements

### Requirement: Searching applications

The top bar SHALL provide a search input that filters active application rows by a case-insensitive substring match against their cell values. An empty or whitespace-only search MUST impose no restriction, and search MUST NOT alter stored values.

#### Scenario: Searching for a university
- **WHEN** a user types a substring that appears in an active row's cell value
- **THEN** only active rows with a matching cell value are shown

#### Scenario: Clearing the search
- **WHEN** the user clears or leaves only whitespace in the search input
- **THEN** all active rows are shown again with their values intact

### Requirement: Status filter

The top bar SHALL provide a status filter allowing selection of any active statuses; an empty selection means all statuses. Only applications whose status is selected MUST be shown when the selection is non-empty.

#### Scenario: Filtering by status
- **WHEN** a user selects one or more statuses
- **THEN** only active applications in those status groups are shown

#### Scenario: No statuses selected
- **WHEN** the status filter has no selections
- **THEN** applications in every status group remain eligible to be shown

### Requirement: Type and priority filters

The top bar SHALL provide type and priority filters offering the configured values of the Type and Priority columns plus any values present on rows. An empty selection in either filter means all values; a non-empty selection MUST show only active rows whose corresponding cell value is selected.

#### Scenario: Filtering by type and priority
- **WHEN** a user selects Restricted under Type and High under Priority
- **THEN** only active rows matching both selections are shown

#### Scenario: Selecting multiple values in one category
- **WHEN** a user selects both High and Medium under Priority
- **THEN** active rows with either priority value are eligible to be shown

### Requirement: Filter combination and clearing

Search, status, type, and priority criteria MUST combine with AND across categories and OR within a category's multi-select values. A Clear action SHALL reset search and all filter selections, and filtering MUST be view-only so Trash, inline editing, and stored data remain unchanged.

#### Scenario: Combining search with filters
- **WHEN** a user applies a status filter, a priority filter, and a search term
- **THEN** only active rows satisfying all three criteria are shown

#### Scenario: Clearing active filters
- **WHEN** a user chooses Clear while filters are active
- **THEN** search and all filter selections reset and all active rows reappear without data loss
