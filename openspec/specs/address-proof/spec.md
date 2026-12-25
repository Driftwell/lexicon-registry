# address-proof Specification

## Purpose

Lets the blog service restore each blog's permanent address from public records, by trusting only proofs that it signed itself.

## Requirements

### Requirement: Address proof object
`org.example.content.addressProof` SHALL be an object with `address`, `state` (known values `active`, `removed`), `issuedAt`, `signedAt` and `sig` (`key`, a did:key, and `value`, base64url), all required. It is stored with its `$type` as the property `addressProof` of `site.standard.publication`. Its description SHALL state the limits of the mark.

#### Scenario: Publication with a proof
- **WHEN** a publication record carries the property
- **THEN** it stays a valid `site.standard.publication`

#### Scenario: Property of another app
- **WHEN** `addressProof` has no `$type` or another one
- **THEN** it is not read as ours

### Requirement: What is signed
The signature SHALL cover the DAG-CBOR encoding of the stored object without `sig`, plus `publication`, the `at://` address (with a DID) of the record that holds it. `publication` MUST NOT be stored in the object.

#### Scenario: Proof copied elsewhere
- **WHEN** a valid proof is put in another account or another record
- **THEN** the check fails

#### Scenario: Changed field
- **WHEN** `address` is changed, or `removed` is changed to `active`, without a new signature
- **THEN** the check fails

### Requirement: Only keys of the service are trusted
The check SHALL accept a proof only if `sig.key` is in the list of public keys that the caller passes in, and the signature verifies with it.

#### Scenario: Old key
- **WHEN** the key is an old one that is still in the list
- **THEN** the proof is accepted

#### Scenario: Unknown key
- **WHEN** the proof is correctly signed by a key that is not in the list
- **THEN** the check fails

### Requirement: Address format
`address` SHALL be an `https:` URL in normal form with a lowercase host and no trailing slash, query, fragment or user information. Signing SHALL refuse any other value, and checking SHALL reject it.

#### Scenario: Trailing slash
- **WHEN** someone asks to sign `https://blog.example/ana/`
- **THEN** signing fails

### Requirement: States
A checked proof SHALL say whether to serve the blog: `active` is served only if `address` equals the publication's `url` ignoring one trailing slash; `removed` and unknown states are never served. Any proof with a valid signature and `removed` or unknown state SHALL keep the name reserved.

#### Scenario: Active
- **WHEN** a valid `active` proof matches the `url`
- **THEN** the address is served and reserved

#### Scenario: URL that does not match
- **WHEN** an `active` proof's `address` differs from `url`
- **THEN** the check fails

#### Scenario: Removed or unknown state
- **WHEN** the state is `removed` or unknown and the signature is valid
- **THEN** nothing is served and the name stays reserved

### Requirement: Format document and vectors
`docs/address-proof.md` SHALL give the format and rules, and `packages/lexicons/vectors/address-proof/` SHALL hold generated vectors, made with known test keys, that any implementation can run.

#### Scenario: Another implementation
- **WHEN** it runs the vectors
- **THEN** it gets the expected result for valid, old-key, copied, changed, unknown-key and URL-mismatch cases
