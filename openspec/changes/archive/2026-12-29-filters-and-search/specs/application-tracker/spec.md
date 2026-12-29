# Spec Delta

## MODIFIED Requirements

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
