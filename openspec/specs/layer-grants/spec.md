# layer-grants Specification

## Purpose

Defines what access a layer owner gives to one person or service, so that every layer server reads a grant the same way and never gives more.

## Requirements

### Requirement: A grant record names one audience
`layer.grant` SHALL require `audience` (one DID), `access` and `createdAt`, and MAY have `items`, `collections`, `operations`, `fields`, `copy` and `expiresAt`. It SHALL NOT have a field for "waiting for confirmation"; the rules SHALL say that the layer keeps that state beside the record and that the export manifest carries it.

#### Scenario: The spec's example
- **WHEN** the spec's grant is validated
- **THEN** it is accepted and passes the grant check for its owner

### Requirement: A grant is checked against its rules
The package SHALL refuse a grant for an owner when it has both or neither of `items` and `collections`, has the operation `create` without `collections`, names a protected type in either, or lists an item of another owner. Each item SHALL be an `entity://` address, or an `at://` record address.

#### Scenario: Refused grants
- **WHEN** a grant has both `items` and `collections`, neither, `create` without `collections`, the grant type, or an item of another owner
- **THEN** the check refuses it and says why

### Requirement: Unknown and missing values never widen access
The access of a refused or expired grant, or of one with an unknown `access`, SHALL be none. Missing `operations` means `update` only, for `suggest` as for `write`; a `read` grant has none; unknown operations are ignored. Missing `copy` means `cached` and an unknown one `live`. Missing `fields` means all fields; a present list allows only its entries.

#### Scenario: Unknown access
- **WHEN** `access` is `admin`
- **THEN** the grant allows nothing

#### Scenario: Only unknown operations
- **WHEN** `operations` holds only values that are not known
- **THEN** no operation is allowed, not even `update`

#### Scenario: Expired
- **WHEN** the time is at or after `expiresAt`
- **THEN** the grant allows nothing

### Requirement: Field limits are defined
The rules SHALL state that `fields` holds JSON Pointers, that it limits changes and not reading, that `/a` covers `/a/b`, and that a `move` or `copy` in a patch counts for both paths.

#### Scenario: Server author
- **WHEN** someone reads how a `fields` limit applies to a `move`
- **THEN** both the source and the target path must be covered

### Requirement: One list of protected layer types
The package SHALL export one list of the layer types that no grant, connect request or change request may name. It SHALL hold every record type under `layer` in the namespace, and validation SHALL fail if one is missing.

#### Scenario: New layer record type
- **WHEN** a record Lexicon is added under `layer` and not to the list
- **THEN** a test fails and names the type

#### Scenario: Other types
- **WHEN** the type is `task` or `vouch.ignore`
- **THEN** it is not protected
