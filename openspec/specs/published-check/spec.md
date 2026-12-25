# published-check Specification

## Purpose

States how published Lexicons are checked against the repository, so that a broken DNS record or a changed record is noticed.

## Requirements

### Requirement: Published types resolve and match
`scripts/check-published` SHALL resolve every type that `lexicons/status.json` marks `published` through its DNS record and the account it names, without credentials. It SHALL fail, naming each type and reason, if one does not resolve, its content differs from the file in `lexicons/`, or its record address differs from the recorded `uri`.

#### Scenario: All match
- **WHEN** every published type resolves with the content of the repository
- **THEN** the check passes and names the types

#### Scenario: Changed file
- **WHEN** the file of a published type differs from the record
- **THEN** the check fails and names the type

#### Scenario: Broken resolution
- **WHEN** the DNS record or the schema record of a published type is gone, or DNS names another account
- **THEN** the check fails and names the type

#### Scenario: Nothing published
- **WHEN** no type is `published`
- **THEN** the check passes and says so

### Requirement: The check changes nothing
The check SHALL NOT write to the network or the repository, and SHALL run unattended, so that it can run on a schedule. A failed check SHALL end with a non-zero exit code.

#### Scenario: Scheduled run
- **WHEN** the check runs without any account or password
- **THEN** it completes, and no file or record changes
