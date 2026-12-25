# vouch-queries Specification

## Purpose

Defines how apps ask which vouches connect a viewer to an account and how many vouches accounts have received, without revealing whom anyone ignores.

## Requirements

### Requirement: Paths between viewer and account
`vouch.getPaths` SHALL take `viewer` and `account` (DIDs), `limit` (1 to 100, default 50) and `cursor`, and return `paths` and an optional `cursor`. A path has one or two steps; each step has the strong references of a vouch and of its acceptance.

#### Scenario: One step and two steps
- **WHEN** a response holds a path the viewer vouched for directly and one through an account the viewer vouched for
- **THEN** both are valid, with one and two steps

#### Scenario: No path
- **WHEN** nothing connects the two accounts
- **THEN** `paths` is empty and there is no error

#### Scenario: Too long
- **WHEN** a path has no step or three steps
- **THEN** validation fails

### Requirement: Only the viewer may ask for paths
The description SHALL state that `getPaths` needs service authentication, that the token's issuer MUST equal `viewer`, and that every other caller gets the same `Forbidden` error, checked before anything else about the data.

#### Scenario: Someone else
- **WHEN** the caller is not the viewer, or sends no valid token
- **THEN** the response is `Forbidden`, also while the index is being built

### Requirement: Paths reveal nothing more
The output SHALL have no score, no verification mark, no starting-point path type and no sign that anything was left out. The description SHALL state that paths through a voucher the viewer ignores are omitted, while the viewer's own vouch for that account stays.

#### Scenario: Ignored voucher
- **WHEN** the only second step is by an ignored voucher
- **THEN** the answer looks the same as when that vouch does not exist

### Requirement: Public vouch counts
`vouch.getCounts` SHALL be public, take `accounts` (1 to 50 DIDs) and no viewer, and return one `{account, count}` for each, in the order asked, with no names.

#### Scenario: Several accounts
- **WHEN** three accounts are asked for and one has no vouch
- **THEN** there are three results and that one has the count 0

#### Scenario: Too many
- **WHEN** 51 accounts, or none, are asked for
- **THEN** validation fails

### Requirement: What the count means
The description SHALL state that the number counts valid vouches, one per voucher, MUST NOT depend on anyone's ignore list, and does not prove that the account is a real person, because accounts can vouch for each other.

#### Scenario: Reading the schema
- **WHEN** a developer reads only the Lexicon
- **THEN** they find these rules

### Requirement: Index not ready is an error
Both queries SHALL have the error `TemporarilyUnavailable` (HTTP 503, with `Retry-After` when the time can be estimated) for when the index is being built. The whole call MUST fail, never returning zero, empty or partial results. Apps MUST NOT show it as zero or "no vouches".

#### Scenario: Typed client
- **WHEN** a client built from the generated types calls a server whose index is being built
- **THEN** it gets `TemporarilyUnavailable`, which it can tell from a count of 0 and from no paths
