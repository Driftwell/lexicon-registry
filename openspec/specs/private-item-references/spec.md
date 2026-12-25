# private-item-references Specification

## Purpose

Lets grants and change requests point to one version of a private or public item, without leaking private addresses into public records.

## Requirements

### Requirement: An item reference names one version
`layer.defs#itemRef` SHALL require `uri` (format `uri`, at most 3072 bytes) and `cid` (format `cid`). Its description SHALL say which addresses are allowed. Public records keep using `com.atproto.repo.strongRef`.

#### Scenario: Private and public items
- **WHEN** a reference holds an `entity://` or an `at://` record address with a CID
- **THEN** the validator accepts it

#### Scenario: Missing field
- **WHEN** a reference has no `cid`
- **THEN** the validator rejects it

### Requirement: The address of a reference is checked by a rule
The package SHALL tell whether an address is allowed in an item reference: an `entity://` address, or `at://` followed by a DID, type and key under the same rules. The schema alone accepts other URIs, so a reader MUST use both.

#### Scenario: Other addresses
- **WHEN** the address is `entity:x`, `https://a.example/`, an `at://` address with a handle, without a key, or with a query or fragment
- **THEN** the rule refuses it, even if the schema accepts it

### Requirement: Public records carry no private address
The rules document SHALL state that public record types MUST NOT carry an `entity://` address, because it reveals the owner and type of a private item.

#### Scenario: Author of a public type
- **WHEN** someone reads the rules before adding a field to a public record
- **THEN** they find that the field must not hold an `entity://` address
