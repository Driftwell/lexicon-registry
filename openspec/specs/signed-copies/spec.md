# signed-copies Specification

## Purpose

A signed copy lets a recipient prove later what they received and from whom, in a format that any implementation can sign and check.

## Requirements

### Requirement: A signed copy has a fixed form
`layer.defs#signedCopy` SHALL require `owner`, `recipient`, `uri`, `cid`, `record`, `deliveredAt` and `sig` with `key` and `value`. A check SHALL refuse a copy whose `uri` is not an `entity://` address of `owner`, or whose `cid` is not the CID of `record`.

#### Scenario: Spec example
- **WHEN** the example of the spec, with its `record` completed by `to` and `createdAt`, is checked
- **THEN** it passes

#### Scenario: Other owner or other content
- **WHEN** the address names another DID than `owner`, or `cid` is of another record
- **THEN** the copy is refused with a reason that says which

### Requirement: The signature covers everything except sig
The signed bytes SHALL be the DAG-CBOR, under the AT Protocol data model, of the copy with every member except `sig`; `$link` and `$bytes` inside the record SHALL be encoded as links and byte strings. `sig.value` SHALL be base64url without padding, an ECDSA SHA-256 compact low-S signature by the `did:key` in `sig.key` (P-256 or secp256k1).

#### Scenario: Altered field
- **WHEN** any member other than `sig` is changed, added or removed after signing
- **THEN** the signature does not verify

#### Scenario: Independent implementation
- **WHEN** a program that uses only `docs/signed-copies.md` and general libraries checks the vectors
- **THEN** it gets the same bytes and the same results

### Requirement: The key must be declared at the delivery time
A copy SHALL verify only if `sig.key` is in `keys` of the owner's declaration and valid at `deliveredAt`. A declaration without `service` SHALL still be usable.

#### Scenario: Key outside its period
- **WHEN** `deliveredAt` is before `validFrom` or not before `validUntil` of the key
- **THEN** the copy is refused

#### Scenario: Owner has left their layer
- **WHEN** the declaration has no `service` and the key was valid at `deliveredAt`
- **THEN** the copy verifies

### Requirement: The limit of deliveredAt is stated
`docs/signed-copies.md` SHALL state that `deliveredAt` is the signer's claim, and that whoever holds an old layer key, such as a former provider, can sign a copy with an earlier date.

#### Scenario: Reading the document
- **WHEN** a reader looks for what a verified copy proves
- **THEN** the document names this limit

### Requirement: getSignedCopy gives the caller's own copy
`layer.getSignedCopy` SHALL be a query with `owner` and `uri`, under service authentication, whose output is a signed copy of the current version with the caller as `recipient`. It needs a grant with the copy mode `delivered`.

#### Scenario: Delivered grant
- **WHEN** a caller with a `delivered` grant asks
- **THEN** the copy names only that caller and verifies

#### Scenario: Readable but not delivered
- **WHEN** the caller can read the item with a `live` or `cached` grant only
- **THEN** the answer is `CopyNotAllowed`

#### Scenario: Not readable
- **WHEN** the item does not exist or no grant lets the caller read it
- **THEN** the answer is `ItemNotFound`, and `AccountUnavailable` if the account is not available
