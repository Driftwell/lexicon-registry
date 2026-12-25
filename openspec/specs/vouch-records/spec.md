# vouch-records Specification

## Purpose

Defines the records by which one account vouches for another and accepts a vouch, the private list of ignored vouchers, and which vouches count.

## Requirements

### Requirement: Vouch record
The record `vouch.person` (key `tid`) SHALL require `subject` (DID), `basis` (known values `in-person`, `video-call`, `known-personally`), `createdAt` and `expiresAt`. Its description SHALL state that a vouch lasts at most one year.

#### Scenario: Spec example
- **WHEN** the vouch shown in `docs/spec.md` is validated
- **THEN** it is accepted

#### Scenario: Missing field
- **WHEN** a vouch has no `expiresAt`, or a `subject` that is not a DID
- **THEN** validation fails

### Requirement: Acceptance names one version
The record `vouch.accept` (key `tid`) SHALL require `vouch`, a `com.atproto.repo.strongRef` with the URI and CID of the vouch, and `createdAt`.

#### Scenario: No CID
- **WHEN** `vouch` has a URI but no CID
- **THEN** validation fails

### Requirement: Ignored voucher is a private item
`vouch.ignore` SHALL require `subject` (DID) and `createdAt`. Its description SHALL state that its address starts with `entity://`, that it MUST NOT be written to a public repository, and that readers treat two entries for one person as one.

#### Scenario: Reading the schema
- **WHEN** a developer reads only the Lexicon
- **THEN** they find these three rules

### Requirement: Which vouches are valid
The package SHALL tell whether a vouch is valid at a given time. It is not when it is about its own author, lasts longer than one year, has expired (at `expiresAt` or later), or has no acceptance. It SHALL name the reason.

#### Scenario: Expired
- **WHEN** the time is `expiresAt` or later
- **THEN** the vouch is not valid

#### Scenario: Thirteen months
- **WHEN** `expiresAt` is 13 months after `createdAt`
- **THEN** the vouch is not valid

#### Scenario: Self-vouch
- **WHEN** `subject` is the account that holds the vouch
- **THEN** the vouch is not valid, also with an acceptance

### Requirement: Acceptance that counts
A vouch SHALL count as accepted only with a `vouch.accept` record that is in the account of the vouch's `subject` and names both the URI and the CID of that version of the vouch.

#### Scenario: No acceptance
- **WHEN** there is no acceptance
- **THEN** the vouch is not valid

#### Scenario: Older version
- **WHEN** the vouch was edited after the acceptance, so the CIDs differ
- **THEN** the vouch is not valid

#### Scenario: Wrong account
- **WHEN** the acceptance is in an account other than the subject's
- **THEN** the vouch is not valid

### Requirement: One year
One year SHALL mean the same date and time, in UTC, in the next year; 29 February becomes 28 February.

#### Scenario: Leap day
- **WHEN** `createdAt` is `2028-02-29T10:00:00Z`
- **THEN** `2029-02-28T10:00:00Z` is allowed and one second later is not

### Requirement: No validity before creation
A vouch whose `createdAt` is more than 5 minutes after the given time SHALL NOT be valid, so that a date in the future cannot stretch it beyond one year.

#### Scenario: Dated ahead
- **WHEN** `createdAt` is a year from now and `expiresAt` two years from now
- **THEN** the vouch is not valid

### Requirement: Rules document and vectors
`docs/vouches.md` SHALL state these rules for readers of the records and callers of the queries. `packages/lexicons/vectors/vouch/` SHALL hold generated cases, with real record CIDs, that give the time, the vouch, the acceptances and the expected result.

#### Scenario: Another implementation
- **WHEN** the cases are run through the package's rule
- **THEN** every case has the expected result
