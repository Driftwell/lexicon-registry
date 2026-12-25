# record-versions Specification

## Purpose

Defines how a version of a record is identified by its content, so that any two servers get the same CID and an import can check it.

## Requirements

### Requirement: A record has one CID
The CID of a record SHALL be a CIDv1 of codec DAG-CBOR over the SHA-256 of the record encoded as DAG-CBOR under the AT Protocol data model. The package SHALL give it as text, from a record in its JSON form or with decoded links and bytes, without network calls.

#### Scenario: Order of fields
- **WHEN** two records have the same fields in another order
- **THEN** they have the same CID

#### Scenario: Links, bytes and files
- **WHEN** a record holds `$link`, `$bytes` and a `blob` in JSON form
- **THEN** they are encoded as a link, bytes and a blob that links its file by hash, not as their JSON text

### Requirement: Values outside the data model are refused
Computing a CID SHALL fail, and not alter the value, for: anything but an object as the record; a number that is not a whole number within ±(2^53−1); text with a lone surrogate; a `__proto__` key; a malformed `$type`, `$link`, `$bytes` or blob; or a value that JSON cannot hold.

#### Scenario: Float
- **WHEN** a record holds `1.5`
- **THEN** no CID is given

#### Scenario: Lone surrogate
- **WHEN** a string or key holds half of a surrogate pair
- **THEN** no CID is given, so it never shares one with a record that holds U+FFFD

### Requirement: Text is not normalized
The CID SHALL be made from strings as they are, without Unicode normalization.

#### Scenario: Two forms of one letter
- **WHEN** one record holds `é` as one code point and another as `e` with a combining mark
- **THEN** their CIDs differ

### Requirement: Shared CID vectors
`vectors/cid/` SHALL hold records with their CIDs and records that are refused, as generated JSON that any implementation can run.

#### Scenario: Independent check
- **WHEN** each vector with a CID is computed by the package and by an encoder that does not use the package's libraries
- **THEN** both give the stated CID
