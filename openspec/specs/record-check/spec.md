# record-check Specification

## Purpose

States the end-to-end check that our public records work between two real accounts, using only what any other service could read.

## Requirements

### Requirement: Configured accounts and server
`scripts/check-records` SHALL run with two accounts on the PDS given in its configuration, and SHALL fail before writing if a value is missing or the two are the same account. While the namespace is the placeholder it SHALL refuse a server that is not on the local machine. Passwords and tokens SHALL NOT be printed.

#### Scenario: Incomplete configuration
- **WHEN** a server, account or password is missing
- **THEN** the check names the missing setting and writes nothing

#### Scenario: Placeholder namespace on a public server
- **WHEN** the namespace is the placeholder and the server is not local
- **THEN** the check fails and writes nothing

### Requirement: An article and its statements can be verified
Account A SHALL write a `site.standard.document`, a license statement and an origin tag. The check SHALL read them through the public API, validate them, and confirm with the rule functions that the statement and tag are in the account of the article and name its current CID.

#### Scenario: First version
- **WHEN** the three records are read back
- **THEN** they are valid and the statement and tag count for the article

### Requirement: A copy leads back to the original
Account B SHALL write a copy record. Starting from that record alone, the check SHALL find the original, the author's current handle, the license and whether the content was changed.

#### Scenario: Reader of a copy
- **WHEN** only the address of the copy record is known
- **THEN** all four are found, and the handle is one that resolves to the author

### Requirement: A changed article drops old statements
After account A changes the article, the check SHALL confirm that the old statement and origin tag no longer count.

#### Scenario: Second version
- **WHEN** the article has a new CID
- **THEN** neither the statement nor the tag applies to it

### Requirement: An editor bundle can be verified
Account A SHALL write an editor record with a small bundle. The hash of the downloaded blob SHALL match the reference in the record.

#### Scenario: Downloaded bundle
- **WHEN** the bundle is downloaded from the account's PDS
- **THEN** its hash matches the reference

### Requirement: Results are reported and records removed
The check SHALL report each step and the `validationStatus` that the PDS returns for each write, and SHALL delete every record it created, also after a failed step or an interrupt. It SHALL NOT delete other records. A failed step or deletion SHALL end with a non-zero exit code, naming any record left behind.

#### Scenario: Successful run
- **WHEN** the check passes
- **THEN** neither account holds a record that the run created

#### Scenario: Failure in the middle
- **WHEN** a step fails after records were written
- **THEN** those records are deleted and the check fails

### Requirement: Later stages have a template
`docs/check-template.md` SHALL explain how to write the same kind of record check for later stages.

#### Scenario: Author of a new check
- **WHEN** someone writes a check for a later stage
- **THEN** the document tells them how to configure, verify, report, clean up and test it
