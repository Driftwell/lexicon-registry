# task-record Specification

## Purpose

Gives the stage 4 checks a minimal type of private item to share and change.

## Requirements

### Requirement: A task has a title
`task` SHALL be a record with required `title` and `createdAt`, and optional `status` (known values `open`, `done`), `description` and `file` (blob).

#### Scenario: Smallest task
- **WHEN** a task has only `title` and `createdAt`
- **THEN** it is accepted

#### Scenario: No title
- **WHEN** a task has no `title`
- **THEN** it is rejected
