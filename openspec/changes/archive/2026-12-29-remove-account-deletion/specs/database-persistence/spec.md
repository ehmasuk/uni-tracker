# Spec Delta

## MODIFIED Requirements

### Requirement: Account and authentication records

The system SHALL persist user, account, session, and verification-token records using MongoDB ObjectId identifiers for records and user references.

#### Scenario: Deleting a user account
- **WHEN** an attempt is made to delete a user account through the application
- **THEN** account deletion is not available through the application
