# copy-bundles Specification

## Purpose

A container with a signed copy and its evidence, so that any app can check the copy offline, also when the sender's account and servers are gone.

## Requirements

### Requirement: A bundle holds the copy and its evidence
`layer.defs#copyBundle` SHALL hold the signed copy and when it was received, the owner's declaration with its repository proof (the CAR file of `com.atproto.sync.getRecord`) and when they were fetched, and optionally the identity data with its time: the operation log for `did:plc`, the DID document for `did:web`. As a file it SHALL be one JSON file with binary parts as base64.

#### Scenario: File round trip
- **WHEN** a bundle file is read with a general JSON parser
- **THEN** its parts validate against the schema and verify

### Requirement: A bundle is checked offline
A check SHALL use only the bundle. It SHALL verify the copy against the declaration, that the proof holds exactly this declaration at `self` in the owner's repository, and, with identity data, the signature of the repository commit by the account key.

#### Scenario: Complete bundle
- **WHEN** a bundle of a `did:plc` or a `did:web` owner is complete
- **THEN** it is reported as verified

#### Scenario: Declaration without service
- **WHEN** the proven declaration has no `service`
- **THEN** the bundle is still verified

#### Scenario: Broken proof
- **WHEN** a block of the proof is altered or missing, or the declaration differs from the proven one
- **THEN** the bundle is invalid

### Requirement: The account key follows from the identity data
For `did:plc` the whole operation log SHALL be checked back to the DID, and a commit signed by the current or an earlier `#atproto` key of that log SHALL be accepted and reported as which. For `did:web` the key of the document SHALL be used and reported as only seen.

#### Scenario: Account key changed later
- **WHEN** the proof was signed with a key that a later operation replaced
- **THEN** the bundle is verified, with the account key reported as earlier

#### Scenario: Changed operation log
- **WHEN** an operation of the log was altered, removed from the middle or does not lead to the DID
- **THEN** the bundle is invalid

### Requirement: Missing identity data is not a verdict on the key
Identity data SHALL be optional. Without it the account key SHALL be reported as not checked, never as valid or false, while the other checks still apply.

#### Scenario: No identity data
- **WHEN** a sound bundle has no identity data
- **THEN** the result is that the account key is not checked

### Requirement: What stays unproven is stated
`docs/signed-copies.md` SHALL state that for `did:plc` nothing shows that no newer operation existed when the log was fetched, that for `did:web` nothing shows that the document was genuine, and that the fetch times are claims. It SHALL say that a layer SHOULD add missing identity data later.

#### Scenario: Reading the document
- **WHEN** a reader looks for the limits of an offline check
- **THEN** the document lists them
