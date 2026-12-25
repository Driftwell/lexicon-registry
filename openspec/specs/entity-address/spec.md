# entity-address Specification

## Purpose

Defines the address of a private item, so that every layer server, mail service and export reads it the same way and one item has one spelling.

## Requirements

### Requirement: An address has exactly three parts
An address SHALL be `entity://`, a DID, `/`, a type (NSID), `/` and a key, and nothing else. It names the owner, not the server. A handle, query, fragment, trailing slash, space, empty part, other number of parts or other spelling of the scheme SHALL be refused.

#### Scenario: Good address
- **WHEN** `entity://did:plc:ana/org.example.task/3lab2c` is parsed
- **THEN** the result is the DID `did:plc:ana`, the type `org.example.task` and the key `3lab2c`

#### Scenario: Refused forms
- **WHEN** the owner is a handle, there are two or four parts, or the address has a trailing slash, a query, a fragment, a space or `ENTITY://`
- **THEN** it is refused

### Requirement: The owner DID is in normal form
The DID SHALL be `did:plc:` followed by lowercase base32 characters (`a-z`, `2-7`), or `did:web:` followed by a lowercase host name and, optionally, `%3A` and a port from 1 to 65535 without a leading zero, other than 443. Other methods, did:web paths and any other `%` SHALL be refused.

#### Scenario: did:web with a port
- **WHEN** the owner is `did:web:a.example%3A3000`
- **THEN** the address is accepted and the DID is kept as written

#### Scenario: Second spellings
- **WHEN** the DID is `did:web:A.example`, `did:web:a.example%3a3000`, `did:web:a.example%3A443` or holds `%2F` or `%41`
- **THEN** the address is refused

### Requirement: The type and key follow AT Protocol rules
The type SHALL be a valid NSID whose domain part is lowercase; the case of its last part is kept. The key SHALL be a valid record key: 1 to 512 of the letters, digits and `. - _ : ~`, and not `.` or `..`.

#### Scenario: Key limits
- **WHEN** the key has 512 characters, and then 513
- **THEN** the first is accepted and the second is refused

#### Scenario: Refused keys and types
- **WHEN** the key is `..` or holds `%2F`, or the type is `ORG.example.task`
- **THEN** the address is refused

### Requirement: Addresses are never repaired
Anything not in normal form SHALL be refused, never changed into it. Two addresses name the same item only if their text is exactly the same.

#### Scenario: Case of a key
- **WHEN** two valid addresses differ only in the case of the key
- **THEN** both are accepted and they are different addresses

### Requirement: Parsing and formatting agree
The package SHALL parse an address, format one from its DID, type and key, and tell whether a value is an address. Formatting SHALL refuse parts that would not parse back to themselves.

#### Scenario: Round trip
- **WHEN** generated valid addresses are parsed and then formatted
- **THEN** each gives the same text

#### Scenario: Part with a slash
- **WHEN** formatting gets a key that holds `/`
- **THEN** it fails

### Requirement: Shared address vectors
`vectors/entity-uri/` SHALL hold valid addresses with their parts and invalid addresses, as JSON that any implementation can run.

#### Scenario: Run the vectors
- **WHEN** the package's parser runs every case
- **THEN** it accepts each valid one with the stated parts and refuses each invalid one
