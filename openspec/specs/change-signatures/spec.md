# change-signatures Specification

## Purpose

Lets the author of a change prove later, from history alone, which change they asked for, without history keeping any content.

## Requirements

### Requirement: The summary has a fixed form
The signed summary SHALL be the DAG-CBOR of a fixed type name, `owner`, `requestId`, `operation`, `item`, `baseCid` and `resultCid`. `create` has `collection` in place of `item` and no `baseCid`; `delete` no `resultCid`; `share` the proposed grant in place of the CIDs. The signature is made with the author's layer key, `sig.value` in base64url without padding. The message is not signed.

#### Scenario: Summary per operation
- **WHEN** two implementations encode the vector of an operation
- **THEN** they get the same bytes, and the signature verifies

### Requirement: The layer checks signature and result
A signed `create` or `update` SHALL carry `resultCid`. The layer computes the CID of the changed record itself and refuses the request if `resultCid` differs, or if the signature does not verify with a key that the author's declaration lists as valid now. The refusal is `InvalidRequest`.

#### Scenario: Wrong resultCid
- **WHEN** `resultCid` is not the CID of the patched record
- **THEN** the request is refused and nothing is saved

### Requirement: History alone verifies
The package SHALL rebuild the summary from a history record and verify its signature. A changed `owner`, `item`, `requestId`, operation or CID makes it fail.

#### Scenario: Replay to another account
- **WHEN** a signature is checked against the same item path of another owner
- **THEN** it does not verify

#### Scenario: Content is gone
- **WHEN** an item with a unique text was created, changed and deleted, directly or through a suggestion
- **THEN** no history record, outcome or draft link holds the text, and the signatures still verify
