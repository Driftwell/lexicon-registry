# third-party-lexicons Specification

## Purpose

Keeps the Lexicons we reference but do not own apart from ours, at known and checked versions.

## Requirements

### Requirement: Third-party Lexicons are committed and locked
Lexicons owned by others SHALL be committed under `third-party-lexicons/`, in the path of their type name, and locked in `lexicons.json` with their source URI and CID. They SHALL NOT be placed in `lexicons/`.

#### Scenario: Strong reference is present
- **WHEN** the repository is cloned
- **THEN** `com.atproto.repo.strongRef` and its lock entry are there

### Requirement: Validation rejects drift from the lock
Validation SHALL fail when a third-party Lexicon is edited, missing or not listed in the lock, and SHALL NOT replace it with a newly fetched one.

#### Scenario: Edited file
- **WHEN** a committed third-party Lexicon no longer matches its locked CID
- **THEN** validation fails and the lock stays unchanged

#### Scenario: Missing file
- **WHEN** a locked Lexicon has no committed file
- **THEN** validation fails without fetching it
