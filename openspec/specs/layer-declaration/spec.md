# layer-declaration Specification

## Purpose

Lets anyone find an account's layer server and check the layer's signatures, also after the account has left that server.

## Requirements

### Requirement: The declaration is a public record
`layer.declaration` SHALL be a record with the key `self`. It SHALL require `keys` (at least one, each with `key` and `validFrom`, and optionally `validUntil`) and `createdAt`. `service` and `updatedAt` SHALL be optional. `service` SHALL be a plain string with a length limit, because the `did` format refuses the `#` part.

#### Scenario: The spec's example
- **WHEN** the spec's declaration is validated with a real key
- **THEN** it is accepted

#### Scenario: Without a service
- **WHEN** a declaration has no `service` and one key with `validUntil`
- **THEN** it is accepted

### Requirement: A declaration reads as one of three results
The package SHALL answer "layer at this service", "no layer" or "invalid". No declaration, or one without `service`, is "no layer". A `service` that is present must be a `did:plc` or `did:web` DID, `#` and a service ID; otherwise, or if the record does not match its schema, the answer is "invalid".

#### Scenario: Declaration vectors
- **WHEN** the reading is given a declaration with `service`, one without it, none at all, and one with an invalid `service`
- **THEN** it answers the service, "no layer", "no layer" and "invalid"

### Requirement: Callers never fall back to a remembered server
The rules SHALL state that for "no layer" and "invalid" a caller sends no calls or notices and does not use a server it remembers. A server that lets an owner leave removes `service`, ends the current key and keeps all keys, only if `service` still names it, and with `swapRecord`.

#### Scenario: Owner has left
- **WHEN** a caller reads the rules for a declaration without `service`
- **THEN** they say to contact no server and to keep using the keys for old copies

### Requirement: Ended keys can still be found
The package SHALL find a declared key that was valid at a given time, from `validFrom` up to but not including `validUntil`, whether or not the declaration has a `service`.

#### Scenario: Old signed copy
- **WHEN** a key ended and the time asked for is within its validity period
- **THEN** the key is found

#### Scenario: Outside the period
- **WHEN** the time is before `validFrom`, or at or after `validUntil`
- **THEN** no key is found
